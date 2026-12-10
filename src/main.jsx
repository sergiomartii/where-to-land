import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { useApi } from './api.js';
import './style.css';

const MONTHS = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];

const COSTS = {
  temporary_stay: 'Alojamiento temporal al llegar',
  bond: 'Fianza',
  weekly_rent: 'Alquiler semanal',
  weekly_transport: 'Transporte semanal',
  weekly_basics: 'Gastos básicos semanales',
};

function ApiStatus({ request, action, previous = Boolean(request.data) }) {
  if (request.error) {
    return (
      <div role="alert" className="notice">
        <p>No se pudo {action}. {previous && 'El último resultado está pendiente de actualizar.'}</p>
        <button type="button" onClick={request.retry}>Reintentar</button>
      </div>
    );
  }
  if (request.pending) {
    return <p role="status">{previous ? 'Actualizando el último resultado…' : 'Cargando…'}</p>;
  }
  return null;
}

function Recommendation() {
  const [month, setMonth] = useState(1);
  const request = useApi(`/api/recommendation?month=${month}`);
  const result = request.data;

  return (
    <section className="panel" aria-labelledby="arrival-heading">
      <h2 id="arrival-heading">Primer destino</h2>
      <label className="field">
        Mes de llegada
        <select value={month} onChange={event => setMonth(Number(event.target.value))}>
          {MONTHS.map((name, index) => <option key={name} value={index + 1}>{name}</option>)}
        </select>
      </label>
      <ApiStatus request={request} action="obtener la recomendación de llegada" />
      {result && (
        <>
          <h3>Destino sugerido por menor precipitación: {result.city}</h3>
          <p>{result.explanation}</p>
          <p className="muted">Medias históricas · <a href={result.source}>Bureau of Meteorology</a></p>
        </>
      )}
    </section>
  );
}

function RadioOptions({ label, options, value, onChange, name }) {
  return (
    <fieldset role="radiogroup" aria-label={label}>
      <legend>{label}</legend>
      <div className="choices">
        {options.map(option => (
          <label key={option}>
            <input type="radio" name={name} checked={value === option} onChange={() => onChange(option)} />
            {option}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function AmountInput({ label, value, onChange, help }) {
  return (
    <label className="field">
      {label}
      <input
        type="number"
        min="0"
        max="1000000000"
        step="1"
        value={value}
        onChange={event => {
          const number = event.target.valueAsNumber;
          if (!Number.isNaN(number) && (!Number.isInteger(number) || number < 0 || number > 1e9)) return;
          onChange(event.target.value);
        }}
      />
      {help && <small>{help}</small>}
    </label>
  );
}

function ZoneResult({ result }) {
  if (!result) return null;
  return (
    <div className="zone-result">
      <p>Instalación: {result.initial_cost} AUD · Gasto semanal: {result.weekly_cost} AUD</p>
      <p>Saldo tras instalarte: {result.remaining} AUD</p>
      <p>Saldo después de reservar el colchón: {result.available_after_reserve} AUD</p>
      {result.available_after_reserve < 0 && (
        <p className="notice">El presupuesto no cubre la instalación y el colchón.</p>
      )}
      <p className="weeks">
        {result.weeks === null
          ? 'Indica un gasto semanal mayor que cero para estimar la duración.'
          : `Semanas completas sin ingresos: ${result.weeks}`}
      </p>
    </div>
  );
}

function BudgetComparison({ cities }) {
  const [cityName, setCityName] = useState(cities[0].city);
  const [budget, setBudget] = useState('2000');
  const [reserve, setReserve] = useState('200');
  const [mode, setMode] = useState('Sin coche');
  const [edits, setEdits] = useState({});
  const city = cities.find(item => item.city === cityName);
  const costKey = (zone, field) => JSON.stringify([cityName, zone.name, field, field === 'weekly_transport' ? mode : null]);
  const costValue = (zone, field) => edits[costKey(zone, field)]
    ?? (field === 'weekly_transport' && mode === 'Con coche' ? 100 : zone.costs[field]);

  const zones = Object.fromEntries(city.zones.map(zone => [
    zone.name,
    Object.fromEntries(Object.keys(COSTS).map(field => [field, Number(costValue(zone, field))])),
  ]));
  const body = JSON.stringify({ budget: Number(budget), reserve: Number(reserve), zones });
  const request = useApi('/api/budget/compare', body);
  const results = request.data?.results ?? {};
  const hasPrevious = city.zones.some(zone => results[zone.name]);

  return (
    <>
      <RadioOptions label="Ciudad para comparar" options={cities.map(item => item.city)} value={cityName} onChange={setCityName} name="city" />
      <p className="source-links">
        <a href={city.rent_source}>Consultar alquileres por zona</a>
        <a href={city.transit_source}>Consultar la red de transporte público</a>
      </p>
      <div className="grid">
        <AmountInput label="Presupuesto inicial (AUD)" value={budget} onChange={setBudget} />
        <AmountInput label="Colchón para imprevistos (AUD)" value={reserve} onChange={setReserve} />
      </div>
      <RadioOptions label="Cómo planeas moverte al llegar" options={['Sin coche', 'Con coche']} value={mode} onChange={setMode} name="mode" />
      <ApiStatus request={request} action="calcular el presupuesto" previous={hasPrevious} />
      {hasPrevious && request.data.warning && <p className="notice">{request.data.warning}</p>}
      <div className="grid">
        {city.zones.map(zone => (
          <article className="zone" key={zone.name}>
            <h3>{zone.name}</h3>
            <details>
              <summary>Editar costes de {zone.name}</summary>
              {Object.entries(COSTS).map(([field, label]) => (
                <AmountInput
                  key={field}
                  label={`${label} en ${zone.name} (AUD)`}
                  value={costValue(zone, field)}
                  onChange={value => {
                    const key = costKey(zone, field);
                    setEdits(previous => ({ ...previous, [key]: value }));
                  }}
                  help={field === 'weekly_transport' && mode === 'Con coche'
                    ? 'Incluye combustible, aparcamiento y otros gastos semanales del coche.'
                    : undefined}
                />
              ))}
            </details>
            <ZoneResult result={results[zone.name]} />
          </article>
        ))}
      </div>
    </>
  );
}

function Budget() {
  const request = useApi('/api/zones');
  return (
    <section className="panel" aria-labelledby="budget-heading">
      <h2 id="budget-heading">Presupuesto y movilidad por zona</h2>
      <p className="muted">
        Importes de ejemplo por persona en AUD. Edita los costes con tus cotizaciones.
        Cuenta como alojamiento temporal solo la estancia previa al alquiler.
      </p>
      <ApiStatus request={request} action="cargar las zonas" />
      {request.data && <BudgetComparison cities={request.data} />}
    </section>
  );
}

function App() {
  return <main><h1>Ruta Australia</h1><Recommendation /><Budget /></main>;
}

createRoot(document.getElementById('root')).render(<App />);
