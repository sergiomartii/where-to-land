import json
import os
from pathlib import Path
from typing import Annotated

from dotenv import load_dotenv
from openai import OpenAI
from pydantic import BaseModel, ConfigDict, Field, StringConstraints

from regional import PRIORITIES, RegionalProfile, compare_destinations


ROOT = Path(__file__).resolve().parent
PROMPT = ROOT / "prompts" / "destination-recommendation.md"
Sentence = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=400)]


class DestinationRecommendation(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)

    destino_recomendado: str
    motivos: Annotated[list[Sentence], Field(min_length=1, max_length=4)]
    datos_por_confirmar: Annotated[list[Sentence], Field(max_length=4)]


class AIUnavailable(Exception):
    pass


class InvalidRecommendation(ValueError):
    pass


def recommend_with_ai(profile: RegionalProfile) -> DestinationRecommendation:
    load_dotenv(ROOT / ".env")
    key = os.getenv("OPENAI_API_KEY", "").strip()
    model = os.getenv("OPENAI_MODEL", "").strip()
    if not key or not model:
        raise AIUnavailable

    ranking = compare_destinations(profile)
    top = ranking["destinations"][:5]
    candidates = [row for row in top if row["budget_margin"] is None or row["budget_margin"] >= 0] or top
    names = {row["name"] for row in candidates}
    profile_data = profile.model_dump(exclude={"quotes", "confirmed_stay", "local_contact", "priority", "priorities"})
    profile_data["prioridades_ordenadas"] = [
        PRIORITIES[priority] for priority in profile.priorities or [profile.priority or "nature"]
    ]
    profile_data["alojamiento_confirmado_en"] = profile.confirmed_stay if profile.confirmed_stay in names else None
    profile_data["contacto_local_en"] = profile.local_contact if profile.local_contact in names else None
    profile_data["cotizaciones_cuatro_semanas_aud"] = {
        row["name"]: profile.quotes[row["name"]] for row in candidates if row["name"] in profile.quotes
    }
    payload = {
        "perfil": profile_data,
        "orientacion": ranking["guidance"],
        "candidatos": [
            {key: value for key, value in row.items() if key != "sources"} for row in candidates
        ],
    }
    with OpenAI(api_key=key, timeout=15, max_retries=0) as client:
        response = client.responses.parse(
            model=model,
            instructions=PROMPT.read_text(encoding="utf-8"),
            input=json.dumps(payload, ensure_ascii=False),
            text_format=DestinationRecommendation,
            store=False,
        )
    if response.status != "completed" or response.output_parsed is None:
        raise InvalidRecommendation
    result = DestinationRecommendation.model_validate(response.output_parsed)
    if result.destino_recomendado not in names:
        raise InvalidRecommendation
    return result
