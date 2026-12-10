import streamlit as st

from budget_view import render_budget_comparison
from recommendation import MONTHS, SOURCE_URL, recommend_destination


st.set_page_config(page_title="Ruta Australia")
st.title("Ruta Australia")
month = st.selectbox("Mes de llegada", MONTHS)
city, explanation = recommend_destination(month)
st.subheader(f"Destino sugerido por menor precipitación: {city}")
st.write(explanation)
st.caption(f"Medias históricas · [Bureau of Meteorology]({SOURCE_URL})")

render_budget_comparison()
