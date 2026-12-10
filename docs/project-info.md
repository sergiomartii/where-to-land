# Información del proyecto

## Qué es

Ruta Australia es una app que ayuda a elegir el primer destino al llegar a Australia y a planificar una ruta por etapas durante la vigencia del visado. Ajusta la ruta al mes, el presupuesto y los objetivos de la persona.

## Para quién

Personas que preparan su primera llegada a Australia o quieren decidir su próximo destino dentro del país. La cobertura de subclases de visado se definirá antes de la fase de extensión.

## Funciones

- Recomendar un destino de llegada según el mes y explicar el motivo climático.
- Comparar el coste de instalarse y mantenerse por zonas, especialmente en Sídney, Melbourne y Brisbane. Calcular las semanas que cubre el presupuesto sin ingresos y considerar el acceso a coche y transporte público.
- Comparar seis destinos de Queensland y New South Wales según su clima mensual, señales estacionales de empleo, alojamiento y prioridades de trabajo, ahorro, vida social, ciudad o naturaleza. Ajustar la comparación con información de llegada y costes opcionales.
- Proponer etapas con fechas y costes y recalcular las pendientes si cambian los objetivos, las fechas o el dinero disponible.
- Ordenar varias prioridades y considerar el trabajo para un segundo o tercer visado según la subclase y el sector.
- Explorar un mapa nacional de trabajo especificado para los visados 417 y 462, con filtros por sector y fecha y búsqueda por código postal.
- Contrastar los planes de extensión con los requisitos oficiales de los visados cubiertos.

## Fuera de alcance

- Tramitar visados, realizar reservas o solicitar empleos.
- En las fases 0 y 1, usar cuentas, almacenamiento persistente o servicios externos en tiempo de ejecución.

## Tecnología

React y Vite sirven la interfaz local. FastAPI y Uvicorn sirven la API en Python 3.14. Vite comunica el navegador con la API local. Playwright cubre los recorridos de navegador.

## Datos y claves

Las primeras fases usan el mes seleccionado y un catálogo local de Melbourne y Darwin. La primera recomendación elige el destino con menor precipitación media mensual según el [Bureau of Meteorology](https://www.bom.gov.au/climate/australia/cities/). Para comparar zonas, la fase 2 usa escenarios de coste ilustrativos y editables por persona, junto con el presupuesto, el colchón y la forma prevista de moverse al llegar. Enlaza las fuentes oficiales de alquileres y transporte público para consultar los costes y conexiones de cada zona. La comparación regional usa medias históricas de estaciones del Bureau of Meteorology, calendarios documentados de cosecha, temporadas turísticas como señales indirectas para hostelería y costes opcionales aportados por el usuario. Indica qué datos quedan por comprobar, enlaza las fuentes y muestra la fecha de consulta. La API local funciona sin claves. El mapa usa datos versionados de los instrumentos oficiales de trabajo especificado y los límites aproximados del ABS. La ficha de cada código indica cuándo hay que confirmar la dirección en un área declarada. Los detalles de origen y regeneración están en [Datos del mapa](visa-map-data.md). Las claves que se incorporen se declararán por nombre en `.env.example` y sus valores irán en `.env`.

## Cómo se arranca

1. Crear el entorno Python con `python3.14 -m venv .venv` e instalar la API con `.venv/bin/python -m pip install -r requirements.txt`.
2. Instalar la interfaz con `npm ci`.
3. En una terminal, arrancar la API con `.venv/bin/python -m uvicorn app:app --host 127.0.0.1 --port 8000`.
4. En otra terminal, arrancar la interfaz con `npm run dev -- --port 8501` y abrir [Ruta Australia](http://127.0.0.1:8501).

La API documenta sus rutas en [OpenAPI interactivo](http://127.0.0.1:8000/docs). Si una llamada devuelve un error o tarda más de cinco segundos, la interfaz avisa, conserva las entradas y ofrece reintentar.

## Cómo se prueba

- Instalar las dependencias de prueba con `.venv/bin/python -m pip install -r requirements-dev.txt` y ejecutar `.venv/bin/python -m unittest`.
- Instalar Chromium con `npx playwright install chromium` y ejecutar `npm test`. Playwright arranca ambos servidores en puertos separados y comprueba el inicio, la recomendación por mes, los comparadores de presupuesto y destinos regionales, los filtros del mapa, el orden de las prioridades y la recuperación tras un error 500 o una petición sin respuesta.
- Ejecutar `npm run build` para comprobar que la interfaz compila.
