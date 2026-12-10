from datetime import date
from typing import Annotated

from fastapi import FastAPI, Query
from pydantic import BaseModel, Field

from budget import calculate_budget
from regional import RegionalProfile, compare_destinations
from regional_catalog import DESTINATIONS
from recommendation import MONTHS, SOURCE_URL, recommend_destination
from visa import Sector, Visa, map_areas, postcode_match, sector_options
from zone_catalog import SOURCES, ZONES


app = FastAPI(title="Ruta Australia")
Amount = Annotated[int, Field(strict=True, ge=0, le=1_000_000_000)]


class Costs(BaseModel):
    temporary_stay: Amount
    bond: Amount
    weekly_rent: Amount
    weekly_transport: Amount
    weekly_basics: Amount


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
    return [
        {
            "city": city,
            "rent_source": SOURCES[city][0],
            "transit_source": SOURCES[city][1],
            "zones": [
                {"name": name, "costs": Costs(**dict(zip(Costs.model_fields, values, strict=True)))}
                for name, values in city_zones.items()
            ],
        }
        for city, city_zones in ZONES.items()
    ]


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
    return [{"name": destination.name, "state": destination.state} for destination in DESTINATIONS]


@app.post("/api/regional/compare")
def regional_comparison(profile: RegionalProfile):
    return compare_destinations(profile)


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
