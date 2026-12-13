import unittest

from datetime import date

from httpx import ASGITransport, AsyncClient

from app import app
from visa import GEOGRAPHY, map_areas, postcode_match


CURRENT = date(2026, 12, 10)


class VisaRulesTest(unittest.TestCase):
    def test_national_postcodes_and_visa_specific_sectors(self):
        for code in ("0800", "4870", "6725", "7000", "5000"):
            self.assertEqual(postcode_match("462", "agriculture", code, CURRENT)["status"], "match")
        self.assertEqual(postcode_match("417", "construction", "2000", CURRENT)["status"], "no_match")
        self.assertEqual(postcode_match("417", "fishing", "2481", CURRENT)["status"], "match")
        self.assertEqual(postcode_match("462", "fishing", "2481", CURRENT)["status"], "no_match")
        self.assertEqual(postcode_match("417", "mining", "2481", CURRENT)["status"], "match")
        self.assertEqual(postcode_match("462", "mining", "2481", CURRENT)["status"], "no_match")
        self.assertEqual(postcode_match("462", "hospitality", "7215", CURRENT)["status"], "match")
        self.assertEqual(postcode_match("462", "hospitality", "2836", CURRENT)["status"], "match")

    def test_disaster_date_and_partial_postcode(self):
        before = date(2021, 12, 31)
        first_day = date(2022, 1, 1)
        self.assertFalse(map_areas("417", "severe_weather", before)["effective"])
        self.assertFalse(map_areas("462", "bushfire", date(2019, 7, 31))["effective"])
        self.assertTrue(map_areas("462", "bushfire", date(2019, 8, 1))["effective"])
        result = postcode_match("417", "severe_weather", "2481", first_day)
        self.assertEqual(result["status"], "check_address")
        self.assertIn("Byron", result["councils"])
        self.assertEqual(postcode_match("417", "severe_weather", "2011", first_day)["status"], "match")

    def test_map_geometry_matches_the_filtered_dataset(self):
        self.assertGreater(len(GEOGRAPHY["postcodes"]), 2600)
        region = map_areas("417", "agriculture", CURRENT)
        self.assertIn("2800", region["postcodes"])
        self.assertNotIn("2000", region["postcodes"])
        self.assertEqual(postcode_match("462", "hospitality", "0000", CURRENT)["status"], "unknown")


class VisaApiTest(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        self.client = await self.enterAsyncContext(
            AsyncClient(transport=ASGITransport(app=app), base_url="http://testserver")
        )

    async def test_sector_options_depend_on_visa_and_postcode_has_four_digits(self):
        visas = {
            visa: await self.client.get("/api/visa/sectors", params={"visa": visa})
            for visa in ("417", "462")
        }
        self.assertEqual(visas["417"].status_code, 200)
        self.assertEqual(visas["462"].status_code, 200)
        self.assertIn("mining", {item["id"] for item in visas["417"].json()})
        self.assertNotIn("mining", {item["id"] for item in visas["462"].json()})
        bad = await self.client.get("/api/visa/postcode?visa=417&sector=construction&postcode=800")
        self.assertEqual(bad.status_code, 422)

    async def test_order_and_extension_change_recommendations(self):
        async def first(priorities, visa="417"):
            response = await self.client.post("/api/regional/compare", json={
                "month": 7, "priorities": priorities, "visa": visa, "visa_sector": "fishing",
            })
            self.assertEqual(response.status_code, 200)
            return response.json()["destinations"]

        social_first = [item["name"] for item in await first(["social", "city"])]
        city_first = [item["name"] for item in await first(["city", "social"])]
        self.assertLess(social_first.index("Airlie Beach"), social_first.index("Cairns"))
        self.assertLess(city_first.index("Cairns"), city_first.index("Airlie Beach"))
        for visa, expected in (("417", "figura para pesca"), ("462", "fuera de las coincidencias")):
            destinations = await first(["extension", "social"], visa)
            byron = next(item for item in destinations if item["name"] == "Byron Bay")
            self.assertTrue(any(expected in reason for reason in byron["influence"]))
        duplicate = await self.client.post("/api/regional/compare", json={
            "month": 7, "priorities": ["nature", "nature"],
        })
        self.assertEqual(duplicate.status_code, 422)
