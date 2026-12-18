import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ArrivalGuide } from './ArrivalGuide.jsx';
import { ApiStatus } from './ApiStatus.jsx';
import { RegionalComparison, usePlanningProfile } from './RegionalComparison.jsx';
import { WeeklyEstimate } from './WeeklyEstimate.jsx';
import { VisaMap } from './VisaMap.jsx';
import { departureDate, forecastExpenses, housingCosts, roundMoney } from './budgetPreferences.js';
import { useApi } from './api.js';
import './style.css';
import './atlas.css';

const COSTS = {
  temporary_stay: 'Alojamiento temporal al llegar',
  weekly_rent: 'Alojamiento semanal',
  weekly_transport: 'Transporte semanal',
  weekly_basics: 'Comida semanal',
};

function AmountInput({ label, value, onChange, help, step = 1, min = 0, max = 1000000000, readOnly = false }) {
  return (
    <label className="field">
      {label}
      <input
        type="number"
        min={min}
        max={max}
        step={step}
        readOnly={readOnly}
        value={value}
        onChange={event => {
          const number = event.target.valueAsNumber;
          if (!Number.isNaN(number) && (number < min || number > max || (step === 1 && !Number.isInteger(number)))) return;
          onChange(event.target.value);
        }}
      />
      {help && <small>{help}</small>}
    </label>
  );
}

const aud = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2 });

function ExpenseForecast({ costs, days, temporaryNights }) {
  if (!days) return null;
  const { housing, food, transport, total } = forecastExpenses(costs, days, temporaryNights);
  return (
    <section className="expense-forecast" aria-label="Previsión de gastos">
      <details>
        <summary>Previsión para {days === 1 ? '1 día' : `${days} días`} · {aud.format(total)} AUD</summary>
        <dl className="budget-breakdown">
          <div><dt>Alojamiento</dt><dd>{aud.format(housing)} AUD</dd></div>
          <div><dt>Comida</dt><dd>{aud.format(food)} AUD</dd></div>
          <div><dt>Transporte</dt><dd>{aud.format(transport)} AUD</dd></div>
        </dl>
        <p className="muted">Estimación proporcional a los días. El colchón se muestra aparte.</p>
      </details>
    </section>
  );
}

function InstallationBudget({ budget, reserve, stay, costs, nights }) {
  const rentsRoom = stay === 'room';
  const initialNights = rentsRoom ? 7 : Number(nights || 7);
  const temporaryNights = rentsRoom ? Number(nights) : 0;
  const { housing, temporary, rent, food, transport, total: installation } =
    forecastExpenses(costs, initialNights, temporaryNights);
  const hostelNights = Math.min(7, temporaryNights);
  const rentalNights = 7 - hostelNights;
  const nightsLabel = count => `${count} ${count === 1 ? 'noche' : 'noches'}`;
  const items = rentsRoom ? [
    ...(hostelNights ? [[`Hostal antes de alquilar · ${nightsLabel(hostelNights)}`, temporary]] : []),
    ...(rentalNights ? [[`Alquiler · ${nightsLabel(rentalNights)}`, rent]] : []),
    ['Comida de la primera semana', costs.weekly_basics],
    ['Transporte de la primera semana', costs.weekly_transport],
  ] : [
    ['Alojamiento en hostal', housing],
    ['Comida durante esas noches', food],
    ['Transporte durante esas noches', transport],
  ];
  const required = roundMoney(installation + reserve);
  const balance = roundMoney(budget - required);

  return (
    <>
      <dl className="budget-totals">
        <div><dt>Cuánto tienes</dt><dd>{aud.format(budget)} AUD</dd></div>
        <div><dt>Cuánto necesitas para instalarte</dt><dd>{aud.format(installation)} AUD</dd></div>
        <div><dt>Cuánto te queda tras apartar el colchón</dt><dd>{aud.format(balance)} AUD</dd></div>
      </dl>
      <p className="muted">
        {rentsRoom
          ? 'Cubre los primeros siete días desde que llegas. Si empiezas en un hostal, pagas alquiler solo por las noches restantes de esa semana en esta estimación.'
          : `Instalarte incluye alojamiento, comida y transporte para ${nightsLabel(initialNights)} de hostal. ${nights === '' ? 'Usamos 7 noches si dejas el campo vacío.' : ''}`}
      </p>
      <p>
        <strong>Dinero para instalarte y guardar tu reserva · {aud.format(required)} AUD.</strong>
        {' '}Incluye {aud.format(reserve)} AUD de colchón. El saldo disponible se calcula restando ese total a tu presupuesto inicial.
      </p>
      {balance < 0 && (
        <p className="notice">Te faltan {aud.format(-balance)} AUD para cubrir la instalación y guardar el colchón completo.</p>
      )}
      <section aria-label="Desglose del dinero al llegar">
        <h4>Desglose del dinero al llegar</h4>
        <dl className="budget-breakdown">
          {items.map(([label, amount]) => <div key={label}><dt>{label}</dt><dd>{aud.format(amount)} AUD</dd></div>)}
          <div><dt>Colchón para imprevistos</dt><dd>{aud.format(reserve)} AUD</dd></div>
          <div className="installation-total"><dt>Total para llegar y guardar la reserva</dt><dd>{aud.format(required)} AUD</dd></div>
        </dl>
      </section>
    </>
  );
}

