import { useEffect, useState } from 'react';
import { ApiStatus } from './ApiStatus.jsx';
import { useApi } from './api.js';

const money = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 0 });
const dates = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const aud = value => `${money.format(value)} AUD`;
export const itineraryDay = value => dates.format(new Date(`${value}T00:00:00Z`));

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

function stageDuration(start, end) {
  const days = (Date.parse(end) - Date.parse(start)) / 86_400_000 + 1;
  const weeks = Math.floor(days / 7);
  const extraDays = days % 7;
  return [
    weeks && (weeks === 1 ? '1 semana' : `${weeks} semanas`),
    extraDays && (extraDays === 1 ? '1 día' : `${extraDays} días`),
  ].filter(Boolean).join(' y ');
}

const extensionStatus = {
  match: 'Podría servir para la extensión',
  check_address: 'Comprueba la dirección del trabajo',
  partial_period: 'Comprueba qué fechas del trabajo encajan',
  no_match: 'El código de referencia queda fuera de las reglas para este sector y estas fechas',
  unknown: 'Falta comprobar el código postal del trabajo',
};

export function StageExtension({ extension }) {
  return (
    <div className="notice">
      <strong>{extensionStatus[extension.status]}</strong>
      <p>Visado {extension.visa} · {extension.sector} · Código postal de referencia {extension.postcode}.</p>
      <p>Confirma la dirección exacta del trabajo, las tareas y las fechas reales con la oferta. Los días de estancia no se contabilizan como días trabajados.</p>
      <a href={extension.source} target="_blank" rel="noreferrer">Trabajo especificado según Home Affairs · {extension.visa}</a>
    </div>
  );
}

export function StageCosts({ stage }) {
  const stay = stage.stay_min === stage.stay_max ? aud(stage.stay_max) : `${money.format(stage.stay_min)}–${aud(stage.stay_max)}`;
  return (
    <dl className="itinerary-costs">
      <div><dt>Coste de alojamiento y gastos diarios ({stageDuration(stage.starts_on, stage.ends_on)})</dt><dd>{stay}</dd></div>
      <div><dt>Traslado</dt><dd>{aud(stage.transfer)}</dd></div>
      <div><dt>Dinero que te quedaría al terminar la etapa</dt><dd>{aud(stage.remaining)}</dd></div>
    </dl>
  );
}

function RouteStage({ stage, index, started, canStart, markStarted }) {
  const advice = index === 0 ? 'Empezar en' : stage.moved ? 'Trasladarte a' : 'Quedarte en';
  return (
    <li className="zone itinerary-stage">
      <h3>{started ? 'Etapa iniciada en' : advice} {stage.city}</h3>
      <p className="itinerary-dates">{itineraryDay(stage.starts_on)} – {itineraryDay(stage.ends_on)}</p>
      {stage.alternative && <p>Alternativa más económica para proteger el colchón.</p>}
      {stage.shorter && <p>Estancia más corta para proteger el colchón.</p>}
      <StageCosts stage={stage} />
      <p className="muted">{stage.cost_basis}</p>
      {stage.extension && <StageExtension extension={stage.extension} />}
      <details>
        <summary>Por qué esta etapa</summary>
        <ul>{stage.reasons.map(reason => <li key={reason}>{reason}</li>)}</ul>
      </details>
      {canStart && <button type="button" className="itinerary-start" onClick={markStarted}>Marcar como iniciada</button>}
    </li>
  );
}

export function ItineraryPlanner({ profile, budgetInput, onBudget, hasCar, onRoute }) {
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
  const wantsExtension = profile.priorities.includes('extension');
  useEffect(() => {
    const plan = request.data?.started_count === started.length ? request.data.stages : started;
    onRoute(plan);
  }, [onRoute, request.data, started]);
  const noBudget = profile.budget === null && startedCount === 0;

  return (
    <section id="ruta" className="panel itinerary" aria-labelledby="itinerary-heading">
      <div className="subsection-title">
        <h2 id="itinerary-heading">Tu ruta por etapas</h2>
        <p>La ruta usa el mes de llegada, el presupuesto y las prioridades de tu perfil. Los costes se calculan para todo el grupo y sin contar con ingresos futuros.</p>
        <p><a href="#destinos">Editar el perfil en Compara destinos</a></p>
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
        <NumberField label="Coste de transporte entre destinos por persona (AUD)" value={transfer} onChange={setTransfer} max={100000} />
        {startedCount > 0 && (
          <NumberField label="Saldo para las etapas pendientes (AUD)" value={available} onChange={setAvailable} />
        )}
      </div>
      <p className="muted">
        {startedCount > 0 ? 'El saldo para las etapas pendientes debe incluir el colchón que quieres reservar.'
          : 'La fecha de llegada es provisional. El plan comienza el día 1 del mes elegido.'}
        {' '}El coste del traslado es una cantidad de planificación editable. Puedes editar el colchón y tus cotizaciones en el comparador.
      </p>
      {wantsExtension && (
        <p className="muted">
          {(!profile.visa || !profile.visa_sector) && 'Elige la subclase del visado y el sector en el comparador para evaluar las etapas. '}
          Consulta <a href="https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/changes-to-whm-visa-application-rules-subclasses-417-462"
            target="_blank" rel="noreferrer">los cambios de Home Affairs para solicitudes desde el 1 de marzo de 2027</a>.
        </p>
      )}
      {noBudget && <p>Introduce tu presupuesto para obtener una ruta.</p>}
      <ApiStatus request={request} action="calcular la ruta" previous={stages.length > 0} />
      {stages.length > 0 && <p><a href="#visa-map">Ver mis paradas en el mapa</a></p>}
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
        <p className="notice">Revisa la ruta antes del {itineraryDay(request.data.stop.date)}. {request.data.stop.reason}</p>
      )}
    </section>
  );
}
