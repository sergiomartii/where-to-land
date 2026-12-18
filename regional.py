from datetime import date
from typing import Annotated, Literal

from pydantic import BaseModel, Field, field_validator

from regional_catalog import CHECKED_ON, DESTINATIONS, NSW_RENT, QLD_RENT, VIC_RENT
from zone_catalog import ZONES
from visa import HOME_AFFAIRS, SECTORS, Sector, Visa, work_period_status


Money = Annotated[int, Field(strict=True, ge=0, le=1_000_000_000)]
PRIORITIES = {
    "savings": "Ahorro",
    "work": "Trabajo",
    "social": "Vida social",
    "city": "Vida urbana",
    "nature": "Naturaleza",
    "extension": "Trabajar para la extensión",
}
Priority = Literal["savings", "work", "social", "city", "nature", "extension"]
DESTINATION_POSTCODES = {
    "Cairns": "4870", "Port Douglas": "4877", "Airlie Beach": "4802",
    "Noosa": "4567", "Byron Bay": "2481", "Orange": "2800",
    "Sydney CBD": "2000", "Bondi Beach (Sídney)": "2026", "Manly Beach (Sídney)": "2095",
    "Melbourne": "3000", "Brisbane": "4000",
    "Gold Coast": "4217", "Townsville": "4810", "Coffs Harbour": "2450", "Port Macquarie": "2444",
}


class RegionalProfile(BaseModel):
    month: Annotated[int, Field(ge=1, le=12)]
    priority: Priority | None = None
    priorities: Annotated[list[Priority], Field(min_length=1, max_length=6)] | None = None
    visa: Visa | None = None
    visa_sector: Sector | None = None
    sector: Literal["hospitality", "harvest"] | None = None
    budget: Money | None = None
    reserve: Money = 0
    party_size: Annotated[int, Field(ge=1, le=20)] = 1
    confirmed_stay: str | None = None
    local_contact: str | None = None
    english: Literal["basic", "intermediate", "advanced"] | None = None
    experience: bool | None = None
    quotes: Annotated[dict[str, Money], Field(max_length=len(DESTINATIONS))] = Field(default_factory=dict)

    @field_validator("priorities")
    @classmethod
    def validate_order(cls, priorities):
        if priorities and len(priorities) != len(set(priorities)):
            raise ValueError("Cada prioridad debe aparecer una sola vez.")
        return priorities


def source(label, url):
    return {"label": label, "url": url, "checked_on": CHECKED_ON}


def stars(value: float) -> int:
    return round(max(0, min(1, value)) * 5)


