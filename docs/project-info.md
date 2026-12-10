# Información del proyecto

## Qué es

Ruta Australia es una app que ayuda a elegir el primer destino al llegar a Australia y a planificar una ruta por etapas durante la vigencia del visado. Ajusta la ruta al mes, el presupuesto y los objetivos de la persona.

## Para quién

Personas que preparan su primera llegada a Australia o quieren decidir su próximo destino dentro del país. La cobertura de subclases de visado se definirá antes de la fase de extensión.

## Funciones

- Recomendar un destino de llegada según el mes y explicar el motivo climático.
- Comparar el coste de instalarse y mantenerse por zonas, especialmente en Sídney, Melbourne y Brisbane. Calcular las semanas que cubre el presupuesto sin ingresos y considerar el acceso a coche y transporte público.
- Comparar clima local, temporadas de contratación y disponibilidad de alojamiento según las prioridades de trabajo, ahorro, vida social, ciudad o naturaleza.
- Proponer etapas con fechas y costes y recalcular las pendientes si cambian los objetivos, las fechas o el dinero disponible.
- Contrastar los planes de extensión con los requisitos oficiales de los visados cubiertos.

## Fuera de alcance

- Tramitar visados, realizar reservas o solicitar empleos.
- En las fases 0 y 1, usar cuentas, almacenamiento persistente o servicios externos en tiempo de ejecución.

## Tecnología

Python 3.14 y Streamlit en local. Playwright cubre los recorridos de navegador.

## Datos y claves

Las primeras fases usan el mes seleccionado y un catálogo local de Melbourne y Darwin. La primera recomendación elige el destino con menor precipitación media mensual según el [Bureau of Meteorology](https://www.bom.gov.au/climate/australia/cities/). Para comparar zonas, la fase 2 usa escenarios de coste ilustrativos y editables por persona, junto con el presupuesto, el colchón y la forma prevista de moverse al llegar. Enlaza las fuentes oficiales de alquileres y transporte público para consultar los costes y conexiones de cada zona. Las fases 0 a 2 no requieren claves. Las claves que se incorporen se declararán por nombre en `.env.example` y sus valores irán en `.env`.

## Cómo se arranca

1. Crear el entorno con `python3.14 -m venv .venv`.
2. Instalar Streamlit con `.venv/bin/python -m pip install -r requirements.txt`.
3. Ejecutar `.venv/bin/python -m streamlit run app.py --server.address=127.0.0.1` y abrir la dirección local indicada en la terminal.

## Cómo se prueba

- Ejecutar `npm ci`, `npx playwright install chromium` y `npm test`. La prueba de arranque verifica el título «Ruta Australia». La prueba de recomendación cambia de enero a julio. La prueba de presupuesto comprueba cuatro semanas de margen junto con el recálculo al cambiar el medio de transporte y la alerta de presupuesto insuficiente.
- Ejecutar `.venv/bin/python -m unittest` para comprobar la lógica de recomendación y presupuesto.
