import unittest

from httpx import ASGITransport, AsyncClient

from app import app


class WeeklyBudgetTest(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        self.client = await self.enterAsyncContext(
            AsyncClient(transport=ASGITransport(app=app), base_url="http://testserver")
        )

    async def test_weekly_estimates_cover_all_destinations_and_preserve_missing_hostel(self):
        catalog = (await self.client.get("/api/regional/destinations")).json()
        response = await self.client.get("/api/budget/weekly")
        self.assertEqual(response.status_code, 200)
        estimates = {item["city"]: item for item in response.json()}
        self.assertEqual(set(estimates), {item["name"] for item in catalog})
        self.assertEqual(estimates["Noosa"]["nights"], 7)
        self.assertEqual(estimates["Noosa"]["hostel"], [455, 455])
        self.assertEqual(estimates["Noosa"]["total"], [562, 680])
        self.assertEqual(estimates["Sídney"]["hostel"], [280, 448])
        self.assertEqual(estimates["Sídney"]["total"], [387, 673])
        self.assertIsNone(estimates["Orange"]["hostel"])
        self.assertIsNone(estimates["Orange"]["total"])
        self.assertEqual(estimates["Orange"]["subtotal_without_hostel"], [107, 225])
        self.assertTrue(estimates["Orange"]["alternative"]["url"])

    async def test_car_changes_only_local_transport_and_total(self):
        response = await self.client.get("/api/budget/weekly?has_car=true")
        noosa = next(item for item in response.json() if item["city"] == "Noosa")
        self.assertEqual(noosa["transport"], [75, 135])
        self.assertEqual(noosa["hostel"], [455, 455])
        self.assertEqual(noosa["total"], [627, 760])
