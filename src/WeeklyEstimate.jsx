import { ApiStatus } from './ApiStatus.jsx';
import { useApi } from './api.js';

const number = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2 });
const range = ([low, high]) => low === high ? `${number.format(low)} AUD` : `${number.format(low)}–${number.format(high)} AUD`;

function WeeklyCard({ estimate, hostelOnly }) {
  const {
    city, nights, total, hostel, food, transport, basics, checked_on: checkedOn,
    references, alternative, subtotal_without_hostel: subtotal,
  } = estimate;
  const displayedRange = hostelOnly ? hostel : total;
  const hostelPrice = hostel ? `${references.length === 1 ? 'Desde ' : ''}${range(hostel)}` : 'Sin tarifa verificada';

  return (
    <article className="weekly-card">
      <div className="weekly-card-head">
        <h4>{hostelOnly ? city : `Semana en ${city}`}</h4>
        <span>{nights} noches · 1 persona</span>
      </div>
      {displayedRange ? (
        <p className="weekly-total">{hostelOnly ? hostelPrice : range(total)} <small>por semana</small></p>
      ) : (
        <p className="weekly-total">Alojamiento pendiente</p>
      )}
      {!hostelOnly && (
        <>
          <dl className="weekly-breakdown">
            <div><dt>Cama en dormitorio</dt><dd>{hostelPrice}</dd></div>
            <div><dt>Comida</dt><dd>{range(food)}</dd></div>
            <div><dt>Transporte local</dt><dd>{range(transport)}</dd></div>
            <div><dt>Lavandería y básicos</dt><dd>{range(basics)}</dd></div>
          </dl>
          {!total && <p className="weekly-footnote">Subtotal sin alojamiento · {range(subtotal)}</p>}
        </>
      )}
      {references.length > 0 && (
        <details>
          <summary>Tarifas de referencia y fuente</summary>
          <ul className="dorm-sources">
            {references.map(reference => (
              <li key={reference.hostel}>
                <a href={reference.source}>{reference.hostel}</a> · desde {number.format(reference.per_night)} AUD/noche.
                {reference.note && <> {reference.note}</>}
              </li>
            ))}
          </ul>
          {city === 'Airlie Beach' && <p><a href="https://www.rba.gov.au/statistics/frequency/exchange-rates.html">Tipo de cambio del RBA</a></p>}
          <p>Referencias consultadas el <time dateTime={checkedOn}>{checkedOn}</time>.</p>
        </details>
      )}
      {alternative && <p><a href={alternative.url}>{alternative.label}</a></p>}
    </article>
  );
}

export function WeeklyEstimate({ city, hostelOnly = false, id = 'estimacion-semanal' }) {
  const request = useApi('/api/budget/weekly');
  const estimates = request.data?.filter(item => city === 'all' || item.city === city) ?? [];

  return (
    <section id={id} className="weekly-estimate" aria-labelledby={`${id}-heading`}>
      <div className="subsection-title">
        <h3 id={`${id}-heading`}>{hostelOnly ? 'Cama en dormitorio compartido' : '¿Cuánto cuesta una semana?'}</h3>
        {hostelOnly ? (
          <p>El rango compara las tarifas «desde» más baja y más alta de los hostales consultados, multiplicadas por siete noches. Son referencias sin disponibilidad comprobada para tus fechas.</p>
        ) : <p>Una cama de hostal, comidas sencillas y transporte local.</p>}
      </div>
      <ApiStatus request={request} action="cargar la estimación semanal" previous={estimates.length > 0} />
      {estimates.length > 0 && (
        <>
          <div className="grid">{estimates.map(estimate => <WeeklyCard estimate={estimate} hostelOnly={hostelOnly} key={estimate.city} />)}</div>
          {!hostelOnly && <p className="weekly-footnote">
            Escenario orientativo. El alojamiento extrapola tarifas «desde» y puede variar con tus fechas, suplementos y descuentos semanales.
            Comida, transporte y básicos son supuestos de planificación. <a href={estimates[0].assumptions_source}>Guía de gastos</a>.
          </p>}
        </>
      )}
    </section>
  );
}
