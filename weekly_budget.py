"""Dated hostel references and editable-budget planning assumptions in AUD."""

from dataclasses import dataclass

from regional_catalog import DESTINATIONS


NIGHTS = 7
CHECKED_ON = "2026-12-11"
HOSTELWORLD = "https://www.hostelworld.com/hostels/oceania/australia"
STUDY_AUSTRALIA = "https://www.studyaustralia.gov.au/en/life-in-australia/living-and-education-costs"


@dataclass(frozen=True)
class DormReference:
    hostel: str
    per_night: float
    source: str
    note: str | None = None
    checked_on: str = CHECKED_ON


def converted_dorm(hostel: str, euros: float, city_slug: str):
    return DormReference(
        hostel, round(euros / 0.6097, 2), f"{HOSTELWORLD}/{city_slug}/",
        f"Tarifa «desde» de {euros:.2f} EUR, convertida al tipo del RBA del 1 de diciembre de 2026.",
        "2026-12-13",
    )


DORMS = {
    "Sydney CBD": (
        DormReference("Mad Monkey Downtown", 40, f"{HOSTELWORLD}/sydney/?currency=AUD"),
        DormReference("Wake Up! Sydney Central", 64, f"{HOSTELWORLD}/sydney/?currency=AUD"),
    ),
    "Bondi Beach (Sídney)": (
        DormReference("Little Drifter Bondi Beach", 85, f"{HOSTELWORLD}/sydney/?currency=AUD",
                      checked_on="2026-12-13"),
    ),
    "Manly Beach (Sídney)": (
        DormReference("Manly Bunkhouse", 62.04, f"{HOSTELWORLD}/sydney/?currency=AUD",
                      checked_on="2026-12-13"),
        DormReference("Stoke Beach House", 74, f"{HOSTELWORLD}/sydney/?currency=AUD",
                      checked_on="2026-12-13"),
    ),
    "Melbourne": (
        DormReference("Flinders Backpackers", 31.88, f"{HOSTELWORLD}/melbourne/?currency=AUD"),
        DormReference("Space Hotel", 52.73, f"{HOSTELWORLD}/melbourne/?currency=AUD"),
    ),
    "Brisbane": (
        DormReference("City Backpackers HQ", 45.98, f"{HOSTELWORLD}/brisbane/?currency=AUD"),
        DormReference("YHA Brisbane City", 55, f"{HOSTELWORLD}/brisbane/?currency=AUD"),
    ),
    "Cairns": (
        DormReference("Mad Monkey Village", 36.80, f"{HOSTELWORLD}/cairns/?currency=AUD"),
        DormReference("Travellers Oasis", 39, f"{HOSTELWORLD}/cairns/?currency=AUD"),
    ),
    "Port Douglas": (
        DormReference(
            "Port Douglas Backpackers", 29, "https://portdouglasbackpackers.com.au/rooms/",
            "El operador indica un máximo de tres noches para uno de sus dormitorios. Comprueba qué habitación admite siete.",
        ),
    ),
    "Airlie Beach": (
        DormReference(
            "Bounce Airlie Beach", 65.38, f"{HOSTELWORLD}/airlie-beach/",
            "Referencia de 39,86 EUR convertida a AUD con el tipo de referencia del RBA del 1 de diciembre de 2026.",
        ),
        DormReference(
            "Nomads Airlie Beach", 80.25, f"{HOSTELWORLD}/airlie-beach/",
            "Referencia de 48,93 EUR convertida a AUD con el mismo tipo de referencia.",
        ),
    ),
    "Noosa": (
        DormReference(
            "Dolphins Beach House", 65, "https://dolphinsbeachhouse.com/our-rooms/",
            "El hostal ofrece consultar una tarifa semanal directa.",
        ),
    ),
    "Byron Bay": (
        DormReference("Wake Up! Byron Bay", 46, f"{HOSTELWORLD}/byron-bay/?currency=AUD"),
        DormReference("The Surf House", 68, f"{HOSTELWORLD}/byron-bay/?currency=AUD"),
    ),
    "Gold Coast": (
        converted_dorm("BUNK Surfers Paradise", 31.56, "gold-coast"),
        converted_dorm("Surf Inn Boutique Backpackers", 34.60, "gold-coast"),
    ),
    "Townsville": (
        converted_dorm("Civic Guest House Backpackers Hostel", 23.35, "townsville"),
        converted_dorm("Seaside Lodge", 22.12, "townsville"),
    ),
    "Coffs Harbour": (
        converted_dorm("Aussitel Backpackers", 15.56, "coffs-harbour"),
        converted_dorm("Hoey Moey Backpackers", 27.14, "coffs-harbour"),
    ),
    "Port Macquarie": (
        converted_dorm("Ozzie Pozzie Backpackers", 30.00, "port-macquarie"),
        converted_dorm("Beachside Backpackers", 30.62, "port-macquarie"),
    ),
}

ALTERNATIVES = {
    "Orange": {
        "label": "Campings y cabañas en la zona de Orange",
        "url": "https://www.visitnsw.com/articles/guide-to-caravanning-and-camping-in-orange",
    },
}

# Escenarios de planificación por persona. No son precios observados de cada localidad.
FOOD = (85, 140)
BASICS = (12, 30)
NO_CAR = (10, 55)
WITH_CAR = (75, 135)


def estimate_week(city: str, has_car: bool = False):
    references = DORMS.get(city, ())
    rates = [item.per_night for item in references]
    hostel = [round(min(rates) * NIGHTS, 2), round(max(rates) * NIGHTS, 2)] if rates else None
    transport = WITH_CAR if has_car else NO_CAR
    subtotal = [sum(costs) for costs in zip(FOOD, transport, BASICS, strict=True)]
    return {
        "city": city,
        "nights": NIGHTS,
        "currency": "AUD",
        "checked_on": max((item.checked_on for item in references), default=CHECKED_ON),
        "references": references,
        "hostel": hostel,
        "food": FOOD,
        "transport": transport,
        "basics": BASICS,
        "subtotal_without_hostel": subtotal,
        "total": [round(cost + extra, 2) for cost, extra in zip(hostel, subtotal, strict=True)] if hostel else None,
        "alternative": ALTERNATIVES.get(city),
        "assumptions_source": STUDY_AUSTRALIA,
    }


def weekly_catalog(has_car: bool = False):
    return [estimate_week(destination.name, has_car) for destination in DESTINATIONS]
