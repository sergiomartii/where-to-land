import { useState } from 'react';
import { ApiStatus } from './ApiStatus.jsx';
import { useApi } from './api.js';

const money = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 0 });
const dates = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const aud = value => `${money.format(value)} AUD`;
const day = value => dates.format(new Date(`${value}T00:00:00Z`));

function NumberField({ label, value, onChange, min = 0, max = 1e9 }) {
  return (
    <label className="field">{label}
      <input type="number" min={min} max={max} step="1" value={value}
        onChange={event => {
          const { value: next, valueAsNumber: number } = event.target;
          if (!next || (Number.isInteger(number) && number >= min && number <= max)) onChange(next);
        }} />
    </label>
  );
}

function RouteStage({ stage, index, started, canStart, markStarted }) {
  const advice = index === 0 ? 'Empezar en' : stage.moved ? 'Trasladarte a' : 'Quedarte en';
  const stay = stage.stay_min === stage.stay_max ? aud(stage.stay_max) : `${money.format(stage.stay_min)}–${aud(stage.stay_max)}`;
  return (
    <li className="zone itinerary-stage">
      <h3>{started ? 'Etapa iniciada en' : advice} {stage.city}</h3>
      <p className="itinerary-dates">{day(stage.starts_on)} – {day(stage.ends_on)}</p>
      {stage.alternative && <p>Alternativa más económica para proteger el colchón.</p>}
      {stage.shorter && <p>Estancia más corta para proteger el colchón.</p>}
      <dl className="itinerary-costs">
        <div><dt>Estancia y gastos</dt><dd>{stay}</dd></div>
        <div><dt>Traslado</dt><dd>{aud(stage.transfer)}</dd></div>
        <div><dt>Saldo estimado</dt><dd>{aud(stage.remaining)}</dd></div>
      </dl>
      <p className="muted">{stage.cost_basis}</p>
      <details>
        <summary>Por qué esta etapa</summary>
        <ul>{stage.reasons.map(reason => <li key={reason}>{reason}</li>)}</ul>
      </details>
      {canStart && <button type="button" className="itinerary-start" onClick={markStarted}>Marcar como iniciada</button>}
    </li>
  );
}

export function ItineraryPlanner({ profile, budgetInput, onBudget, hasCar }) {
  const [year, setYear] = useState(null);
  const [weeks, setWeeks] = useState('12');
  const [visaEnd, setVisaEnd] = useState('');
  const [transfer, setTransfer] = useState('150');
  const [available, setAvailable] = useState('');
  const [started, setStarted] = useState([]);
  const today = new Date();
  const defaultYear = today.getFullYear() + Number(profile.month < today.getMonth() + 1);
  const startedCount = started.length;
  const plannedYear = Number(year) >= 2020 && Number(year) <= 2100 ? Number(year) : defaultYear;
  const body = JSON.stringify({
    profile,
    year: plannedYear,
    weeks: Number(weeks || 12),
    visa_ends_on: visaEnd || null,
    has_car: hasCar,
    transfer_per_person: Number(transfer),
    available_budget: available === '' ? null : Number(available),
    started,
  });
  const request = useApi(profile.budget !== null || startedCount > 0 ? '/api/itinerary' : null, body);
  const proposed = request.data?.stages.slice(request.data.started_count) ?? [];
  const isFresh = request.data?.started_count === startedCount && !request.pending && !request.error;
  const stages = [...started, ...(request.data?.started_count === startedCount ? proposed : [])];
  const noBudget = profile.budget === null && startedCount === 0;

  return (
    <section id="ruta" className="itinerary" aria-labelledby="itinerary-heading">
      <div className="subsection-title">
        <h3 id="itinerary-heading">Tu ruta por etapas</h3>
        <p>Usa el mes de llegada y las prioridades de arriba. Los costes se calculan para todo el grupo y sin contar con ingresos futuros.</p>
      </div>
      <div className="grid">
        <NumberField label="Presupuesto para la ruta (AUD)" value={budgetInput} onChange={onBudget} />
        {startedCount === 0 && (
          <label className="field">Año de llegada
            <input type="number" min="2020" max="2100" step="1" value={year ?? defaultYear}
              onChange={event => setYear(event.target.value)} />
          </label>
        )}
        <NumberField label="Semanas que quieres planificar" value={weeks} onChange={setWeeks} min={1} max={52} />
        <label className="field">Fecha de fin del visado (opcional)
          <input type="date" value={visaEnd} onChange={event => setVisaEnd(event.target.value)} />
        </label>
        <NumberField label="Estimación por traslado, por persona (AUD)" value={transfer} onChange={setTransfer} max={100000} />
        {startedCount > 0 && (
          <NumberField label="Saldo para las etapas pendientes (AUD)" value={available} onChange={setAvailable} />
        )}
      </div>
      <p className="muted">
        {startedCount > 0 ? 'El saldo para las etapas pendientes debe incluir el colchón que quieres reservar.'
          : 'La fecha de llegada es provisional. El plan comienza el día 1 del mes elegido.'}
        {' '}El coste del traslado es una cantidad de planificación editable. Introduce el colchón y tus cotizaciones en «Presupuesto y otros datos opcionales».
      </p>
      {noBudget && <p>Introduce tu presupuesto para obtener una ruta.</p>}
      <ApiStatus request={request} action="calcular la ruta" previous={stages.length > 0} />
      {stages.length > 0 && (
        <ol className="itinerary-stages">
          {stages.map((stage, index) => (
            <RouteStage
              key={stage.starts_on} stage={stage} index={index} started={index < startedCount}
              canStart={isFresh && index === startedCount}
              markStarted={() => {
                setStarted(previous => [...previous, stage]);
                setAvailable(String(stage.remaining));
              }}
            />
          ))}
        </ol>
      )}
      {isFresh && request.data.stop && (
        <p className="notice">Revisa la ruta antes del {day(request.data.stop.date)}. {request.data.stop.reason}</p>
      )}
    </section>
  );
}
