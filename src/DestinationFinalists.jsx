import { ApiStatus } from './ApiStatus.jsx';
import { useApi } from './api.js';

const money = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2 });
const aud = value => `${money.format(value)} AUD`;

export function destinationHighlights(destination, priorities) {
  const strongest = destination.ratings.find(({ stars }) => stars >= 4);
  const reason = strongest?.priority === 'extension'
    ? 'El código postal de referencia coincide para tu visado y sector.'
    : strongest
      ? `Buen encaje con ${priorities[strongest.priority].toLowerCase()} según los datos disponibles.`
      : `Para tu mes de llegada, la máxima media histórica es de ${destination.maximum_c} °C y la lluvia media es de ${destination.rainfall_mm} mm.`;
  const extension = destination.ratings.find(({ priority }) => priority === 'extension');
  let limitation = 'Confirma el precio y la disponibilidad del alojamiento para tus fechas.';
  if (destination.budget_margin < 0) {
    limitation = `Faltan ${aud(-destination.budget_margin)} para cubrir tu cotización y el colchón del grupo.`;
  } else if (extension) {
    limitation = extension.stars == null
      ? 'Elige el visado y el sector para comprobar el trabajo especificado.'
      : 'Antes de contar con la extensión, comprueba las tareas, la dirección exacta y las fechas del puesto.';
  } else if (destination.housing_peak) {
    limitation = 'Hay temporada turística alta. Comprueba con antelación el coste y la disponibilidad de alojamiento.';
  }
  return { reason, limitation };
}

function Finalist({ destination, weekly, priorities, quote }) {
  const extensionSource = destination.sources.find(source => source.label.startsWith('Trabajo especificado'));
  const { limitation } = destinationHighlights(destination, priorities);
  return (
    <article className="zone">
      <h4>{destination.name}</h4>
      <dl className="budget-breakdown">
        <div>
          <dt>Gasto semanal estimado · por persona</dt>
          <dd>{weekly?.total ? weekly.total.map(aud).join(' – ') : weekly ? 'Falta una tarifa de hostal' : 'Pendiente de consulta'}</dd>
        </div>
        {quote != null && (
          <div><dt>Tu cotización · 4 semanas para el grupo</dt><dd>{aud(quote)}</dd></div>
        )}
        <div>
          <dt>Clima histórico del mes</dt>
          <dd>{destination.maximum_c} °C de máxima media · {destination.rainfall_mm} mm de lluvia</dd>
        </div>
        {destination.ratings.map(({ priority, stars }) => (
          <div key={priority}>
            <dt>{priorities[priority]}</dt>
            <dd>{stars == null ? 'Sin datos' : `${stars} de 5 estrellas`}</dd>
          </div>
        ))}
      </dl>
      <p><strong>Qué comprobar.</strong> {limitation}</p>
      {extensionSource && <p><a href={extensionSource.url}>Reglas oficiales del visado</a></p>}
    </article>
  );
}

export function DestinationFinalists({ destinations, priorities, quotes }) {
  const request = useApi('/api/budget/weekly');
  return (
    <section className="profile-details destination-finalists" aria-labelledby="finalists-heading">
      <h4 id="finalists-heading">Compara tus dos finalistas</h4>
      <p className="muted">El cálculo semanal usa una cama en dormitorio compartido y gastos orientativos. Comprueba las tarifas para tus fechas.</p>
      <ApiStatus request={request} action="cargar los presupuestos semanales" />
      <div className="grid">
        {destinations.map(destination => (
          <Finalist key={destination.name} destination={destination} priorities={priorities}
            weekly={request.data?.find(estimate => estimate.city === destination.name)} quote={quotes[destination.name]} />
        ))}
      </div>
    </section>
  );
}
