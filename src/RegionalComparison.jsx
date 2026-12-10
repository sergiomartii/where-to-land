import { useState } from 'react';
import { ApiStatus } from './ApiStatus.jsx';
import { useApi } from './api.js';
import { VisaFilters } from './VisaFilters.jsx';

const PRIORITIES = {
  work: 'Trabajo',
  savings: 'Ahorro',
  social: 'Vida social',
  city: 'Vida urbana',
  nature: 'Naturaleza',
  extension: 'Trabajar para la extensión',
};

const SECTORS = { hospitality: 'Hostelería y turismo', harvest: 'Cosecha' };
const ENGLISH = { basic: 'Básico', intermediate: 'Intermedio', advanced: 'Avanzado' };
const INITIAL = {
  visa: '',
  visa_sector: '',
  sector: '',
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

function DestinationCard({ destination, rank }) {
  return (
    <article className="zone">
      <h3>{rank}. {destination.name}</h3>
      <p className="muted">{destination.state} · {destination.profile}</p>
      {destination.budget_margin < 0 && <p className="notice">Supera el presupuesto indicado.</p>}
      <ul>{destination.influence.map(reason => <li key={reason}>{reason}</li>)}</ul>
      <details>
        <summary>Fuentes y datos pendientes de {destination.name}</summary>
        <p>Por comprobar</p>
        <ul>{destination.missing.map(item => <li key={item}>{item}</li>)}</ul>
        <p>Fuentes consultadas</p>
        <ul>{destination.sources.map(source => (
          <li key={source.url}>
            <a href={source.url}>{source.label}</a> · <time dateTime={source.checked_on}>{source.checked_on}</time>
          </li>
        ))}</ul>
      </details>
    </article>
  );
}

function RegionalForm({ month, months, catalog }) {
  const [profile, setProfile] = useState(INITIAL);
  const [priorities, setPriorities] = useState(['nature']);
  const [quotes, setQuotes] = useState({});
  const change = field => value => setProfile(previous => ({ ...previous, [field]: value }));
  const places = Object.fromEntries(catalog.map(place => [place.name, place.name]));
  const body = JSON.stringify({
    month,
    priorities,
    visa: priorities.includes('extension') ? profile.visa || null : null,
    visa_sector: priorities.includes('extension') ? profile.visa_sector || null : null,
    sector: profile.sector || null,
    budget: profile.budget === '' ? null : Number(profile.budget),
    reserve: Number(profile.reserve),
    party_size: Number(profile.party_size || 1),
    confirmed_stay: profile.confirmed_stay || null,
    local_contact: profile.local_contact || null,
    english: profile.english || null,
    experience: profile.experience === '' ? null : profile.experience === 'yes',
    quotes: Object.fromEntries(Object.entries(quotes).filter(([, value]) => value !== '').map(([name, value]) => [name, Number(value)])),
  });
  const request = useApi('/api/regional/compare', body);

  return (
    <>
      <p>Comparación para <strong>{months[month - 1].toLowerCase()}</strong>. Puedes cambiar el mes en «Primer destino».</p>
      <PriorityOrder priorities={priorities} setPriorities={setPriorities} />
      <SelectField label="Sector de trabajo" options={SECTORS} value={profile.sector} onChange={change('sector')} empty="Sin preferencia" />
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
      <p className="muted">Orden orientativo según clima histórico, prioridad, señales estacionales y alojamiento. Los costes que indiques permiten comprobar si el destino encaja en el presupuesto.</p>
      <ApiStatus request={request} action="comparar los destinos regionales" />
      {request.data && (
        <>
          {request.data.guidance.length > 0 && <ul>{request.data.guidance.map(item => <li key={item}>{item}</li>)}</ul>}
          <div className="grid">
            {request.data.destinations.map((destination, index) => (
              <DestinationCard key={destination.name} destination={destination} rank={index + 1} />
            ))}
          </div>
        </>
      )}
    </>
  );
}

export function RegionalComparison({ month, months }) {
  const request = useApi('/api/regional/destinations');
  return (
    <section className="panel" aria-labelledby="regional-heading">
      <h2 id="regional-heading">Compara Queensland y New South Wales</h2>
      <ApiStatus request={request} action="cargar los destinos regionales" />
      {request.data && <RegionalForm month={month} months={months} catalog={request.data} />}
    </section>
  );
}
