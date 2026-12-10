# Plan

El agente trabaja una fase cada vez, ejecuta las pruebas y marca las casillas al cerrarla.

## Fase 0 · Arranque local

- [x] Crear la estructura mínima con la tecnología acordada en la ficha y mostrar el nombre de la app.

**Comprobación:** Playwright abre la aplicación local y verifica que aparece su nombre.

## Fase 1 · Primer destino según el mes

- [x] Pedir el mes de llegada y recomendar uno de dos destinos según su clima habitual, con una breve explicación.

**Comprobación:** Con datos de prueba, cambiar de enero a julio cambia el destino recomendado y su explicación.

## Fase 2 · Presupuesto y movilidad por zona

- [x] Comparar el coste de instalarse y vivir por zonas en ciudades como Sídney, Melbourne y Brisbane. Incluir alojamiento, fianza cuando corresponda, transporte, gastos básicos y un colchón para imprevistos.
- [x] Mostrar el dinero restante y las semanas que cubre sin ingresos. Comparar el coste semanal de moverse con o sin coche y enlazar la red de transporte público.

**Comprobación:** Con 2.000 AUD de presupuesto, 800 AUD de coste inicial, 200 AUD de colchón y 250 AUD de gasto semanal, la app calcula cuatro semanas sin ingresos. Cambiar la opción de movilidad modifica el coste semanal y recalcula las semanas sin ingresos. Si todas las zonas superan el presupuesto, lo indica.

## Fase 3 · Temporadas y prioridades

- [ ] Comparar destinos del norte, sur y las costas este y oeste por clima mensual, contratación por sector, disponibilidad de alojamiento y prioridades de ahorro, trabajo, vida social, ciudad o naturaleza.
- [ ] Usar, cuando sea relevante, datos opcionales sobre alojamiento o contactos al llegar, acompañantes, nivel de inglés y experiencia laboral.
- [ ] Mostrar las fuentes y sus fechas de consulta e indicar los datos que faltan.

**Comprobación:** Con datos de prueba, cambiar el mes o el sector prioritario cambia el orden de dos destinos asequibles y la app explica qué factor influyó. La comparación funciona aunque se omitan los datos opcionales.

## Fase 4 · Ruta por etapas y alternativa

- [ ] Proponer destinos, fechas y costes de estancia y traslado durante la vigencia del visado.
- [ ] Recalcular las etapas pendientes cuando cambien los objetivos, las fechas o el dinero disponible. Incluir una alternativa si la persona sigue sin trabajo al llegar a su límite de gasto.

**Comprobación:** Si la persona sigue sin ingresos y el próximo traslado consumiría el colchón, la app propone una etapa más económica cuando exista y conserva la etapa ya iniciada.

## Fase 5 · Planificar una extensión

- [ ] Cruzar las fechas, zonas y tipos de trabajo previstos con los requisitos oficiales de los visados que se acuerde cubrir.

**Comprobación:** Si un cambio de zona o de empleo deja un requisito por confirmar, la app lo identifica y enlaza la fuente oficial correspondiente.
