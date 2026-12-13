import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ApiStatus } from './ApiStatus.jsx';
import { RoomOffers } from './RoomOffers.jsx';
import { RegionalComparison } from './RegionalComparison.jsx';
import { WeeklyEstimate } from './WeeklyEstimate.jsx';
import { VisaMap } from './VisaMap.jsx';
import { useApi } from './api.js';
import './style.css';

const COSTS = {
  temporary_stay: 'Alojamiento temporal al llegar',
  bond: 'Fianza',
  weekly_rent: 'Alquiler semanal',
  weekly_transport: 'Transporte semanal',
  weekly_basics: 'Gastos básicos semanales',
};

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

function BudgetComparison({ cities, mode, setMode }) {
  const [cityName, setCityName] = useState(cities[0].city);
  const [budget, setBudget] = useState('2000');
  const [reserve, setReserve] = useState('200');
  const [edits, setEdits] = useState({});
  const allCities = cityName === 'all';
  const selectedCities = allCities ? cities : cities.filter(item => item.city === cityName);
  const city = selectedCities[0];
  const visibleZones = selectedCities.flatMap(item => item.zones.map(zone => ({ ...zone, city: item.city })));
  const costKey = (zone, field) => JSON.stringify([zone.city, zone.name, field, field === 'weekly_transport' ? mode : null]);
  const costValue = (zone, field) => edits[costKey(zone, field)]
    ?? (field === 'weekly_transport' && mode === 'Con coche' && zone.costs ? 100 : zone.costs?.[field] ?? '');

  const completedZones = visibleZones
    .map(zone => [zone.name, Object.fromEntries(Object.keys(COSTS).map(field => [field, costValue(zone, field)]))])
    .filter(([name, costs]) => Object.values(costs).every(value => value !== ''));
  const zones = Object.fromEntries(completedZones.map(([name, costs]) => [
    name,
    Object.fromEntries(Object.entries(costs).map(([field, value]) => [field, Number(value)])),
  ]));
  const body = JSON.stringify({ budget: Number(budget), reserve: Number(reserve), zones });
  const request = useApi(completedZones.length ? '/api/budget/compare' : null, body);
  const results = request.data?.results ?? {};
  const hasPrevious = completedZones.some(([name]) => results[name]);

  return (
    <>
      <label className="field">
        Ciudad para comparar
        <select value={cityName} onChange={event => setCityName(event.target.value)}>
          <option value="all">Todas las ciudades y pueblos</option>
          {cities.map(item => <option key={item.city}>{item.city}</option>)}
        </select>
      </label>
      {allCities ? (
        <details className="profile-details">
          <summary>Fuentes de alquiler y transporte por destino</summary>
          {cities.map(item => (
            <p className="source-links" key={item.city}>
              <a href={item.rent_source}>Alquileres en {item.city}</a>
              <a href={item.transit_source}>Transporte público en {item.city}</a>
            </p>
          ))}
        </details>
      ) : (
        <p className="source-links">
          <a href={city.rent_source}>Consultar alquileres por zona</a>
          <a href={city.transit_source}>Consultar la red de transporte público</a>
        </p>
      )}
      <div className="grid">
        <AmountInput label="Presupuesto inicial (AUD)" value={budget} onChange={setBudget} />
        <AmountInput label="Colchón para imprevistos (AUD)" value={reserve} onChange={setReserve} />
      </div>
      <RadioOptions label="Cómo planeas moverte al llegar" options={['Sin coche', 'Con coche']} value={mode} onChange={setMode} name="mode" />
      <WeeklyEstimate city={cityName} hasCar={mode === 'Con coche'} />
      <h3>Presupuesto para instalarte</h3>
      <ApiStatus request={request} action="calcular el presupuesto" previous={hasPrevious} />
      {hasPrevious && completedZones.length === visibleZones.length && request.data.warning && (
        <p className="notice">{request.data.warning}</p>
      )}
      <div className="grid">
        {visibleZones.map(zone => (
          <article className="zone" key={zone.name}>
            <h3>{zone.name}</h3>
            {allCities && zone.name !== zone.city && <p className="muted">{zone.city}</p>}
            <details open={zone.costs === null && !allCities ? true : undefined}>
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
            {Object.hasOwn(zones, zone.name)
              ? <ZoneResult result={results[zone.name]} />
              : <p className="muted">Introduce todos los costes para calcular el presupuesto. Usa 0 si un gasto no aplica.</p>}
          </article>
        ))}
      </div>
      <RoomOffers cities={cities} selectedCity={cityName} />
    </>
  );
}

function Budget({ mode, setMode }) {
  const request = useApi('/api/zones');
  return (
    <section className="panel" id="presupuesto" aria-labelledby="budget-heading">
      <h2 id="budget-heading">Presupuesto y movilidad por zona</h2>
      <p className="muted">
        Importes de ejemplo por persona en AUD. Edita los costes con tus cotizaciones.
        Cuenta como alojamiento temporal solo la estancia previa al alquiler.
      </p>
      {request.data && <p><a href="#ofertas">Ir a ofertas de habitaciones</a></p>}
      <ApiStatus request={request} action="cargar las zonas" />
      {request.data && <BudgetComparison cities={request.data} mode={mode} setMode={setMode} />}
    </section>
  );
}

function App() {
  const [mode, setMode] = useState('Sin coche');
  return (
    <>
      <header className="site-header">
        <div className="site-header-inner">
          <a className="site-brand" href="#inicio"><span aria-hidden="true" className="brand-mark" />Ruta Australia</a>
          <nav aria-label="Secciones de Ruta Australia">
            <a href="#destinos">Destinos</a>
            <a href="#presupuesto">Presupuesto</a>
            <a href="#ruta">Ruta</a>
            <a href="#visa-map">Mapa de visados</a>
          </nav>
        </div>
      </header>
      <main id="inicio">
        <div className="hero">
          <h1>Ruta Australia</h1>
          <p>Compara dónde aterrizar, cuánto cuesta instalarte y dónde puede contar tu trabajo para el siguiente visado.</p>
          <div className="hero-actions">
            <a className="hero-link" href="#destinos">Explorar destinos <span aria-hidden="true">→</span></a>
            <a className="hero-secondary" href="#presupuesto">Calcular presupuesto</a>
          </div>
        </div>
        <RegionalComparison hasCar={mode === 'Con coche'} />
        <Budget mode={mode} setMode={setMode} />
        <VisaMap hasCar={mode === 'Con coche'} />
      </main>
    </>
  );
}

createRoot(document.getElementById('root')).render(<App />);
