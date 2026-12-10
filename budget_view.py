import streamlit as st

from budget import calculate_budget


# Escenarios editables. Los importes son ilustrativos, en AUD por persona.
# Cada zona incluye alojamiento temporal, fianza, alquiler, transporte y básicos.
ZONES = {
    "Sídney": {
        "Sydney CBD": (300, 1200, 330, 45, 80),
        "Parramatta": (200, 600, 150, 20, 80),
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
    "Sídney": (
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

COST_LABELS = (
    "Alojamiento temporal al llegar",
    "Fianza",
    "Alquiler semanal",
    "Transporte semanal",
    "Gastos básicos semanales",
)


def render_budget_comparison() -> None:
    st.header("Presupuesto y movilidad por zona")
    st.caption(
        "Importes de ejemplo por persona en AUD. Edita los costes con tus cotizaciones. "
        "Usa el alojamiento temporal previo al alquiler para evitar contar dos veces la misma estancia."
    )
    city = st.radio("Ciudad para comparar", tuple(ZONES), horizontal=True)
    rent_source, transit_source = SOURCES[city]
    st.markdown(f"[Consultar alquileres por zona]({rent_source}) · [Consultar la red de transporte público]({transit_source})")
    budget = st.number_input("Presupuesto inicial (AUD)", min_value=0, value=2000, step=50)
    reserve = st.number_input("Colchón para imprevistos (AUD)", min_value=0, value=200, step=50)
    mode = st.radio("Cómo planeas moverte al llegar", ("Sin coche", "Con coche"), horizontal=True)
    results = []

    for zone, defaults in ZONES[city].items():
        st.subheader(zone)
        temporary_stay, bond, rent, transit, basics = defaults
        if mode == "Con coche":
            transit = 100
        cost_defaults = (temporary_stay, bond, rent, transit, basics)
        with st.expander(f"Editar costes de {zone}"):
            costs = [
                st.number_input(
                    f"{label} en {zone} (AUD)",
                    min_value=0,
                    value=value,
                    step=1,
                    key=f"{zone}:{label}:{mode if label == 'Transporte semanal' else ''}",
                    help=(
                        "Incluye combustible, aparcamiento y otros gastos semanales del coche."
                        if label == "Transporte semanal" and mode == "Con coche"
                        else None
                    ),
                )
                for label, value in zip(COST_LABELS, cost_defaults, strict=True)
            ]

        result = calculate_budget(budget, reserve, *costs)
        results.append(result)
        st.write(
            f"Instalación: {result.initial_cost} AUD · "
            f"Gasto semanal: {result.weekly_cost} AUD"
        )
        st.write(f"Saldo tras instalarte: {result.remaining} AUD")
        st.write(f"Saldo después de reservar el colchón: {result.available_after_reserve} AUD")
        if result.available_after_reserve < 0:
            st.warning("El presupuesto no cubre la instalación y el colchón.")
        if result.weeks is None:
            st.write("Indica un gasto semanal mayor que cero para estimar la duración.")
        else:
            st.write(f"Semanas completas sin ingresos: {result.weeks}")

    if all(result.available_after_reserve < 0 for result in results):
        st.warning("Todas las zonas comparadas superan tu presupuesto al reservar el colchón.")
    elif all(result.available_after_reserve < result.weekly_cost for result in results):
        st.warning("Ninguna zona comparada cubre una semana completa sin usar el colchón.")
