# Escenarios editables. Los importes son ilustrativos, en AUD por persona.
# Cada zona incluye alojamiento temporal, fianza, alquiler, transporte y básicos.
ZONES = {
    "Sydney CBD": {
        "Sydney CBD": (300, 1200, 330, 45, 80),
    },
    "Bondi Beach (Sídney)": {
        "Bondi Beach (Sídney)": (595, 2000, 500, 35, 80),
    },
    "Manly Beach (Sídney)": {
        "Manly Beach (Sídney)": (435, 1800, 450, 50, 80),
    },
    "Melbourne": {
        "Melbourne CBD": (250, 1000, 290, 40, 80),
        "Footscray": (200, 850, 230, 40, 80),
    },
    "Brisbane": {
        "Brisbane CBD": (230, 950, 270, 15, 80),
        "Chermside": (180, 800, 220, 15, 80),
    },
}

SOURCES = {
    "Sydney CBD": (
        "https://www.nsw.gov.au/housing-and-construction/renting-a-place-to-live/rent-check",
        "https://transportnsw.info/trip#/trip",
    ),
    "Melbourne": (
        "https://www.housing.vic.gov.au/what-does-rent-cost-victoria",
        "https://transport.vic.gov.au/plan-a-journey",
    ),
    "Brisbane": (
        "https://www.rta.qld.gov.au/forms-resources/rta-data-releases/median-rents-quick-finder",
        "https://translink.com.au/plan-your-journey/journey-planning-help",
    ),
}

SOURCES["Bondi Beach (Sídney)"] = SOURCES["Sydney CBD"]
SOURCES["Manly Beach (Sídney)"] = SOURCES["Sydney CBD"]

ROOM_REFERENCES = {
    "Bondi Beach (Sídney)": "https://flatmates.com.au/rooms/bondi-beach-2026/private-room",
    "Manly Beach (Sídney)": "https://flatmates.com.au/rooms/manly-2095/private-room",
}
