from datetime import date
from typing import Annotated

from fastapi import FastAPI, HTTPException, Query
from openai import OpenAIError, RateLimitError
from pydantic import BaseModel, Field, ValidationError

from ai_destination import AIUnavailable, DestinationRecommendation, InvalidRecommendation, recommend_with_ai
from budget import calculate_budget
from itinerary import ItineraryRequest, build_itinerary
from regional import DESTINATION_POSTCODES, RegionalProfile, compare_destinations
from regional_catalog import DESTINATIONS, NSW_RENT, QLD_RENT
from recommendation import MONTHS, SOURCE_URL, recommend_destination
from visa import Sector, Visa, map_areas, postcode_match, sector_options
from weekly_budget import weekly_catalog
from zone_catalog import ROOM_REFERENCES, SOURCES, ZONES


app = FastAPI(title="Where to Land")
Amount = Annotated[int, Field(strict=True, ge=0, le=1_000_000_000)]


Cost = Annotated[float, Field(strict=True, ge=0, le=1_000_000_000)]


class Costs(BaseModel):
    temporary_stay: Cost
    bond: Cost
    weekly_rent: Cost
    weekly_transport: Cost
    weekly_basics: Cost


class Comparison(BaseModel):
    budget: Amount
    reserve: Amount
    zones: Annotated[dict[str, Costs], Field(min_length=1, max_length=20)]


@app.get("/api/recommendation")
def recommendation(month: Annotated[int, Query(ge=1, le=12)]):
    city, explanation = recommend_destination(MONTHS[month - 1])
    return {"city": city, "explanation": explanation, "source": SOURCE_URL}


@app.get("/api/zones")
def zones():
    budget_catalog = [
        {
            "city": city,
            "rent_source": SOURCES[city][0],
            "transit_source": SOURCES[city][1],
            "room_reference": ROOM_REFERENCES.get(city),
            "zones": [
                {"name": name, "costs": Costs(**dict(zip(Costs.model_fields, values, strict=True)))}
                for name, values in city_zones.items()
            ],
        }
        for city, city_zones in ZONES.items()
    ]
    state_sources = {
        "Queensland": (QLD_RENT, SOURCES["Brisbane"][1]),
        "New South Wales": (NSW_RENT, SOURCES["Sydney CBD"][1]),
    }
    for destination in DESTINATIONS:
        if destination.name not in ZONES:
            rent_source, transit_source = state_sources[destination.state]
            budget_catalog.append({
                "city": destination.name,
                "rent_source": rent_source,
                "transit_source": transit_source,
                "zones": [{"name": destination.name, "costs": None}],
            })
    return budget_catalog


@app.get("/api/budget/weekly")
def budget_weekly(has_car: bool = False):
    return weekly_catalog(has_car)


@app.post("/api/budget/compare")
def compare(request: Comparison):
    results = {
        name: calculate_budget(request.budget, request.reserve, **costs.model_dump())
        for name, costs in request.zones.items()
    }
    warning = None
    if all(result.available_after_reserve < 0 for result in results.values()):
        warning = "Todas las zonas comparadas superan tu presupuesto al reservar el colchón."
    elif all(result.available_after_reserve < result.weekly_cost for result in results.values()):
        warning = "Ninguna zona comparada cubre una semana completa sin usar el colchón."
    return {"results": results, "warning": warning}


@app.get("/api/regional/destinations")
def regional_destinations():
    return [
        {
            "name": destination.name,
            "state": destination.state,
            "postcode": DESTINATION_POSTCODES[destination.name],
        }
        for destination in DESTINATIONS
    ]


@app.post("/api/regional/compare")
def regional_comparison(profile: RegionalProfile):
    return compare_destinations(profile)


@app.post("/api/regional/recommendation", response_model=DestinationRecommendation)
def regional_ai_recommendation(profile: RegionalProfile):
    try:
        return recommend_with_ai(profile)
    except AIUnavailable:
        raise HTTPException(503, "La recomendación con IA aún no está configurada.") from None
    except RateLimitError:
        raise HTTPException(429, "La IA ha alcanzado su límite de uso. Inténtalo más tarde.") from None
    except (OpenAIError, InvalidRecommendation, ValidationError, OSError):
        raise HTTPException(502, "No se pudo obtener una recomendación válida de la IA.") from None


@app.get("/api/visa/sectors")
def visa_sectors(visa: Visa):
    return sector_options(visa)


@app.get("/api/visa/areas")
def visa_areas(visa: Visa, sector: Sector, work_date: date | None = None):
    return map_areas(visa, sector, work_date or date.today())


@app.get("/api/visa/postcode")
def visa_postcode(
    visa: Visa, sector: Sector, postcode: Annotated[str, Query(pattern=r"^[0-9]{4}$")],
    work_date: date | None = None,
):
    return postcode_match(visa, sector, postcode, work_date or date.today())


@app.post("/api/itinerary")
def itinerary(request: ItineraryRequest):
    return build_itinerary(request)
