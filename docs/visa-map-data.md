# Datos del mapa de trabajo especificado

Las reglas geográficas son una instantánea consultada el 10 de diciembre de 2026. Las condiciones del puesto, los plazos, las excepciones y las reglas de solicitud se consultan en Home Affairs. [Subclase 417](https://immi.homeaffairs.gov.au/supporting/Pages/Work/specified-work.aspx) · [Subclase 462](https://immi.homeaffairs.gov.au/supporting/Pages/Work/specified-subclass-462-work.aspx) · [Cambios de 2027](https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/changes-to-whm-visa-application-rules-subclasses-417-462)

`data/visa-areas.json` recoge los rangos postales, territorios completos y áreas declaradas del anexo 1 de ambos instrumentos. La tabla de Home Affairs permite verificar el extremo 2836 del intervalo de New South Wales que aparece truncado en las compilaciones. [Instrumento 417](https://www.legislation.gov.au/F2022L00271/latest/text) · [Instrumento 462](https://www.legislation.gov.au/F2022L00272/latest/text)

`public/visa-map-geometry.json` y `data/visa-geography.json` se derivan de las áreas postales, de gobierno local y de localidades del **Australian Statistical Geography Standard, edición 4 de 2026**, © Commonwealth of Australia, administrado por el ABS. Se simplificó y proyectó la geometría para visualizarla en pantalla. El solapamiento entre un código postal y un área declarada señala que hay que comprobar la dirección exacta. La app enumera los códigos y áreas declaradas sin una geometría asociada. [Límites digitales del ABS](https://www.abs.gov.au/statistics/standards/australian-statistical-geography-standard-asgs/edition-4-july-2026-june-2031/access-and-downloads/digital-boundary-files) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

Para regenerar los archivos, descarga los shapefiles ZIP POA, LGA y SAL de esa edición. Instala `pyshp==3.1.14` y `shapely==2.2.0` en un entorno de conversión y ejecuta:

```bash
python scripts/build_visa_geometry.py poa.zip lga.zip sal.zip
```

La conversión informa de los nombres declarados sin un límite asociado para revisión. El visor funciona con los archivos generados y la API local.
