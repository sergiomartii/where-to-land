import json
from datetime import date
from pathlib import Path
from typing import Literal


Visa = Literal["417", "462"]
Sector = Literal[
    "agriculture", "construction", "hospitality", "fishing", "forestry",
    "mining", "bushfire", "severe_weather", "covid_health",
]

DATA = Path(__file__).with_name("data")
AREAS = json.loads((DATA / "visa-areas.json").read_text())
GEOGRAPHY = json.loads((DATA / "visa-geography.json").read_text())
POSTCODES = GEOGRAPHY["postcodes"]
CHECKED_ON = "2026-12-10"
TOURISM_EXCEPTIONS = {"4406", "4416", "4498", "7215"}
HOME_AFFAIRS = {
    "417": "https://immi.homeaffairs.gov.au/supporting/Pages/Work/specified-work.aspx",
    "462": "https://immi.homeaffairs.gov.au/supporting/Pages/Work/specified-subclass-462-work.aspx",
}
INSTRUMENTS = {
    "417": "https://www.legislation.gov.au/F2022L00271/latest/text",
    "462": "https://www.legislation.gov.au/F2022L00272/latest/text",
}
SECTORS = {
    "agriculture": ("Agricultura y ganadería", "Por ejemplo, cosechar o empacar frutas y hortalizas, o realizar tareas de cultivo o cría admitidas."),
    "construction": ("Construcción", "Incluye edificación, obra civil, preparación de terrenos y tareas de instalación o acabado incluidas en la norma."),
    "hospitality": ("Turismo y hostelería", "Incluye alojamiento, restauración y determinados servicios directos a turistas. Comprueba el código del lugar de trabajo."),
    "fishing": ("Pesca y perlas", "Busca tareas directamente vinculadas a la captura de especies acuáticas o a la obtención o cultivo de perlas."),
    "forestry": ("Silvicultura y tala", "Incluye determinadas tareas de plantación, tala y transporte de árboles para su primer procesamiento."),
    "mining": ("Minería", "Incluye determinadas tareas de extracción, exploración o apoyo minero en zonas regionales."),
    "bushfire": ("Recuperación tras incendios", "El trabajo ha de estar relacionado con la recuperación en el área declarada. Puede ser remunerado o voluntario."),
    "severe_weather": ("Recuperación tras inundaciones, ciclones u otro temporal", "Se ha de realizar trabajo de recuperación en el área declarada. Puede ser remunerado o voluntario."),
    "covid_health": ("Trabajo sanitario crítico por COVID-19", "Solo actividades críticas relacionadas con la respuesta sanitaria al COVID-19, incluido el apoyo que admita la norma."),
}
START_DATES = {
    "bushfire": date(2019, 8, 1),
    "severe_weather": date(2022, 1, 1),
    "covid_health": date(2020, 2, 1),
}
TOURISM_START = date(2021, 6, 22)
CODES = {
    group: {
        f"{code:04d}"
        for lower, upper in areas["postcodes"]
        for code in range(int(lower), int(upper) + 1)
    }
    for group, areas in AREAS.items()
}


def sector_options(visa: Visa):
    return [{"id": key, "label": info[0]} for key, info in SECTORS.items() if not (visa == "462" and key == "mining")]


def groups_for(visa: Visa, sector: Sector, work_date: date) -> tuple[str, ...]:
    if sector == "mining" and visa == "462":
        return ()
    if sector in START_DATES and work_date < START_DATES[sector]:
        return ()
    if sector in ("bushfire", "severe_weather", "covid_health"):
        return (sector,)
    if sector == "hospitality":
        if work_date < TOURISM_START:
            return ("north",) if visa == "462" else ()
        return ("north", "remote", "tourism_exceptions")
    if visa == "417":
        return ("regional",)
    return ("north", "regional") if sector in ("agriculture", "construction") else ("north",)


def postal_match(code: str, states: list[str], groups: tuple[str, ...]) -> bool:
    return any(
        group == "covid_health"
        or (code in TOURISM_EXCEPTIONS if group == "tourism_exceptions" else (
            code in CODES[group] or any(state in AREAS[group]["whole"] for state in states)
        ))
        for group in groups
    )


def postcode_match(visa: Visa, sector: Sector, code: str, work_date: date):
    groups = groups_for(visa, sector, work_date)
    states, councils = POSTCODES.get(code, ([], []))
    matching_councils = sorted({
        GEOGRAPHY["councils"][council][0]
        for group in groups
        for council in set(GEOGRAPHY["declared"].get(group, ())).intersection(councils)
    })
    listed = (code in POSTCODES or any(code in codes for codes in CODES.values()) or code in TOURISM_EXCEPTIONS)
    return {
        "postcode": code,
        "has_boundary": code in POSTCODES,
        "states": states,
        "status": (
            "match" if listed and postal_match(code, states, groups)
            else "check_address" if matching_councils
            else "no_match" if listed else "unknown"
        ),
        "councils": matching_councils,
    }


def work_period_status(visa: Visa, sector: Sector, code: str, start: date, end: date):
    # Rules are constant between the sector's effective dates.
    transition = TOURISM_START if sector == "hospitality" else START_DATES.get(sector)
    dates = [start, transition] if transition and start < transition <= end else [start]
    statuses = {postcode_match(visa, sector, code, day)["status"] for day in dates}
    return statuses.pop() if len(statuses) == 1 else "partial_period"


def map_areas(visa: Visa, sector: Sector, work_date: date):
    groups = groups_for(visa, sector, work_date)
    codes = sorted(code for code, (states, _) in POSTCODES.items() if postal_match(code, states, groups))
    return {
        "visa": visa,
        "sector": sector,
        "work_date": work_date,
        "postcodes": codes,
        "unmapped_postcodes": sorted({
            code for group in groups for code in (
                TOURISM_EXCEPTIONS if group == "tourism_exceptions" else CODES.get(group, ())
            ) if code not in POSTCODES
        }),
        "councils": {
            code: GEOGRAPHY["councils"][code][0]
            for group in groups for code in GEOGRAPHY["declared"].get(group, ())
        },
        "unmapped_areas": sorted({
            area for group in groups for area in GEOGRAPHY["unmapped"].get(group, ())
        }),
        "source": HOME_AFFAIRS[visa],
        "instrument": INSTRUMENTS[visa],
        "checked_on": CHECKED_ON,
        "description": SECTORS[sector][1],
        "effective": bool(groups),
    }
