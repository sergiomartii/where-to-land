import { useState } from 'react';
import { ApiStatus } from './ApiStatus.jsx';
import { useApi } from './api.js';
import { VisaFilters } from './VisaFilters.jsx';
import { VisaMapCanvas } from './VisaMapCanvas.jsx';
import { WeeklyEstimate } from './WeeklyEstimate.jsx';

const ABS_SOURCE = 'https://www.abs.gov.au/statistics/standards/australian-statistical-geography-standard-asgs/edition-4-july-2026-june-2031/access-and-downloads/digital-boundary-files';
const VISA_CHANGES = 'https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/changes-to-whm-visa-application-rules-subclasses-417-462';
const POSTCODE_STATUS = {
  match: 'Coincide con las reglas geográficas del filtro.',
  check_address: 'El código se solapa con un área declarada. Comprueba el municipio y la dirección exacta del trabajo.',
  no_match: 'Fuera de las áreas del filtro seleccionado.',
  unknown: 'Código sin datos de referencia en esta capa. Compruébalo en la fuente oficial.',
};

function PostcodeDetails({ code, filters, city, hasCar }) {
  const request = useApi(`/api/visa/postcode?${filters}&postcode=${code}`);
  const result = request.data?.postcode === code && !request.pending && !request.error ? request.data : null;
  return (
    <div className="zone postcode-detail" aria-live="polite">
      <h3>Código postal {code}</h3>
      <ApiStatus request={request} action="comprobar el código postal" previous={false} />
      {result && (
        <>
          <p>{POSTCODE_STATUS[result.status]}</p>
          {result.states.length > 0 && <p>{result.states.join(' · ')}</p>}
          {result.councils.length > 0 && <p>Áreas declaradas que se solapan: {result.councils.join(', ')}.</p>}
          {!result.has_boundary && <p>El ABS carece de un polígono postal para este código.</p>}
        </>
      )}
      {city && <WeeklyEstimate city={city} hasCar={hasCar} id="estimacion-semanal-mapa" />}
    </div>
  );
}

export function VisaMap({ hasCar }) {
  const [visa, setVisa] = useState('417');
  const [sector, setSector] = useState('agriculture');
  const [workDate, setWorkDate] = useState('');
  const [search, setSearch] = useState('');
  const [selection, setSelection] = useState(null);
  const [focus, setFocus] = useState({ code: null, request: 0 });
  const params = new URLSearchParams({ visa, sector });
  if (workDate) params.set('work_date', workDate);
  const filters = params.toString();
  const geometry = useApi('/visa-map-geometry.json');
  const places = useApi('/api/regional/destinations');
  const areas = useApi(`/api/visa/areas?${filters}`);
  const selected = selection?.type === 'postcode' ? selection.value : null;
  const selectedCity = places.data?.find(place => place.postcode === selected)?.name;
  const current = areas.pending || areas.error ? null : areas.data;
  const layer = current ?? { postcodes: [], councils: {} };

  return (
    <section className="panel" id="visa-map" aria-labelledby="visa-map-heading">
      <h2 id="visa-map-heading">Mapa de trabajo elegible en Australia</h2>
      <p className="muted">Busca dónde puede contar el trabajo para un segundo o tercer visado. Comprueba las tareas, la dirección y las fechas con la fuente oficial.</p>
      <VisaFilters
        visa={visa} sector={sector}
        onVisa={next => {
          setVisa(next);
          if (next === '462' && sector === 'mining') setSector('agriculture');
          if (selection?.type === 'council') setSelection(null);
        }}
        onSector={next => {
          setSector(next);
          if (selection?.type === 'council') setSelection(null);
        }}
      />
      <div className="grid">
        <label className="field">
          Fecha del trabajo
          <input type="date" value={workDate} onChange={event => setWorkDate(event.target.value)} />
        </label>
        <form className="postcode-search" onSubmit={event => {
          event.preventDefault();
          setSelection({ type: 'postcode', value: search });
          setFocus(previous => ({ code: search, request: previous.request + 1 }));
        }}>
          <label className="field">
            Código postal del trabajo
            <input value={search} onChange={event => setSearch(event.target.value.replace(/\D/g, '').slice(0, 4))}
              inputMode="numeric" pattern="[0-9]{4}" required placeholder="Ej. 4870" />
          </label>
          <button type="submit">Buscar código</button>
        </form>
      </div>
      <ApiStatus request={geometry} action="cargar la geometría del mapa" previous={false} />
      {places.error && <ApiStatus request={places} action="cargar los nombres de las localidades" />}
      <ApiStatus request={areas} action="cargar las zonas del filtro" previous={false} />
      {current && (
        <>
          <p>{current.description}</p>
          <p>{current.effective
            ? `${current.postcodes.length} códigos postales en el mapa · ${Object.keys(current.councils).length} áreas declaradas`
            : 'Para esta fecha y este visado, el sector seleccionado carece de una regla aplicable en el catálogo.'}</p>
        </>
      )}
      {geometry.data && (
        <>
          <div className="choices map-legend">
            <span className="legend-postcode">Zona válida para la extensión según el filtro</span>
            <span className="legend-outside">Zona no válida para la extensión según el filtro</span>
            <span className="legend-council">Área declarada · comprueba la dirección</span>
          </div>
          <VisaMapCanvas
            key={focus.request} geometry={geometry.data} areas={layer} ready={Boolean(current)} selected={selected} focused={focus.code}
            places={places.data ?? []}
            onSelect={code => setSelection({ type: 'postcode', value: code })}
            onCouncil={code => setSelection({ type: 'council', value: code })}
          />
        </>
      )}
      {selected && <PostcodeDetails code={selected} filters={filters} city={selectedCity} hasCar={hasCar} />}
      {selection?.type === 'council' && current?.councils[selection.value] && (
        <div className="zone postcode-detail">
          <h3>{current.councils[selection.value]}</h3>
          <p>Área declarada para el sector del filtro. Comprueba la dirección exacta, las tareas de recuperación y la fecha.</p>
        </div>
      )}
      {current && (current.unmapped_postcodes.length > 0 || current.unmapped_areas.length > 0) && (
        <details className="profile-details">
          <summary>Áreas de la fuente sin límite dibujado</summary>
          {current.unmapped_postcodes.length > 0 && <p>Códigos: {current.unmapped_postcodes.join(', ')}.</p>}
          {current.unmapped_areas.length > 0 && <p>Áreas declaradas: {current.unmapped_areas.join(', ')}.</p>}
        </details>
      )}
      <p className="source-links">
        {current && <><a href={current.source}>Home Affairs · {visa}</a><a href={current.instrument}>Instrumento legal</a></>}
        <a href={ABS_SOURCE}>Límites aproximados · ABS 2026</a>
        <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>
        <a href={VISA_CHANGES}>Plazos, excepciones y cambios de 2027</a>
      </p>
      <p className="muted">
        Límites adaptados del Australian Bureau of Statistics. © Commonwealth of Australia.
        {current && <> Fuentes de elegibilidad consultadas el <time dateTime={current.checked_on}>{current.checked_on}</time>.</>}
      </p>
    </section>
  );
}
