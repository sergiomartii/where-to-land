import { useId, useState } from 'react';
import { ApiStatus } from './ApiStatus.jsx';
import { useApi } from './api.js';
import { VisaFilters } from './VisaFilters.jsx';
import { DestinationFinalists, destinationHighlights } from './DestinationFinalists.jsx';
import photos from './destinationPhotos.json';

const MONTHS = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];

const PRIORITIES = {
  work: 'Trabajo',
  savings: 'Ahorro',
  social: 'Vida social',
  city: 'Vida urbana',
  nature: 'Naturaleza',
  extension: 'Trabajar para la extensión',
};

const ENGLISH = { basic: 'Básico', intermediate: 'Intermedio', advanced: 'Avanzado' };
const INITIAL = {
  visa: '',
  visa_sector: '',
  budget: '',
  reserve: '',
  party_size: '1',
  confirmed_stay: '',
  local_contact: '',
  english: '',
  experience: '',
};

function SelectField({ label, value, options, onChange, empty }) {
  return (
    <label className="field">{label}
      <select value={value} onChange={event => onChange(event.target.value)}>
        {empty && <option value="">{empty}</option>}
        {Object.entries(options).map(([key, name]) => <option key={key} value={key}>{name}</option>)}
      </select>
    </label>
  );
}

function PriorityOrder({ priorities, setPriorities }) {
  const available = Object.fromEntries(Object.entries(PRIORITIES).filter(([id]) => !priorities.includes(id)));

  function move(index, offset) {
    setPriorities(previous => {
      const next = [...previous];
      [next[index], next[index + offset]] = [next[index + offset], next[index]];
      return next;
    });
  }

  return (
    <fieldset>
      <legend>Prioridades en orden</legend>
      <ol className="priority-order">
        {priorities.map((id, index) => (
          <li key={id}>
            <span>{PRIORITIES[id]}</span>
            <div className="choices">
              <button type="button" disabled={index === 0} onClick={() => move(index, -1)} aria-label={`Subir ${PRIORITIES[id]}`}>Subir</button>
              <button type="button" disabled={index === priorities.length - 1} onClick={() => move(index, 1)} aria-label={`Bajar ${PRIORITIES[id]}`}>Bajar</button>
              <button type="button" disabled={priorities.length === 1} onClick={() => setPriorities(previous => previous.filter(key => key !== id))} aria-label={`Quitar ${PRIORITIES[id]}`}>Quitar</button>
            </div>
          </li>
        ))}
      </ol>
      {Object.keys(available).length > 0 && (
        <SelectField label="Añadir prioridad" options={available} value="" empty="Elige otra prioridad"
          onChange={id => { if (id) setPriorities(previous => [...previous, id]); }} />
      )}
    </fieldset>
  );
}

function NumberField({ label, value, onChange, min = 0, max = 1e9 }) {
  return (
    <label className="field">{label}
      <input type="number" min={min} max={max} step="1" value={value} onChange={event => {
        const { value: next, valueAsNumber: number } = event.target;
        if (next === '' || (Number.isInteger(number) && number >= min && number <= max)) onChange(next);
      }} />
    </label>
  );
}

function RatingRow({ label, stars }) {
  return (
    <div className="rating-row">
      <dt>{label}</dt>
      <dd>
        {stars == null ? <span className="muted">Sin datos</span> : (
          <span className="rating-stars" role="img" aria-label={`${stars} de 5 estrellas`}>
            <span className="rating-filled" aria-hidden="true">{'★'.repeat(stars)}</span>
            <span aria-hidden="true">{'☆'.repeat(5 - stars)}</span>
          </span>
        )}
      </dd>
    </div>
  );
}

