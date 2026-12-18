import unittest

from httpx import ASGITransport, AsyncClient

from app import app


COSTS = {
    "temporary_stay": 200,
    "bond": 600,
    "weekly_rent": 150,
    "weekly_transport": 20,
    "weekly_basics": 80,
}


class ApiTest(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        self.client = await self.enterAsyncContext(
            AsyncClient(transport=ASGITransport(app=app), base_url="http://testserver")
        )

    async def test_recommendation_uses_calendar_month(self):
        for month, city in ((1, "Melbourne"), (7, "Darwin")):
            with self.subTest(month=month):
                response = await self.client.get("/api/recommendation", params={"month": month})
                self.assertEqual(response.status_code, 200)
                self.assertEqual(response.json()["city"], city)
                self.assertTrue(response.json()["source"].startswith("https://www.bom.gov.au/"))
        invalid = await self.client.get("/api/recommendation?month=13")
        self.assertEqual(invalid.status_code, 422)

    async def test_zones_include_existing_cities_and_costs(self):
        response = await self.client.get("/api/zones")
        self.assertEqual(response.status_code, 200)
        catalog = {item["city"]: item for item in response.json()}
        comparison = await self.client.get("/api/regional/destinations")
        self.assertEqual(set(catalog), {item["name"] for item in comparison.json()})
        self.assertEqual(catalog["Cairns"]["zones"], [{"name": "Cairns", "costs": None}])
        for name, rent in (("Sydney CBD", 330), ("Bondi Beach (Sídney)", 500), ("Manly Beach (Sídney)", 450)):
            self.assertEqual(catalog[name]["zones"][0]["costs"]["weekly_rent"], rent)

    async def test_budget_calculation_and_input_validation(self):
        request = {"budget": 2000, "reserve": 200, "zones": {"Parramatta": COSTS}}
        response = await self.client.post("/api/budget/compare", json=request)
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["results"]["Parramatta"]["weeks"], 4)
        self.assertIsNone(response.json()["warning"])

        response = await self.client.post("/api/budget/compare", json={**request, "budget": 500})
        self.assertIn("Todas las zonas", response.json()["warning"])
        for invalid in ({"budget": -1}, {"reserve": 2.5}, {"zones": {}}):
            with self.subTest(invalid=invalid):
                response = await self.client.post("/api/budget/compare", json={**request, **invalid})
                self.assertEqual(response.status_code, 422)
