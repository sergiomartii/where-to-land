import unittest
from datetime import date

from httpx import ASGITransport, AsyncClient

from app import app
from regional import DESTINATION_POSTCODES


class ItineraryTest(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        self.client = await self.enterAsyncContext(
            AsyncClient(transport=ASGITransport(app=app), base_url="http://testserver")
        )

    async def plan(self, profile=None, **options):
        request = {
            "profile": {"month": 7, "priorities": ["work", "nature"], "sector": "harvest",
                        "budget": 10000, "reserve": 500, **(profile or {})},
            "year": 2027, **options,
        }
        response = await self.client.post("/api/itinerary", json=request)
        self.assertEqual(response.status_code, 200, response.text)
        return response.json()

    async def test_month_and_priorities_change_starting_city_within_visa(self):
        quotes = {"Airlie Beach": 1200, "Cairns": 1600, "Orange": 800}
        summer = await self.plan({"month": 1, "quotes": quotes}, visa_ends_on="2027-01-16")
        winter = await self.plan({"quotes": quotes})
        hospitality = await self.plan({"sector": "hospitality", "quotes": quotes})
        first = summer["stages"][0]
        self.assertEqual((first["city"], first["starts_on"], first["ends_on"]), ("Orange", "2027-01-01", "2027-01-16"))
        self.assertEqual(winter["stages"][0]["city"], "Airlie Beach")
        self.assertEqual(hospitality["stages"][0]["city"], "Cairns")
        for stage in winter["stages"]:
            self.assertGreaterEqual(stage["remaining"], 500)
            self.assertLessEqual(date.fromisoformat(stage["ends_on"]), date.fromisoformat(winter["planned_until"]))

    async def test_expensive_move_replans_and_preserves_started_stage(self):
        quotes = {"Cairns": 1600, "Airlie Beach": 1200, "Orange": 600}
        original = await self.plan({"sector": "hospitality", "quotes": quotes})
        started = original["stages"][0]
        self.assertEqual(started["city"], "Cairns")
        revised = await self.plan(
            {"quotes": quotes}, started=[started], available_budget=1400, transfer_per_person=200,
        )
        self.assertEqual(revised["stages"][0], started)
        self.assertEqual(revised["started_count"], 1)
        next_stage = revised["stages"][1]
        self.assertEqual(next_stage["city"], "Orange")
        self.assertEqual(next_stage["starts_on"], "2027-07-29")
        self.assertEqual(next_stage["transfer"], 200)
        self.assertEqual(next_stage["remaining"], 600)
        self.assertTrue(next_stage["alternative"])
        self.assertIsNotNone(revised["stop"])

    async def test_same_city_has_no_transfer_and_low_balance_stops_early(self):
        route = await self.plan({"budget": 2500, "quotes": {"Airlie Beach": 900}}, weeks=12)
        self.assertEqual([stage["city"] for stage in route["stages"][:2]], ["Airlie Beach", "Airlie Beach"])
        self.assertEqual(route["stages"][1]["transfer"], 0)
        self.assertLess(len(route["stages"]), 4)
        self.assertGreaterEqual(route["remaining"], 500)
        self.assertIsNotNone(route["stop"])

        unavailable = await self.plan({"budget": 500})
        self.assertEqual(unavailable["stages"], [])
        self.assertEqual(unavailable["remaining"], 500)

    async def test_extension_checks_sector_subclass_and_dates_of_each_stage(self):
        quotes = {city: 20000 for city in DESTINATION_POSTCODES}
        quotes["Byron Bay"] = 600
        profile = {"priorities": ["extension"], "visa_sector": "fishing", "quotes": quotes}
        first = await self.plan({**profile, "visa": "417"}, weeks=4)
        later = await self.plan({**profile, "visa": "462"}, weeks=8, started=first["stages"])
        self.assertEqual(later["stages"][0], first["stages"][0])
        self.assertEqual(later["stages"][0]["extension"]["status"], "match")
        self.assertEqual(later["stages"][1]["extension"]["status"], "no_match")
        self.assertEqual(later["stages"][1]["extension"]["postcode"], "2481")
        self.assertIn("specified-subclass-462-work", later["stages"][1]["extension"]["source"])

        quotes["Cairns"], quotes["Byron Bay"] = 600, 20000
        historic = await self.plan(
            {**profile, "visa": "417", "visa_sector": "hospitality", "month": 6},
            year=2021, weeks=8,
        )
        self.assertEqual(
            [stage["extension"]["status"] for stage in historic["stages"]],
            ["partial_period", "match"],
        )
