SOURCE_URL = "https://www.bom.gov.au/climate/australia/cities/"

MONTHS = (
    "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
    "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre",
)

# Precipitación media mensual en milímetros, de enero a diciembre.
MONTHLY_RAINFALL = {
    "Melbourne": (40, 37, 39, 38, 36, 39, 39, 43, 44, 51, 61, 51),
    "Darwin": (466, 373, 335, 108, 25, 2, 1, 6, 17, 65, 137, 276),
}


def recommend_destination(month: str) -> tuple[str, str]:
    month_index = MONTHS.index(month)
    melbourne = MONTHLY_RAINFALL["Melbourne"][month_index]
    darwin = MONTHLY_RAINFALL["Darwin"][month_index]
    if melbourne <= darwin:
        city, rainfall, other_city, other_rainfall = "Melbourne", melbourne, "Darwin", darwin
    else:
        city, rainfall, other_city, other_rainfall = "Darwin", darwin, "Melbourne", melbourne

    explanation = (
        f"En {month.lower()}, la precipitación media es de {rainfall} mm "
        f"en {city} y {other_rainfall} mm en {other_city}."
    )
    return city, explanation
