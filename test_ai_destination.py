import json
import unittest
from types import SimpleNamespace
from unittest.mock import patch

from httpx import ASGITransport, AsyncClient, Request, Response
from openai import APITimeoutError, RateLimitError

from app import app


class AIDestinationTest(unittest.IsolatedAsyncioTestCase):
    profile = {
        "month": 1,
        "priorities": ["work", "savings"],
        "sector": "harvest",
        "budget": 2000,
        "reserve": 200,
        "quotes": {"Orange": 1000, "Cairns": 2200},
    }

    async def asyncSetUp(self):
        self.client = await self.enterAsyncContext(
            AsyncClient(transport=ASGITransport(app=app), base_url="http://testserver")
        )
        self.enterContext(patch("ai_destination.load_dotenv"))
        self.enterContext(patch.dict("os.environ", {"OPENAI_API_KEY": "test-key", "OPENAI_MODEL": "test-model"}))
        self.sdk = self.enterContext(patch("ai_destination.OpenAI"))
        self.parse = self.sdk.return_value.__enter__.return_value.responses.parse

    async def request(self):
        return await self.client.post("/api/regional/recommendation", json=self.profile)

    def reply(self, **overrides):
        result = {
            "destino_recomendado": "Orange",
            "motivos": ["Enero coincide con la temporada de cosecha y quedan 800 AUD tras reservar el colchón."],
            "datos_por_confirmar": ["Confirma una vacante y su dirección antes de desplazarte."],
            **overrides,
        }
        self.parse.return_value = SimpleNamespace(status="completed", output_parsed=result)
        return result

    async def test_valid_profile_returns_personalized_recommendation(self):
        expected = self.reply()
        response = await self.request()
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), expected)
        options = self.parse.call_args.kwargs
        payload = json.loads(options["input"])
        self.assertEqual(payload["perfil"]["prioridades_ordenadas"], ["Trabajo", "Ahorro"])
        self.assertEqual(payload["perfil"]["month"], 1)
        self.assertEqual(payload["candidatos"][0]["budget_margin"], 800)
        self.assertEqual(options["model"], "test-model")
        self.assertFalse(options["store"])

    async def test_destination_outside_feasible_candidates_is_rejected(self):
        self.reply(destino_recomendado="Cairns")
        response = await self.request()
        self.assertEqual(response.status_code, 502)
        candidates = json.loads(self.parse.call_args.kwargs["input"])["candidatos"]
        self.assertNotIn("Cairns", {candidate["name"] for candidate in candidates})

    async def test_invalid_json_contract_returns_502(self):
        self.reply(motivos=["  "])
        response = await self.request()
        self.assertEqual(response.status_code, 502)
        self.assertIn("recomendación válida", response.json()["detail"])

    async def test_rate_limit_returns_429(self):
        upstream = Response(429, request=Request("POST", "https://api.openai.com/v1/responses"))
        self.parse.side_effect = RateLimitError("upstream detail", response=upstream, body=None)
        response = await self.request()
        self.assertEqual(response.status_code, 429)
        self.assertIn("límite de uso", response.json()["detail"])

    async def test_timeout_preserves_regular_comparison(self):
        self.parse.side_effect = APITimeoutError(Request("POST", "https://api.openai.com/v1/responses"))
        self.assertEqual((await self.request()).status_code, 502)
        comparison = await self.client.post("/api/regional/compare", json=self.profile)
        self.assertEqual(comparison.status_code, 200)
        self.assertEqual(comparison.json()["destinations"][0]["name"], "Orange")