function DestinationCard({ destination, rank, onBudget, finalist, onFinalist, finalistsFull }) {
  const [hovered, setHovered] = useState(false);
  const [pinned, setPinned] = useState(false);
  const contentId = useId();
  const expanded = hovered || pinned;
  const photo = photos[destination.name];
  const { reason, limitation } = destinationHighlights(destination, PRIORITIES);
  const extensionSource = destination.sources.find(source => source.label.startsWith('Trabajo especificado'));
  return (
    <article className="zone destination-card"
      onPointerEnter={event => { if (event.pointerType === 'mouse') setHovered(true); }}
      onPointerLeave={() => setHovered(false)}
      onKeyDown={event => {
        if (event.key === 'Escape' && expanded) {
          setHovered(false);
          setPinned(false);
          event.currentTarget.querySelector('button').focus();
        }
      }}>
      <div className="destination-cover">
        {photo && <img src={photo.src} loading="lazy" alt="" />}
        <h3 aria-label={`${rank}. ${destination.name}`}>
          <button type="button" aria-label={`Detalles de ${destination.name}`} aria-expanded={expanded}
            aria-controls={contentId} onClick={() => {
              if (pinned) setHovered(false);
              setPinned(!pinned);
            }}>
            <span>{rank}. {destination.name}</span>
            <span className="destination-arrow" aria-hidden="true" />
          </button>
        </h3>
      </div>
      <div className="destination-summary">
        <p><strong>Por qué encaja.</strong> {reason}</p>
        <p><strong>Qué comprobar.</strong> {limitation}</p>
        {extensionSource && <p><a href={extensionSource.url}>Reglas oficiales del visado</a></p>}
        <a href="#presupuesto" aria-label={`Calcular mi presupuesto aquí · ${destination.name}`}
          onClick={() => onBudget(destination.name)}>Calcular mi presupuesto aquí</a>
        <label>
          <input type="checkbox" checked={finalist} disabled={finalistsFull && !finalist}
            aria-label={`Comparar ${destination.name}`} onChange={() => onFinalist(destination.name)} />
          Añadir a la comparación
        </label>
      </div>
      <div className="destination-details" id={contentId} hidden={!expanded}>
        <p className="muted">{destination.state} · {destination.profile}</p>
        {destination.weekly_room_example != null && (
          <p>Estimación editable de alquiler de habitación · {destination.weekly_room_example} AUD por semana</p>
        )}
        {destination.budget_margin < 0 && <p className="notice">Supera el presupuesto indicado.</p>}
        <section className="destination-ratings" aria-label="Puntuaciones del destino">
          <dl>
            <RatingRow label="Clima en esta época del año" stars={destination.climate_rating} />
            {(destination.ratings ?? []).map(({ priority, stars }) => (
              <RatingRow key={priority} label={PRIORITIES[priority]} stars={stars} />
            ))}
          </dl>
          <p className="muted">Referencia histórica · {destination.maximum_c} °C de máxima media · {destination.rainfall_mm} mm de lluvia</p>
        </section>
        <details>
          <summary>Fuentes y datos pendientes de {destination.name}</summary>
          <p>Factores de la recomendación</p>
          <ul>{destination.influence.slice(1).map(reason => <li key={reason}>{reason}</li>)}</ul>
          <p>Por comprobar</p>
          <ul>{destination.missing.map(item => <li key={item}>{item}</li>)}</ul>
          <p>Fuentes consultadas</p>
          <ul>{destination.sources.map(source => (
            <li key={source.url}>
              <a href={source.url}>{source.label}</a> · <time dateTime={source.checked_on}>{source.checked_on}</time>
            </li>
          ))}</ul>
        </details>
        {photo && (
          <small>Foto de <a href={photo.source}>{photo.author}</a> · {
            photo.licenseUrl ? <a href={photo.licenseUrl}>{photo.license}</a> : photo.license
          } · Wikimedia Commons</small>
        )}
      </div>
    </article>
  );
}

export function usePlanningProfile() {
  const [month, setMonth] = useState(1);
  const [profile, setProfile] = useState(INITIAL);
  const [priorities, setPriorities] = useState(['nature']);
  const [quotes, setQuotes] = useState({});
  const change = field => value => setProfile(previous => ({ ...previous, [field]: value }));
  const planningProfile = {
    month,
    priorities,
    visa: priorities.includes('extension') ? profile.visa || null : null,
    visa_sector: priorities.includes('extension') ? profile.visa_sector || null : null,
    budget: profile.budget === '' ? null : Number(profile.budget),
    reserve: Number(profile.reserve),
    party_size: Number(profile.party_size || 1),
    confirmed_stay: profile.confirmed_stay || null,
    local_contact: profile.local_contact || null,
    english: profile.english || null,
    experience: profile.experience === '' ? null : profile.experience === 'yes',
    quotes: Object.fromEntries(Object.entries(quotes).filter(([, value]) => value !== '').map(([name, value]) => [name, Number(value)])),
  };
  return { month, setMonth, profile, setProfile, priorities, setPriorities, quotes, setQuotes, change, planningProfile };
}

