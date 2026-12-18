# Plan

El agente trabaja una fase cada vez, ejecuta las pruebas y marca las casillas al cerrarla.

## Fase 0 · Arranque local

- [x] Crear la estructura mínima con la tecnología acordada en la ficha y mostrar el nombre de la app.

**Comprobación:** Playwright abre la aplicación local y verifica que aparece su nombre.

## Fase 1 · Primer destino según el mes

- [x] Pedir el mes de llegada y recomendar uno de dos destinos según su clima habitual, con una breve explicación.

**Comprobación:** Con datos de prueba, cambiar de enero a julio cambia el destino recomendado y su explicación.

## Fase 2 · Presupuesto y movilidad por zona

- [x] Comparar el coste de instalarse y vivir por zonas en Sídney, Melbourne, Brisbane y el resto de destinos del catálogo, individualmente o en conjunto. Incluir alojamiento, fianza cuando corresponda, transporte, gastos básicos y un colchón para imprevistos.
- [x] Mostrar el dinero restante y las semanas que cubre sin ingresos. Comparar el coste semanal de moverse con o sin coche y enlazar la red de transporte público.

**Comprobación:** Con 2.000 AUD de presupuesto, 800 AUD de coste inicial, 200 AUD de colchón y 250 AUD de gasto semanal, la app calcula cuatro semanas sin ingresos. Cambiar la opción de movilidad modifica el coste semanal y recalcula las semanas sin ingresos. Si todas las zonas superan el presupuesto, lo indica.

## Migración a React y FastAPI · Antes de la fase 3

- [x] Conservar la recomendación climática, el catálogo de zonas y el cálculo de presupuesto de las fases anteriores.
- [x] Servir la interfaz con React y la API local con FastAPI. Mostrar un aviso y permitir reintentar si la API falla o tarda más de cinco segundos.

**Comprobación:** Pasan las pruebas unitarias, de API y de navegador. Playwright simula una respuesta 500 y otra sin respuesta, y verifica que la pantalla conserva los datos y se recupera al reintentar.

## Fase 3 · Temporadas y prioridades

- [x] Comparar destinos de Queensland y New South Wales por clima mensual, contratación por sector, disponibilidad de alojamiento y prioridades de ahorro, trabajo, vida social, ciudad o naturaleza. Incluir Sídney, Melbourne y Brisbane.
- [x] Evaluar ciudades regionales y pueblos pequeños. En Queensland, empezar por Cairns, Port Douglas, Airlie Beach y Noosa. En New South Wales, empezar por Byron Bay y Orange. Comprobar los datos disponibles antes de recomendar cada localidad.
- [x] Usar, cuando sea relevante, datos opcionales sobre alojamiento o contactos al llegar, acompañantes, nivel de inglés y experiencia laboral.
- [x] Mostrar las fuentes y sus fechas de consulta e indicar los datos que faltan.

**Comprobación:** Con datos de prueba, cambiar el mes o el sector prioritario cambia el orden de dos destinos asequibles y la app explica qué factor influyó. El catálogo reúne los destinos regionales de Queensland y New South Wales y las tres capitales elegidas. La comparación funciona aunque se omitan los datos opcionales.

## Mapa nacional y prioridades ordenadas

- [x] Permitir varias prioridades en orden y usar la subclase y el sector elegidos para «Trabajar para la extensión».
- [x] Mostrar un mapa nacional con filtros para los visados 417 y 462, el sector y la fecha del trabajo, con búsqueda por código postal y enlaces oficiales.

**Comprobación:** Playwright verifica que el mapa cambia al seleccionar otro visado, sector o fecha y que reordenar prioridades modifica las sugerencias. Las pruebas de Python comprueban sectores, códigos postales y fechas de las áreas declaradas.

La interfaz actual se centra en la próxima llegada o mudanza. La ruta a largo plazo se retiró de la interfaz. El comparador y el mapa mantienen las comprobaciones de trabajo especificado.

## Fase 4 · Ruta por etapas y alternativa (histórico)

- [x] Proponer destinos, fechas y costes de estancia y traslado durante la vigencia del visado.
- [x] Recalcular las etapas pendientes cuando cambien los objetivos, las fechas o el dinero disponible. Incluir una alternativa si la persona sigue sin trabajo al llegar a su límite de gasto.

**Comprobación:** Si la persona sigue sin ingresos y el próximo traslado consumiría el colchón, la app propone una etapa más económica cuando exista y conserva la etapa ya iniciada. Las pruebas de API y navegador verifican el cambio de Cairns a Orange al actualizar el sector y el saldo. La API también verifica que la ruta termina en la fecha de vencimiento indicada o al alcanzar el límite de gasto.

## Fase 5 · Planificar una extensión por etapas (histórico)

- [x] Cruzar las fechas, el código postal de referencia y el sector de cada etapa con las reglas de las subclases 417 y 462.

**Comprobación:** Si un cambio de zona o de empleo deja un requisito por confirmar, la app lo identifica y enlaza la fuente oficial correspondiente. Las pruebas verifican el cambio de subclase en un mismo destino, una etapa que cruza una fecha de entrada en vigor y la conservación de una etapa iniciada.