function ZoneResult({ result, budget, reserve, stay, costs, forecastDays, nights }) {
  if (!result) return null;
  return (
    <div className="zone-result">
      {costs && <InstallationBudget budget={budget} reserve={reserve} stay={stay} costs={costs} nights={nights} />}
      <dl className="budget-weekly-total">
        <div><dt>Gasto semanal</dt><dd>{aud.format(result.weekly_cost)} AUD</dd></div>
      </dl>
      {costs && (
        <>
          <p className="muted">Una semana de alojamiento, comida y transporte. El colchón se calcula aparte.</p>
          <dl className="budget-breakdown" aria-label="Desglose semanal">
            <div><dt>Alojamiento</dt><dd>{aud.format(costs.weekly_rent)} AUD</dd></div>
            <div><dt>Comida</dt><dd>{aud.format(costs.weekly_basics)} AUD</dd></div>
            <div><dt>Transporte</dt><dd>{aud.format(costs.weekly_transport)} AUD</dd></div>
          </dl>
          <ExpenseForecast costs={costs} days={forecastDays} temporaryNights={stay === 'room' ? Number(nights || 0) : 0} />
        </>
      )}
      <p className="weeks">
        {result.weeks === null
          ? 'Indica un gasto semanal mayor que cero para estimar la duración.'
          : `Semanas completas sin ingresos: ${result.weeks}`}
      </p>
      {result.weeks !== null && <small>{stay === 'room'
        ? 'Cuenta desde la primera semana de alquiler, tras apartar alojamiento temporal y colchón.'
        : 'Cuenta desde la primera semana de hostal, con el colchón ya apartado.'}</small>}
    </div>
  );
}

