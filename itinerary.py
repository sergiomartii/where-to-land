"""Suggest stages from the regional comparison and a no-income budget."""

from datetime import date, timedelta
from math import ceil, floor
from typing import Annotated

from pydantic import BaseModel, Field, model_validator

from regional import DESTINATION_POSTCODES, Money, RegionalProfile, compare_destinations
from regional_catalog import DESTINATIONS
from visa import HOME_AFFAIRS, SECTORS, Sector, Visa, work_period_status
from weekly_budget import weekly_catalog


STAGE_DAYS = 28
NAMES = {destination.name for destination in DESTINATIONS}
DAY = timedelta(days=1)


class Stage(BaseModel):
    city: str
    starts_on: date
    ends_on: date
    stay_min: Money
    stay_max: Money
    transfer: Money
    remaining: Money
    cost_basis: str
    reasons: list[str]
    moved: bool
    alternative: bool = False
    shorter: bool = False
    extension_visa: Visa | None = None
    extension_sector: Sector | None = None

    @model_validator(mode="after")
    def check_stage(self):
        if self.city not in NAMES or not 1 <= (self.ends_on - self.starts_on).days + 1 <= STAGE_DAYS:
            raise ValueError("La etapa debe corresponder a un destino del catálogo y durar hasta cuatro semanas.")
        return self


class ItineraryRequest(BaseModel):
    profile: RegionalProfile
    year: Annotated[int, Field(ge=2020, le=2100)]
    weeks: Annotated[int, Field(ge=1, le=52)] = 12
    visa_ends_on: date | None = None
    has_car: bool = False
    transfer_per_person: Annotated[int, Field(ge=0, le=100_000)] = 150
    available_budget: Money | None = None
    started: Annotated[list[Stage], Field(max_length=52)] = Field(default_factory=list)

    @model_validator(mode="after")
    def check_started(self):
        if any(current.starts_on != previous.ends_on + DAY for previous, current in zip(self.started, self.started[1:])):
            raise ValueError("Las etapas iniciadas deben ser consecutivas.")
        return self


def describe_stage(stage: Stage):
    result = stage.model_dump()
    visa, sector = stage.extension_visa, stage.extension_sector
    if visa and sector:
        postcode = DESTINATION_POSTCODES[stage.city]
        result["extension"] = {
            "status": work_period_status(visa, sector, postcode, stage.starts_on, stage.ends_on),
            "visa": visa,
            "sector": SECTORS[sector][0],
            "postcode": postcode,
            "source": HOME_AFFAIRS[visa],
        }
    return result


def stage_costs(profile: RegionalProfile, city: str, days: int, weekly):
    quote = profile.quotes.get(city)
    if quote is not None:
        return quote, quote, "Cotización de instalación y cuatro semanas para el grupo"
    total = weekly[city]["total"]
    if total is None:
        return None
    factor = days * profile.party_size / 7
    return floor(total[0] * factor), ceil(total[1] * factor), "Referencia de hostal y gastos semanales"


def rank_options(request, start, days, previous_city, balance, weekly):
    profile = request.profile
    costs = {}
    for city in weekly:
        stay = stage_costs(profile, city, days, weekly)
        if stay is None:
            continue
        moved = previous_city is not None and city != previous_city
        transfer = request.transfer_per_person * profile.party_size if moved else 0
        costs[city] = (*stay, moved, transfer)
    ranked = compare_destinations(profile.model_copy(update={
        "month": start.month,
        "budget": balance,
        "quotes": {city: item[1] + item[4] for city, item in costs.items()},
    }), work_period=(start, start + timedelta(days=days - 1)))["destinations"]

    # Explicit eligibility of budget comes from this stage, including its transfer.
    reserve = profile.reserve
    affordable = [
        item for item in ranked
        if item["name"] in costs and costs[item["name"]][1] + costs[item["name"]][4] + reserve <= balance
    ]
    return affordable, costs


def build_itinerary(request: ItineraryRequest):
    profile = request.profile
    stages = list(request.started)
    fixed_count = len(stages)
    origin = stages[0].starts_on if stages else date(request.year, profile.month, 1)
    end = origin + timedelta(weeks=request.weeks) - DAY
    if request.visa_ends_on is not None:
        end = min(end, request.visa_ends_on)

    start = stages[-1].ends_on + DAY if stages else origin
    previous_city = stages[-1].city if stages else None
    balance = request.available_budget if stages and request.available_budget is not None else (
        stages[-1].remaining if stages else profile.budget
    )
    extension = "extension" in (profile.priorities or [profile.priority])
    weekly = {item["city"]: item for item in weekly_catalog(request.has_car)}
    stop = None

    if balance is None:
        return {"stages": [describe_stage(stage) for stage in stages], "started_count": fixed_count, "planned_until": end, "remaining": None, "stop": None}
    if start > end and not stages:
        stop = {"date": start, "reason": "La fecha de fin del visado es anterior al inicio del plan."}
    elif start - DAY > end and stages:
        stop = {"date": start, "reason": "La etapa iniciada supera el nuevo límite del plan. Revisa las fechas antes de continuar."}

    while start <= end:
        days = min(STAGE_DAYS, (end - start).days + 1)
        options, costs = rank_options(request, start, days, previous_city, balance, weekly)
        shorter_stay = False
        preferred = next(
            (
                item["name"] for item in compare_destinations(profile.model_copy(update={
                    "month": start.month, "budget": None, "quotes": {},
                }), work_period=(start, start + timedelta(days=days - 1)))["destinations"]
                if item["name"] in costs
            ),
            None,
        )
        preferred_unaffordable = (
            preferred is not None
            and costs[preferred][1] + costs[preferred][4] + profile.reserve > balance
        )

        # If a full stage no longer fits, try the longest stay that protects the reserve.
        if not options:
            for shorter in range(days - 1, 0, -1):
                options, costs = rank_options(request, start, shorter, previous_city, balance, weekly)
                if options:
                    days = shorter
                    shorter_stay = True
                    break
        if not options:
            stop = {"date": start, "reason": "El saldo disponible no cubre otra estancia con los costes conocidos sin tocar el colchón."}
            break

        chosen = options[0]
        stay_min, stay_max, basis, moved, transfer = costs[chosen["name"]]
        balance -= stay_max + transfer
        stage_end = start + timedelta(days=days - 1)
        stages.append(Stage(
            city=chosen["name"], starts_on=start, ends_on=stage_end, stay_min=stay_min,
            stay_max=stay_max, transfer=transfer, remaining=balance, cost_basis=basis,
            reasons=[reason for reason in chosen["influence"] if not reason.startswith("Saldo estimado")],
            moved=moved, alternative=preferred_unaffordable and preferred != chosen['name'],
            shorter=shorter_stay,
            extension_visa=profile.visa if extension else None,
            extension_sector=profile.visa_sector if extension else None,
        ))
        previous_city = chosen["name"]
        start = stage_end + DAY
        if shorter_stay:
            stop = {"date": start, "reason": "El presupuesto permite una estancia más corta. Revisa el alojamiento, los costes o los ingresos antes de seguir."}
            break

    return {"stages": [describe_stage(stage) for stage in stages], "started_count": fixed_count, "planned_until": end, "remaining": balance, "stop": stop}
