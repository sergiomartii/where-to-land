from dataclasses import dataclass


CHECKED_ON = "2026-12-10"
QLD_RENT = "https://www.rta.qld.gov.au/forms-resources/rta-data-releases/median-rents-quick-finder"
VIC_RENT = "https://www.housing.vic.gov.au/what-does-rent-cost-victoria"
NSW_RENT = "https://www.nsw.gov.au/housing-and-construction/renting-a-place-to-live/rent-check"


@dataclass(frozen=True)
class Destination:
    name: str
    state: str
    station: str
    station_code: str
    maximum_c: tuple[float, ...]
    rainfall_mm: tuple[float, ...]
    profile: str
    interests: tuple[str, ...]
    tourism_source: str
    tourism_months: tuple[int, ...] = ()
    housing_peak_months: tuple[int, ...] = ()
    housing_source: str = ""
    harvest_months: tuple[int, ...] = ()
    harvest_source: str = ""
    harvest_window: str = ""


DESTINATIONS = (
    Destination(
        "Cairns", "Queensland", "Cairns Aero", "031011",
        (31.5, 31.3, 30.7, 29.4, 27.7, 26.2, 25.9, 26.7, 28.2, 29.7, 30.9, 31.5),
        (404.8, 436.1, 424.3, 201.7, 91.6, 45.7, 33.2, 26.9, 34.8, 47.5, 87.2, 193.8),
        "Ciudad regional con aeropuerto y acceso al arrecife y a la selva tropical.",
        ("city", "nature"),
        "https://www.queensland.com/au/en/places-to-see/destinations/cairns-and-great-barrier-reef",
        tourism_months=(5, 6, 7, 8, 9, 10),
    ),
    Destination(
        "Port Douglas", "Queensland", "Port Douglas – Warner St", "031052",
        (30.3, 30.1, 29.5, 28.3, 26.7, 25.1, 24.6, 25.3, 26.7, 28.3, 29.5, 30.3),
        (395.8, 422.0, 429.4, 203.3, 72.8, 47.7, 26.4, 23.3, 32.1, 53.1, 106.1, 213.5),
        "Pueblo costero con cafés y acceso al arrecife y a Daintree.",
        ("nature",),
        "https://www.australia.com/en-gb/places/cairns-and-surrounds/guide-to-port-douglas.html",
        tourism_months=(6, 7, 8, 9),
        housing_peak_months=(6, 7, 8, 9),
        housing_source="https://visitportdouglas.com.au/port-douglas-weather/seasons/",
    ),
    Destination(
        "Airlie Beach", "Queensland", "Proserpine Airport", "033247",
        (31.6, 31.1, 30.3, 28.8, 26.6, 24.8, 24.5, 25.9, 28.5, 30.5, 31.8, 32.2),
        (307.8, 351.7, 212.0, 115.0, 64.7, 35.9, 25.9, 24.7, 17.8, 41.6, 81.9, 178.5),
        "Pueblo de costa con vida nocturna y excursiones a las Whitsundays.",
        ("social", "nature"),
        "https://www.australia.com/en-ca/places/whitsundays-and-surrounds/guide-to-airlie-beach.html",
        tourism_months=(9, 10, 11),
        housing_peak_months=(9, 10, 11),
        harvest_months=(6, 7, 8, 9, 10, 11),
        harvest_source="https://www.whitsundayrc.qld.gov.au/files/assets/public/v/1/our-council/documents/council-meeting-agendas/2024/24-january-2024-part-a-ordinary-council-meeting-agenda.pdf#page=158",
        harvest_window="temporada de caña en la región de Mackay y Whitsundays, de junio a noviembre",
    ),
    Destination(
        "Noosa", "Queensland", "Tewantin RSL Park", "040908",
        (28.7, 28.6, 27.7, 26.0, 23.7, 21.7, 21.4, 22.5, 24.4, 25.7, 26.9, 28.2),
        (149.8, 232.7, 241.3, 151.7, 162.2, 110.6, 70.6, 77.8, 58.0, 120.8, 98.1, 147.4),
        "Costa con playas, surf y senderos en el parque nacional de Noosa.",
        ("nature",),
        "https://www.australia.com/en/places/brisbane-and-surrounds/guide-to-noosa.html",
        tourism_months=(12, 1, 2),
        housing_peak_months=(12, 1, 2),
    ),
    Destination(
        "Byron Bay", "New South Wales", "Cape Byron AWS", "058216",
        (28.1, 27.7, 26.5, 24.1, 21.4, 19.4, 19.0, 20.2, 22.1, 23.7, 25.4, 26.8),
        (149.6, 193.7, 191.5, 153.4, 117.3, 141.0, 88.9, 74.7, 61.0, 103.2, 97.0, 128.2),
        "Pueblo costero con surf, festivales, restaurantes y actividades al aire libre.",
        ("social", "nature"),
        "https://www.australia.com/en-sg/places/sydney-and-surrounds/guide-to-byron-bay.html",
        tourism_months=(9, 10, 11, 12, 1, 2),
        housing_peak_months=(9, 10, 11, 12, 1, 2),
    ),
    Destination(
        "Orange", "New South Wales", "Orange Airport AWS", "063303",
        (27.4, 26.0, 23.1, 18.7, 14.1, 10.8, 9.9, 11.5, 15.0, 18.4, 21.8, 24.9),
        (66.6, 80.8, 77.0, 48.7, 53.2, 81.3, 76.6, 84.9, 74.7, 71.3, 94.0, 87.9),
        "Ciudad regional de interior con viñedos, gastronomía y acceso a Gaanha Bula.",
        ("city",),
        "https://www.australia.com/en/places/sydney-and-surrounds/guide-to-orange-and-surrounds.html",
        harvest_months=(11, 12, 1),
        harvest_source="https://www.dpi.nsw.gov.au/__data/assets/pdf_file/0007/1185154/Orchard-plant-protection-guide-2024.pdf#page=18",
        harvest_window="cosecha de cerezas de Orange, de noviembre a enero",
    ),
    Destination(
        "Sídney", "New South Wales", "Sydney Observatory Hill (serie hasta 2020)", "066062",
        (26.0, 25.8, 24.8, 22.5, 19.5, 17.0, 16.4, 17.9, 20.1, 22.2, 23.7, 25.3),
        (101.2, 119.3, 131.6, 126.5, 117.4, 133.1, 96.3, 80.2, 68.1, 76.7, 83.8, 77.1),
        "Capital de New South Wales, con barrios junto al puerto, playas y una amplia oferta cultural.",
        ("city", "social"),
        "https://www.australia.com/en/places/sydney-and-surrounds/guide-to-sydney.html",
        tourism_months=(11, 12, 1, 2),
        housing_peak_months=(11, 12, 1, 2),
    ),
    Destination(
        "Melbourne", "Victoria", "Melbourne Olympic Park", "086338",
        (26.8, 25.9, 24.3, 20.9, 17.6, 14.9, 14.5, 15.6, 18.1, 20.6, 22.1, 24.7),
        (53.3, 26.3, 36.4, 63.0, 46.5, 42.1, 41.0, 47.0, 41.0, 68.0, 67.4, 50.2),
        "Capital de Victoria, con tranvías, cafés, arte y eventos deportivos.",
        ("city", "social"),
        "https://www.australia.com/en-gb/places/melbourne-and-surrounds/guide-to-melbourne.html",
        tourism_months=(11, 12, 1, 2),
        housing_peak_months=(11, 12, 1, 2),
    ),
    Destination(
        "Brisbane", "Queensland", "Brisbane", "040913",
        (30.4, 30.2, 29.1, 27.2, 24.5, 22.1, 22.0, 23.5, 25.7, 27.1, 28.4, 29.7),
        (140.0, 171.7, 146.9, 63.3, 74.5, 56.2, 31.1, 33.3, 27.6, 89.9, 101.1, 137.9),
        "Capital de Queensland, con barrios ribereños, ferris y actividades culturales.",
        ("city", "social"),
        "https://www.australia.com/en-us/places/brisbane-and-surrounds/guide-to-brisbane.html",
        tourism_months=(11, 12, 1, 2),
        housing_peak_months=(11, 12, 1, 2),
    ),
)