function BudgetComparison({ cities, selection, selectCity }) {
  const cityName = selection?.name || cities[0].city;
  const [budget, setBudget] = useState('2000');
  const [reserve, setReserve] = useState('200');
  const [edits, setEdits] = useState({});
  const [arrival, setArrival] = useState('');
  const [nights, setNights] = useState('');
  const [forecastDays, setForecastDays] = useState('7');
  const [stayPreference, setStayPreference] = useState('');
  const [transport, setTransport] = useState('public');
  const [quotes, setQuotes] = useState({});
  const [quoteZone, setQuoteZone] = useState('');
  const references = useApi('/api/budget/weekly');
  const allCities = cityName === 'all';
  const selectedCities = allCities ? cities : cities.filter(item => item.city === cityName);
  const city = selectedCities[0];
  const stay = stayPreference || (selection?.fromComparison && city.zones.every(zone => !zone.costs) ? 'dorm' : 'room');
  const visibleZones = selectedCities.flatMap(item => item.zones.map(zone => ({ ...zone, city: item.city })));
  const activeZone = city.zones.some(zone => zone.name === quoteZone) ? quoteZone : city.zones[0].name;
  const quoteKey = (city, zone) => JSON.stringify([city, zone, stay]);
  const activeQuote = quotes[quoteKey(cityName, activeZone)];
  const checkout = departureDate(arrival, nights);
  const hasTemporaryStay = stay === 'room' && Number(nights) > 0;
  const costFields = Object.entries(COSTS).filter(([field]) => hasTemporaryStay || field !== 'temporary_stay');
  const costKey = (zone, field) => JSON.stringify([zone.city, zone.name, stay, field, field === 'weekly_transport' ? transport : null]);
  const preparedZones = visibleZones.map(zone => {
    const reference = references.data?.find(item => item.city === zone.city);
    const quote = quotes[quoteKey(zone.city, zone.name)];
    const housing = housingCosts({ stay, nights, quote: quote ?? '', reference, defaults: zone.costs });
    const defaults = {
      ...housing,
      weekly_transport: transport === 'walk' ? 0 : transport === 'mixed' ? 55 : zone.costs?.weekly_transport ?? (stay === 'room' ? '' : 30),
      weekly_basics: zone.costs?.weekly_basics ?? (stay === 'room' ? '' : 120),
    };
    const costs = Object.fromEntries(Object.keys(COSTS).map(field => [
      field, field === 'weekly_rent' && quote !== undefined && quote !== '' ? quote
        : field === 'temporary_stay' && !hasTemporaryStay ? 0 : edits[costKey(zone, field)] ?? defaults[field],
    ]));
    return { ...zone, costs, quote };
  });
  const completedZones = preparedZones
    .map(zone => [zone.name, zone.costs])
    .filter(([, costs]) => Object.values(costs).every(value => value !== ''));
  const zones = Object.fromEntries(completedZones.map(([name, costs]) => [
    name,
    { ...Object.fromEntries(Object.entries(costs).map(([field, value]) => [field, Number(value)])), bond: 0 },
  ]));
  const body = JSON.stringify({ budget: Number(budget), reserve: Number(reserve), zones });
  const request = useApi(completedZones.length ? '/api/budget/compare' : null, body);
  const results = request.data?.results ?? {};
  const hasPrevious = completedZones.some(([name]) => results[name]);

  return (
    <>
      <label className="field">
        Ciudad para comparar
        <select value={cityName} onChange={event => selectCity({ name: event.target.value })}>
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
              {item.room_reference && <a href={item.room_reference}>Habitaciones en {item.city}</a>}
              <a href={item.transit_source}>Transporte público en {item.city}</a>
            </p>
          ))}
        </details>
      ) : (
        <p className="source-links">
          <a href={city.rent_source}>Consultar alquileres por zona</a>
          {city.room_reference && <a href={city.room_reference}>Ver anuncios de habitaciones en esta zona</a>}
          <a href={city.transit_source}>Consultar la red de transporte público</a>
        </p>
      )}
      <div className="grid">
        <AmountInput label="Presupuesto inicial (AUD)" value={budget} onChange={setBudget} />
        <AmountInput label="Colchón para imprevistos (AUD)" value={reserve} onChange={setReserve} />
      </div>
      <div className="arrival-profile" id="preferencias-presupuesto">
        <h3>Tu llegada y alojamiento</h3>
        <div className="grid">
          <label className="field">¿Cuándo llegas?
            <input type="date" value={arrival} onChange={event => setArrival(event.target.value)} />
          </label>
          <AmountInput label="Noches de alojamiento inicial" value={nights} onChange={setNights} max={90}
            help={checkout ? `Salida prevista el ${checkout}.` : stay === 'room'
              ? 'Indica cuántas noches pasarás en un hostal antes de alquilar. Si alquilas desde el primer día, deja el campo vacío o indica 0.'
              : 'Si dejas el campo vacío, calculamos siete noches de hostal.'} />
          <AmountInput label="Días que quieres presupuestar" value={forecastDays} onChange={setForecastDays} min={1} max={365}
            help="Si indicas noches iniciales y luego alquilas, la previsión combina ambas estancias." />
          <label className="field">¿Qué alojamiento buscas?
            <select value={stay} onChange={event => setStayPreference(event.target.value)}>
              <option value="room">Habitación en piso compartido</option>
              <option value="dorm">Cama en dormitorio de hostal</option>
              <option value="private">Habitación privada en hostal</option>
            </select>
          </label>
          <label className="field">¿Cómo planeas moverte?
            <select value={transport} onChange={event => setTransport(event.target.value)}>
              <option value="public">Transporte público</option>
              <option value="walk">A pie o en bici</option>
              <option value="mixed">Transporte público y trayectos puntuales de pago</option>
            </select>
          </label>
        </div>
        {!allCities && (
          <>
            {city.zones.length > 1 && <label className="field">Zona para la oferta
              <select value={activeZone} onChange={event => setQuoteZone(event.target.value)}>
                {city.zones.map(zone => <option key={zone.name}>{zone.name}</option>)}
              </select>
            </label>}
            <AmountInput label="Precio semanal de tu alojamiento (AUD)" value={activeQuote ?? ''} step={0.01}
              onChange={price => setQuotes(previous => ({ ...previous, [quoteKey(cityName, activeZone)]: price }))}
              help="Introduce el precio que te han dado o déjalo vacío para usar la referencia de la zona." />
          </>
        )}
        <p className="muted">Las tarifas de referencia son orientativas. Usa una oferta con tus fechas para ajustar el precio.</p>
        {stay === 'private' && <p>Introduce una tarifa para la habitación privada. Las referencias de dormitorio compartido sirven para la opción de cama de hostal.</p>}
      </div>
      <h3>Presupuesto para instalarte</h3>
      <ApiStatus request={request} action="calcular el presupuesto" previous={hasPrevious} />
      <div className="grid">
        {preparedZones.map(zone => (
          <article className="zone" key={zone.name}>
            <h3>{zone.name}</h3>
            {allCities && zone.name !== zone.city && <p className="muted">{zone.city}</p>}
            <p className="muted">Alojamiento semanal · {
              zone.quote != null && zone.quote !== '' ? 'Precio de tu oferta' : 'Estimación editable'
            }</p>
            <details open={!Object.hasOwn(zones, zone.name) && !allCities ? true : undefined}>
              <summary>Editar costes de {zone.name}</summary>
              {costFields.map(([field, label]) => (
                <AmountInput
                  key={field}
                  label={`${label} en ${zone.name} (AUD)`}
                  value={zone.costs[field]}
                  step={0.01}
                  readOnly={field === 'weekly_rent' && Boolean(zone.quote)}
                  onChange={value => {
                    const key = costKey(zone, field);
                    setEdits(previous => ({ ...previous, [key]: value }));
                  }}
                  help={field === 'weekly_rent' && zone.quote
                    ? 'Para cambiar este precio, edita el importe de tu alojamiento.'
                    : undefined}
                />
              ))}
            </details>
            {Object.hasOwn(zones, zone.name)
              ? <ZoneResult result={results[zone.name]} budget={Number(budget)} reserve={Number(reserve)} stay={stay}
                  costs={request.pending || request.error ? null : zones[zone.name]}
                  forecastDays={Number(forecastDays)} nights={nights} />
              : <p className="muted">Introduce todos los costes para calcular el presupuesto. Usa 0 si un gasto no aplica.</p>}
          </article>
        ))}
      </div>
      <details className="profile-details">
        <summary>Referencias de hostales y precios semanales</summary>
        <WeeklyEstimate city={cityName} hostelOnly />
      </details>
    </>
  );
}

