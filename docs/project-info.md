# Información del proyecto

## Qué es

Where to Land es una app que ayuda a elegir dónde instalarse las primeras semanas al llegar a Australia o al mudarse dentro del país. Compara destinos según el mes de llegada, el presupuesto y las prioridades.

## Para quién

Personas que preparan su primera llegada a Australia o quieren decidir su próximo destino dentro del país. La planificación del trabajo para un segundo o tercer visado cubre las subclases 417 y 462.

## Funciones

- Recomendar destinos según el mes de llegada, las prioridades y los datos disponibles, y explicar qué factores influyen en cada resultado.
- Comparar el coste de instalarse y mantenerse por zonas, para cualquier destino del catálogo o para todos juntos. Sydney CBD, Bondi Beach, Manly Beach, Melbourne y Brisbane tienen costes ilustrativos editables. Las tres zonas de Sídney tienen presupuestos de habitación y referencias de hostal independientes. En las demás localidades, el usuario introduce sus costes. Calcular las semanas que cubre el presupuesto sin ingresos y elegir entre desplazarse a pie o en bici, en transporte público o combinarlo con trayectos puntuales de pago.
- Ordenar quince destinos por clima mensual, señales estacionales de empleo, alojamiento y prioridades. Mostrar solo las cinco primeras recomendaciones y mantener el catálogo completo para el presupuesto y el mapa. Las incorporaciones de la costa este son Gold Coast, Townsville, Coffs Harbour y Port Macquarie. Ajustar la comparación con información de llegada y costes opcionales.
- Separar el dinero de llegada del gasto semanal según las fechas, las noches iniciales, el tipo de alojamiento y la movilidad. Desglosar el gasto semanal en alojamiento, comida y transporte. El precio introducido sustituye la referencia de alojamiento de esa zona. Las fechas permiten situar la estancia y las referencias locales no consultan disponibilidad.
- Estimar una semana por persona con siete noches en dormitorio compartido, comida, transporte, lavandería y básicos. Las tarifas se consultan y se fechan, y los gastos diarios se modelan como supuestos. Si falta un precio de hostal se muestra el subtotal sin alojamiento.
- Ordenar varias prioridades y considerar el trabajo para un segundo o tercer visado según la subclase y el sector.
- Explorar un mapa nacional de trabajo especificado para los visados 417 y 462, con filtros por sector y fecha y búsqueda por código postal.
- Orientar la búsqueda de trabajo especificado según el código postal, la fecha, el sector y la subclase 417 o 462. Mostrar qué se debe confirmar en una oferta y enlazar las reglas oficiales.

- Consultar una guía de llegada organizada en desplegables, con superannuation, datos para empezar a trabajar y trámites para titulares de Working Holiday, documentos para abrir una cuenta y ejemplos de cuotas bancarias, ejemplos de prepago y cobertura móvil, y enlaces de inscripción a RSA, RSG o RCG y White Card en Queensland, New South Wales y Victoria.

## Fuera de alcance

- Tramitar visados, realizar reservas o solicitar empleos.
- En las fases 0 y 1, usar cuentas, almacenamiento persistente o servicios externos en tiempo de ejecución.

## Tecnología

React y Vite sirven la interfaz local. FastAPI y Uvicorn sirven la API en Python 3.14. Vite comunica el navegador con la API local. Playwright cubre los recorridos de navegador.

## Datos y claves

El comparador combina el mes de llegada con las prioridades y los datos de presupuesto, alojamiento y trabajo que indique la persona. Para comparar zonas, la fase 2 usa escenarios de coste ilustrativos y editables por persona, junto con el presupuesto, el colchón y la forma prevista de moverse al llegar. Enlaza las fuentes oficiales de alquileres y transporte público para consultar los costes y conexiones de cada zona. La comparación regional usa medias históricas de estaciones del Bureau of Meteorology, calendarios documentados de cosecha, temporadas turísticas como señales indirectas para hostelería y costes opcionales aportados por el usuario. Indica qué datos quedan por comprobar, enlaza las fuentes y muestra la fecha de consulta. La API local funciona sin claves. El mapa usa datos versionados de los instrumentos oficiales de trabajo especificado y los límites aproximados del ABS. La ficha de cada código indica cuándo hay que confirmar la dirección en un área declarada. Los detalles de origen y regeneración están en [Datos del mapa](visa-map-data.md). Las claves que se incorporen se declararán por nombre en `.env.example` y sus valores irán en `.env`.


## Cómo se arranca

1. Crear el entorno Python con `python3.14 -m venv .venv` e instalar la API con `.venv/bin/python -m pip install -r requirements.txt`.
2. Instalar la interfaz con `npm ci`.
3. En una terminal, arrancar la API con `.venv/bin/python -m uvicorn app:app --host 127.0.0.1 --port 8000`.
4. En otra terminal, arrancar la interfaz con `npm run dev -- --port 8501` y abrir [Where to Land](http://127.0.0.1:8501).

La API documenta sus rutas en [OpenAPI interactivo](http://127.0.0.1:8000/docs). Si una llamada devuelve un error o tarda más de cinco segundos, la interfaz avisa, conserva las entradas y ofrece reintentar.

## Cómo se prueba

- Instalar las dependencias de prueba con `.venv/bin/python -m pip install -r requirements-dev.txt` y ejecutar `.venv/bin/python -m unittest`.
- Instalar Chromium con `npx playwright install chromium` y ejecutar `npm test`. Playwright arranca ambos servidores en puertos separados y comprueba el inicio, el mes integrado en el comparador de destinos y el cálculo de presupuesto, la navegación entre los apartados, los filtros del mapa, el orden de las prioridades y la recuperación tras un error 500 o una petición sin respuesta.
- Ejecutar `npm run build` para comprobar que la interfaz compila.
