import unittest

from httpx import ASGITransport, AsyncClient

from app import app


class RegionalTest(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        self.client = await self.enterAsyncContext(
            AsyncClient(transport=ASGITransport(app=app), base_url="http://testserver")
        )

    async def compare(self, **profile):
        response = await self.client.post("/api/regional/compare", json=profile)
        self.assertEqual(response.status_code, 200)
        return response.json()

    async def test_catalog_includes_metro_and_regional_destinations_with_optional_fields(self):
        response = await self.client.get("/api/regional/destinations")
        self.assertEqual(response.status_code, 200)
        catalog = response.json()
        self.assertEqual({row["state"] for row in catalog}, {"Queensland", "New South Wales", "Victoria"})
        self.assertEqual(
            {row["name"] for row in catalog},
            {"Cairns", "Port Douglas", "Airlie Beach", "Noosa", "Byron Bay", "Orange", "Sydney CBD", "Bondi Beach (Sídney)", "Manly Beach (Sídney)", "Melbourne", "Brisbane",
             "Gold Coast", "Townsville", "Coffs Harbour", "Port Macquarie"},
        )
        for month in range(1, 13):
            result = await self.compare(month=month, priority="nature")
            self.assertEqual(len(result["destinations"]), len(catalog))
            self.assertTrue(all(row["budget_margin"] is None for row in result["destinations"]))
            for row in result["destinations"]:
                self.assertTrue(row["missing"])
                self.assertTrue(all(source["checked_on"] for source in row["sources"]))

    async def test_month_and_sector_change_the_order_of_affordable_destinations(self):
        profile = {
            "priority": "work",
            "budget": 2400,
            "reserve": 200,
            "quotes": {"Orange": 1500, "Airlie Beach": 1600, "Cairns": 1700},
        }
        summer = await self.compare(month=1, sector="harvest", **profile)
        winter = await self.compare(month=7, sector="harvest", **profile)
        hospitality = await self.compare(month=7, sector="hospitality", **profile)
        for result, name, reason in (
            (summer, "Orange", "cosecha de cerezas"),
            (winter, "Airlie Beach", "temporada de caña"),
            (hospitality, "Cairns", "señal indirecta"),
        ):
            first = result["destinations"][0]
            self.assertEqual(first["name"], name)
            self.assertGreaterEqual(first["budget_margin"], 0)
            self.assertTrue(any(reason in text for text in first["influence"]))

    async def test_budget_and_arrival_context(self):
        result = await self.compare(
            month=1, priority="savings", sector="hospitality", budget=2000, reserve=200,
            party_size=2, confirmed_stay="Noosa", local_contact="Noosa",
            english="basic", experience=False, quotes={"Noosa": 1600, "Byron Bay": 1900},
        )
        first, *_, last = result["destinations"]
        self.assertEqual((first["name"], first["budget_margin"]), ("Noosa", 200))
        self.assertEqual((last["name"], last["budget_margin"]), ("Byron Bay", -100))
        self.assertTrue(first["housing_peak"])
        self.assertTrue(any("Ya tienes alojamiento" in text for text in first["influence"]))
        self.assertTrue(any("contacto local" in text for text in first["influence"]))
        self.assertFalse(any("Comprueba con antelación" in text for text in first["influence"]))
        self.assertEqual(len(result["guidance"]), 3)

    async def test_ratings_follow_selected_priorities_and_keep_climate_separate(self):
        profile = {"priorities": ["social", "savings", "work"], "sector": "hospitality",
                   "budget": 2000, "quotes": {"Cairns": 1600}}
        july = await self.compare(month=7, **profile)
        january = await self.compare(month=1, **profile)
        cairns = next(row for row in july["destinations"] if row["name"] == "Cairns")
        summer = next(row for row in january["destinations"] if row["name"] == "Cairns")
        self.assertEqual(cairns["ratings"], [
            {"priority": "social", "stars": 0}, {"priority": "savings", "stars": 1},
            {"priority": "work", "stars": 5},
        ])
        self.assertGreater(cairns["climate_rating"], summer["climate_rating"])
        self.assertIsNone(next(row for row in july["destinations"] if row["name"] == "Noosa")["ratings"][1]["stars"])

    async def test_invalid_month_or_quote_is_rejected(self):
        for profile in ({"month": 0}, {"quotes": {"Cairns": -100}}):
            response = await self.client.post(
                "/api/regional/compare", json={"month": 1, "priority": "savings", **profile},
            )
            self.assertEqual(response.status_code, 422)