function Budget({ selection, selectCity }) {
  const request = useApi('/api/zones');
  return (
    <section className="panel" id="presupuesto" aria-labelledby="budget-heading">
      <h2 id="budget-heading">Presupuesto y movilidad por zona</h2>
      <p className="muted">
        Importes de ejemplo por persona en AUD. Edita los costes con tus cotizaciones.
        Cuenta como alojamiento temporal solo la estancia previa al alquiler.
      </p>
      <ApiStatus request={request} action="cargar las zonas" />
      {request.data && <BudgetComparison cities={request.data} selection={selection} selectCity={selectCity} />}
    </section>
  );
}

const VIEWS = {
  destinos: 'comparison',
  llegada: 'guide',
  presupuesto: 'budget',
  ofertas: 'budget',
  'visa-map': 'map',
};

function currentAnchor() {
  const name = window.location.hash.slice(1);
  return Object.hasOwn(VIEWS, name) ? name : 'inicio';
}

function useSectionNavigation() {
  const [navigation, setNavigation] = useState(() => {
    const anchor = currentAnchor();
    return { anchor, opened: new Set(VIEWS[anchor] ? [VIEWS[anchor]] : []) };
  });

  useEffect(() => {
    function navigate() {
      const anchor = currentAnchor();
      setNavigation(previous => {
        if (previous.anchor === anchor) return previous;
        const view = VIEWS[anchor];
        const opened = view ? new Set([...previous.opened, view]) : previous.opened;
        return { anchor, opened };
      });
    }
    window.addEventListener('hashchange', navigate);
    navigate();
    return () => window.removeEventListener('hashchange', navigate);
  }, []);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [navigation]);

  return { ...navigation, view: VIEWS[navigation.anchor] };
}

