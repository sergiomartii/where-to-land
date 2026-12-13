# Información del proyecto

## Qué es

Ruta Australia es una app que ayuda a elegir el primer destino al llegar a Australia y a planificar una ruta por etapas durante la vigencia del visado. Ajusta la ruta al mes, el presupuesto y los objetivos de la persona.

## Para quién

Personas que preparan su primera llegada a Australia o quieren decidir su próximo destino dentro del país. La planificación del trabajo para un segundo o tercer visado cubre las subclases 417 y 462.

## Funciones

- Recomendar destinos según el mes de llegada, las prioridades y los datos disponibles, y explicar qué factores influyen en cada resultado.
- Comparar el coste de instalarse y mantenerse por zonas, para cualquier destino del catálogo o para todos juntos. Sídney, Melbourne y Brisbane tienen zonas con costes ilustrativos editables. En las demás localidades, el usuario introduce sus costes. Calcular las semanas que cubre el presupuesto sin ingresos y considerar el acceso a coche y transporte público.
- Comparar nueve destinos, incluidos Sídney, Melbourne, Brisbane y seis localidades regionales de Queensland y New South Wales según su clima mensual, señales estacionales de empleo, alojamiento y prioridades de trabajo, ahorro, vida social, ciudad o naturaleza. Ajustar la comparación con información de llegada y costes opcionales.
- Proponer etapas de hasta cuatro semanas con fechas, costes y motivos a partir del mismo perfil del comparador. Recalcular las etapas pendientes al cambiar las prioridades, las fechas o el saldo disponible y conservar las etapas marcadas como iniciadas.
- Estimar una semana por persona con siete noches en dormitorio compartido, comida, transporte, lavandería y básicos. Las tarifas se consultan y se fechan, y los gastos diarios se modelan como supuestos. Si falta un precio de hostal se muestra el subtotal sin alojamiento.
- Guardar y comparar ofertas de habitaciones de Flatmates o Facebook por destino, barrio, precio semanal en AUD, fecha y gastos incluidos. Se guardan en el almacenamiento local del navegador.
- Ordenar varias prioridades y considerar el trabajo para un segundo o tercer visado según la subclase y el sector.
- Explorar un mapa nacional de trabajo especificado para los visados 417 y 462, con filtros por sector y fecha y búsqueda por código postal.
- Evaluar cada etapa con su intervalo de fechas, el código postal de referencia del destino y el sector seleccionado para la subclase 417 o 462. Mostrar qué debe confirmarse en una oferta y enlazar las reglas oficiales, incluidos los cambios de solicitud de 2027. La ruta no contabiliza las estancias como trabajo realizado.

## Fuera de alcance

- Tramitar visados, realizar reservas o solicitar empleos.
- En las fases 0 y 1, usar cuentas, almacenamiento persistente o servicios externos en tiempo de ejecución.

## Tecnología

React y Vite sirven la interfaz local. FastAPI y Uvicorn sirven la API en Python 3.14. Vite comunica el navegador con la API local. Playwright cubre los recorridos de navegador.

## Datos y claves

El comparador combina el mes de llegada con las prioridades y los datos de presupuesto, alojamiento y trabajo que indique la persona. Para comparar zonas, la fase 2 usa escenarios de coste ilustrativos y editables por persona, junto con el presupuesto, el colchón y la forma prevista de moverse al llegar. Enlaza las fuentes oficiales de alquileres y transporte público para consultar los costes y conexiones de cada zona. La comparación regional usa medias históricas de estaciones del Bureau of Meteorology, calendarios documentados de cosecha, temporadas turísticas como señales indirectas para hostelería y costes opcionales aportados por el usuario. Indica qué datos quedan por comprobar, enlaza las fuentes y muestra la fecha de consulta. La API local funciona sin claves. El mapa usa datos versionados de los instrumentos oficiales de trabajo especificado y los límites aproximados del ABS. La ficha de cada código indica cuándo hay que confirmar la dirección en un área declarada. Los detalles de origen y regeneración están en [Datos del mapa](visa-map-data.md). Las claves que se incorporen se declararán por nombre en `.env.example` y sus valores irán en `.env`.

La ruta toma el primer día del mes de llegada como fecha provisional. La planificación se puede limitar por la fecha de vencimiento del visado. Estima la estancia con los precios de hostal del catálogo y los gastos semanales modelados, o utiliza los importes introducidos en el comparador. El coste por traslado se puede editar. El cálculo parte de cero ingresos futuros y usa el extremo alto de cada estimación para proteger el colchón.

## Cómo se arranca

1. Crear el entorno Python con `python3.14 -m venv .venv` e instalar la API con `.venv/bin/python -m pip install -r requirements.txt`.
2. Instalar la interfaz con `npm ci`.
3. En una terminal, arrancar la API con `.venv/bin/python -m uvicorn app:app --host 127.0.0.1 --port 8000`.
4. En otra terminal, arrancar la interfaz con `npm run dev -- --port 8501` y abrir [Ruta Australia](http://127.0.0.1:8501).

La API documenta sus rutas en [OpenAPI interactivo](http://127.0.0.1:8000/docs). Si una llamada devuelve un error o tarda más de cinco segundos, la interfaz avisa, conserva las entradas y ofrece reintentar.

## Cómo se prueba

- Instalar las dependencias de prueba con `.venv/bin/python -m pip install -r requirements-dev.txt` y ejecutar `.venv/bin/python -m unittest`.
- Instalar Chromium con `npx playwright install chromium` y ejecutar `npm test`. Playwright arranca ambos servidores en puertos separados y comprueba el inicio, el mes integrado en el comparador de destinos y el cálculo de presupuesto, la ruta por etapas y su recálculo al actualizar el saldo y el sector, los filtros del mapa, el orden de las prioridades y la recuperación tras un error 500 o una petición sin respuesta.
- Ejecutar `npm run build` para comprobar que la interfaz compila.