function RegionalForm({ catalog, arrival, onBudget }) {
  const { month, setMonth, profile, setProfile, priorities, setPriorities, quotes, setQuotes, change, planningProfile } = arrival;
  const places = Object.fromEntries(catalog.map(place => [place.name, place.name]));
  const request = useApi('/api/regional/compare', JSON.stringify(planningProfile));
  const [selected, setSelected] = useState([]);
  const top = request.data?.destinations.slice(0, 5) ?? [];
  const finalists = top.filter(destination => selected.includes(destination.name));

  function toggleFinalist(name) {
    const active = finalists.map(destination => destination.name);
    setSelected(active.includes(name) ? active.filter(item => item !== name) : [...active, name]);
  }

  return (
    <>
      <div className="arrival-profile">
        <div className="grid">
          <label className="field">
            Mes de llegada
            <select value={month} onChange={event => setMonth(Number(event.target.value))}>
              {MONTHS.map((name, index) => <option key={name} value={index + 1}>{name}</option>)}
            </select>
          </label>
        </div>
        <PriorityOrder priorities={priorities} setPriorities={setPriorities} />
        {priorities.includes('extension') && (
          <>
            <VisaFilters
              optional visa={profile.visa} sector={profile.visa_sector}
              onVisa={visa => setProfile(previous => ({ ...previous, visa, visa_sector: '' }))}
              onSector={change('visa_sector')}
            />
            <p><a href="#visa-map">Ver zonas de trabajo especificado en el mapa</a></p>
          </>
        )}
        <details className="profile-details">
          <summary>Presupuesto y otros datos opcionales</summary>
          <div className="grid">
            <NumberField label="Presupuesto total del grupo (AUD)" value={profile.budget} onChange={change('budget')} />
            <NumberField label="Colchón total del grupo (AUD)" value={profile.reserve} onChange={change('reserve')} />
            <NumberField label="Personas que viajan" min={1} max={20} value={profile.party_size} onChange={change('party_size')} />
            <SelectField label="Alojamiento confirmado al llegar" options={places} value={profile.confirmed_stay} onChange={change('confirmed_stay')} empty="Sin indicar" />
            <SelectField label="Destino con un contacto local" options={places} value={profile.local_contact} onChange={change('local_contact')} empty="Sin indicar" />
            <SelectField label="Nivel de inglés" options={ENGLISH} value={profile.english} onChange={change('english')} empty="Sin indicar" />
            <SelectField label="Experiencia en el sector" options={{ yes: 'Sí', no: 'No' }} value={profile.experience} onChange={change('experience')} empty="Sin indicar" />
          </div>
          <p>Si tienes cotizaciones, introduce el coste de instalación y cuatro semanas para todo el grupo, incluidos alojamiento, transporte y gastos básicos.</p>
          <div className="grid">
            {catalog.map(place => (
              <NumberField key={place.name} label={`Coste de cuatro semanas en ${place.name} (AUD)`}
                value={quotes[place.name] ?? ''}
                onChange={value => setQuotes(previous => ({ ...previous, [place.name]: value }))} />
            ))}
          </div>
        </details>
      </div>
      <p className="muted">Las cinco mejores opciones de {catalog.length}. Las estrellas indican el encaje según los datos disponibles. El clima usa medias históricas del mes elegido.</p>
      <ApiStatus request={request} action="comparar los destinos regionales" />
      {request.data && (
        <>
          {request.data.guidance.length > 0 && <ul>{request.data.guidance.map(item => <li key={item}>{item}</li>)}</ul>}
          <h3 className="destination-top-heading">Tu top de ciudades</h3>
          <p className="muted">Selecciona dos destinos para compararlos lado a lado.</p>
          {finalists.length === 2 && (
            <DestinationFinalists destinations={finalists} priorities={PRIORITIES} quotes={planningProfile.quotes} />
          )}
          <div className="grid destination-results" role="group" aria-label="Destinos ordenados">
            {top.map((destination, index) => (
              <DestinationCard key={destination.name} destination={destination} rank={index + 1} onBudget={onBudget}
                finalist={selected.includes(destination.name)} onFinalist={toggleFinalist} finalistsFull={finalists.length === 2} />
            ))}
          </div>
        </>
      )}

    </>
  );
}

export function RegionalComparison({ arrival, onBudget }) {
  const request = useApi('/api/regional/destinations');
  return (
    <section className="panel" id="destinos" aria-labelledby="regional-heading">
      <h2 id="regional-heading">Compara destinos y ciudades</h2>
      <p className="muted">Para tu primera llegada o tu próxima mudanza. Compara localidades de Queensland, New South Wales y Melbourne (Victoria).</p>
      <ApiStatus request={request} action="cargar los destinos" />
      {request.data && <RegionalForm catalog={request.data} arrival={arrival} onBudget={onBudget} />}
    </section>
  );
}