def compare_destinations(profile: RegionalProfile, *, work_period: tuple[date, date] | None = None):
    priorities = profile.priorities or [profile.priority or "nature"]
    weights = {priority: 0.5**index for index, priority in enumerate(priorities)}
    start, end = work_period or (date.today(),) * 2
    results = []
    for destination in DESTINATIONS:
        index = profile.month - 1
        temperature = destination.maximum_c[index]
        rainfall = destination.rainfall_mm[index]
        score = 35 - min(rainfall / 10, 35) - abs(24 - temperature)
        climate_rating = stars(score / 35)
        ratings = {
            priority: 5 if priority in destination.interests else 0
            for priority in priorities if priority in ("social", "city", "nature")
        }
        ratings.update({priority: None for priority in priorities if priority not in ratings})
        influence = [f"Clima histórico de ese mes: {temperature:g} °C de máxima media y {rainfall:g} mm de lluvia."]
        if destination.name in ("Bondi Beach (Sídney)", "Manly Beach (Sídney)"):
            influence.append("Referencia de clima para Sídney: estación de Observatory Hill.")
        missing = ["Disponibilidad real de alojamiento y vacantes de empleo."]
        sources = [
            source(f"Bureau of Meteorology · {destination.station}", f"https://www.bom.gov.au/climate/averages/tables/cw_{destination.station_code}.shtml"),
            source("Perfil local y temporada turística", destination.tourism_source),
            source(
                "Alquileres de referencia por código postal",
                {"Queensland": QLD_RENT, "New South Wales": NSW_RENT, "Victoria": VIC_RENT}[destination.state],
            ),
        ]
        if destination.name == "Port Douglas":
            influence.append("La serie de máximas de Port Douglas termina en 1968. Léela como una referencia histórica.")
        if destination.housing_source:
            sources.append(source("Temporada alta y alojamiento temporal", destination.housing_source))

        peak = profile.month in destination.housing_peak_months
        if peak and profile.confirmed_stay != destination.name:
            score -= 10
            influence.append("Temporada turística alta. Comprueba con antelación el alojamiento temporal.")
        elif not destination.housing_peak_months:
            missing.append("Calendario local de presión sobre el alojamiento temporal.")

        if destination.name == profile.confirmed_stay:
            score += 12
            influence.append("Ya tienes alojamiento de llegada en este destino.")
        if destination.name == profile.local_contact:
            score += 5
            influence.append("Tienes un contacto local que puede ayudarte al llegar.")

        for index, priority in enumerate(priorities, start=1):
            if priority in destination.interests:
                score += 25 * weights[priority]
                influence.append(f"Encaja con tu prioridad {index}: {PRIORITIES[priority].lower()}.")
        if "extension" in weights:
            if profile.visa and profile.visa_sector:
                code = DESTINATION_POSTCODES[destination.name]
                status = work_period_status(profile.visa, profile.visa_sector, code, start, end)
                ratings["extension"] = {"match": 5, "check_address": 2, "partial_period": 2, "no_match": 0}.get(status)
                sources.append(source(f"Trabajo especificado · {profile.visa}", HOME_AFFAIRS[profile.visa]))
                label = SECTORS[profile.visa_sector][0]
                if status == "match":
                    score += 60 * weights["extension"]
                    influence.append(f"El código de referencia {code} figura para {label.lower()} con la subclase {profile.visa}.")
                elif status == "check_address":
                    score += 15 * weights["extension"]
                    influence.append(f"El código {code} se solapa con un área declarada. Comprueba la dirección exacta.")
                elif status == "partial_period":
                    score += 15 * weights["extension"]
                    influence.append(f"Las reglas para el código {code} cambian durante la etapa. Comprueba las fechas del puesto.")
                else:
                    influence.append(f"El código de referencia {code} queda fuera de las coincidencias para {label.lower()} con la subclase {profile.visa}.")
                missing.append("Tareas, fechas y código postal del lugar de trabajo de una oferta concreta.")
            else:
                missing.append("Subclase de visado y sector para orientar la búsqueda de trabajo especificado.")

        if profile.sector == "harvest":
            if destination.harvest_months:
                sources.append(source("Calendario regional de cosecha", destination.harvest_source))
                in_season = profile.month in destination.harvest_months
                if "work" in weights:
                    ratings["work"] = 5 if in_season else 1
                if in_season:
                    score += 25 + 40 * weights.get("work", 0)
                influence.append(
                    f"El mes coincide con la {destination.harvest_window}. Comprueba dónde se realiza el trabajo."
                    if in_season else f"El mes queda fuera de la {destination.harvest_window}."
                )
            else:
                missing.append("Calendario local de cosecha por cultivo.")
        elif profile.sector == "hospitality":
            if destination.tourism_months:
                in_season = profile.month in destination.tourism_months
                if "work" in weights:
                    ratings["work"] = 5 if in_season else 1
                if in_season:
                    score += 20 + 35 * weights.get("work", 0)
                    influence.append("El mes coincide con una temporada turística documentada. Es una señal indirecta para hostelería y turismo.")
                else:
                    influence.append("El mes queda fuera de la ventana turística reseñada para orientar la búsqueda en hostelería.")
            else:
                missing.append("Calendario turístico estacional para orientar la búsqueda en hostelería.")
        else:
            if destination.harvest_months:
                sources.append(source("Calendario regional de cosecha", destination.harvest_source))
                influence.append(f"Referencia agrícola: {destination.harvest_window}.")
            if destination.tourism_months and profile.month in destination.tourism_months:
                influence.append("El mes coincide con una temporada turística documentada.")
            if "work" in weights:
                missing.append("Vacantes por sector en el mes de llegada.")

        quote = profile.quotes.get(destination.name)
        margin = None if quote is None or profile.budget is None else profile.budget - profile.reserve - quote
        if quote is None:
            missing.append("Coste total de instalación y cuatro semanas para tu grupo.")
        elif margin is not None:
            influence.append(f"Saldo estimado para {profile.party_size} persona(s), tras reservar el colchón: {margin} AUD.")
            if "savings" in weights:
                share = margin / max(profile.budget, 1)
                ratings["savings"] = stars(share)
                if margin >= 0:
                    score += 40 * weights["savings"] * share

        # First compare known viable quotes, then unknown quotes, then shortfalls.
        budget_tier = 0 if margin is not None and margin >= 0 else 1 if margin is None else 2
        results.append((budget_tier, -score, destination.name, {
            "name": destination.name,
            "state": destination.state,
            "profile": destination.profile,
            "station": destination.station,
            "maximum_c": temperature,
            "rainfall_mm": rainfall,
            "climate_rating": climate_rating,
            "ratings": [{"priority": priority, "stars": ratings[priority]} for priority in priorities],
            "housing_peak": peak,
            "budget_margin": margin,
            "weekly_room_example": ZONES[destination.name][destination.name][2]
            if destination.name in ZONES and destination.name in ZONES[destination.name] else None,
            "influence": influence,
            "missing": missing,
            "sources": sources,
        }))

    guidance = []
    if profile.party_size > 1:
        guidance.append("Introduce el presupuesto y los costes de las cuatro semanas para todo el grupo.")
    if profile.sector and profile.english == "basic":
        guidance.append("Comprueba el nivel de inglés que pide cada oferta antes de desplazarte.")
    if profile.sector and profile.experience is False:
        guidance.append("Busca ofertas de entrada o con formación y comprueba sus requisitos.")
    return {
        "destinations": [item[3] for item in sorted(results, key=lambda item: item[:3])],
        "guidance": guidance,
    }