function App() {
  const { anchor, view, opened } = useSectionNavigation();
  const arrival = usePlanningProfile();
  const [budgetSelection, selectBudgetCity] = useState(null);
  return (
    <>
      <header className="site-header">
        <div className="site-header-inner">
          <a className="site-brand" href="#inicio"><img src="/wtl.svg" className="brand-mark" alt="" width="34" height="34" />Where to Land</a>
          <nav aria-label="Secciones de Where to Land">
            <a href="#destinos" aria-current={anchor === 'destinos' ? 'page' : undefined}>Destinos</a>
            <a href="#presupuesto" aria-current={anchor === 'presupuesto' ? 'page' : undefined}>Presupuesto</a>
            <a href="#llegada" aria-current={anchor === 'llegada' ? 'page' : undefined}>Guía de llegada</a>
            <a href="#visa-map" aria-current={anchor === 'visa-map' ? 'page' : undefined}>Mapa de visados</a>
          </nav>
        </div>
      </header>
      <main id="inicio">
        {!view && (
          <>
            <div className="hero">
              <div className="hero-copy">
                <p className="hero-kicker">Viaja y trabaja en Australia <span aria-hidden="true">✷</span></p>
                <h1>Where <span>to Land</span></h1>
                <p className="hero-intro">Elige dónde aterrizar o adónde mudarte en Australia. Compara destinos y calcula cuánto necesitas para las primeras semanas.</p>
              </div>
              <div className="hero-photo">
                <img src="/australia-coast.webp" alt="" fetchPriority="high" />
                <svg className="hero-compass" viewBox="0 0 64 64" aria-hidden="true">
                  <circle cx="32" cy="32" r="30" fill="none" stroke="currentColor" />
                  <path d="M32 6 36 28 58 32 36 36 32 58 28 36 6 32 28 28Z" fill="currentColor" />
                  <circle cx="32" cy="32" r="2.5" fill="#15302b" />
                </svg>
              </div>
            </div>
            <div className="atlas-index" role="group" aria-label="Herramientas de planificación">
              <a href="#destinos"><strong>Compara destinos</strong><span>Elige tu próximo destino</span><span className="index-arrow" aria-hidden="true">↗</span></a>
              <a href="#presupuesto"><strong>Haz números</strong><span>Hostales, alquiler y movilidad</span><span className="index-arrow" aria-hidden="true">↗</span></a>
              <a href="#llegada"><strong>Guía de llegada</strong><span>Trámites, móvil y cursos</span><span className="index-arrow" aria-hidden="true">↗</span></a>
              <a href="#visa-map"><strong>Explora el mapa</strong><span>Zonas de trabajo · 417 y 462</span><span className="index-arrow" aria-hidden="true">↗</span></a>
            </div>
          </>
        )}
        {opened.has('comparison') && (
          <div hidden={view !== 'comparison'}><RegionalComparison arrival={arrival} onBudget={name => selectBudgetCity({ name, fromComparison: true })} /></div>
        )}
        {opened.has('budget') && (
          <div hidden={view !== 'budget'}><Budget selection={budgetSelection} selectCity={selectBudgetCity} /></div>
        )}
        {opened.has('guide') && (
          <div hidden={view !== 'guide'}><ArrivalGuide /></div>
        )}
        {opened.has('map') && (
          <div hidden={view !== 'map'}><VisaMap /></div>
        )}
      </main>
    </>
  );
}

createRoot(document.getElementById('root')).render(<App />);
