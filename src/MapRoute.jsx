import { itineraryDay, StageCosts, StageExtension } from './ItineraryPlanner.jsx';

const STOP_STATUS = {
  match: 'Podría servir para la extensión',
  confirm: 'Requiere confirmación',
  no_match: 'Fuera de las reglas para el trabajo elegido',
  unevaluated: 'Sin evaluar',
};

function markerStatus(status) {
  if (!status) return 'unevaluated';
  return status === 'match' || status === 'no_match' ? status : 'confirm';
}

export function MapRouteLegend() {
  return (
    <ul className="map-route-legend" aria-label="Leyenda de las paradas">
      {Object.entries(STOP_STATUS).map(([status, label]) => (
        <li key={status} data-extension-status={status}><span aria-hidden="true" />{label}</li>
      ))}
    </ul>
  );
}

export function mapRoutePoints(route, places, postcodes) {
  const codes = new Map(places.map(place => [place.name, place.postcode]));
  return route.flatMap((stage, index) => {
    const code = codes.get(stage.city);
    const bounds = postcodes[code]?.[1];
    if (!bounds) return [];
    const [west, north, east, south] = bounds;
    return [{
      code, city: stage.city, number: index + 1, status: markerStatus(stage.extension?.status),
      x: (west + east) / 2, y: (north + south) / 2,
    }];
  });
}

export function MapRoute({ points, view, pixels, selected, onSelect }) {
  const [left, top, width, height] = view;
  const unit = Math.max(width / pixels.width, height / pixels.height);
  const stops = new Map();
  for (const point of points) {
    if (!stops.has(point.code)) stops.set(point.code, []);
    stops.get(point.code).push(point);
  }
  return (
    <g className="map-route" role="group" aria-label="Paradas de tu ruta">
      {stops.size > 1 && <polyline className="map-route-line" points={points.map(({ x, y }) => `${x},${y}`).join(' ')} />}
      {[...stops].map(([code, visits]) => {
        const { city, x, y, number } = visits[0];
        if (x < left || x > left + width || y < top || y > top + height) return null;
        const firstStatus = visits[0].status;
        const status = visits.every(visit => visit.status === firstStatus) ? firstStatus : 'confirm';
        return (
          <g key={code} className="map-route-stop" data-route-stop={city} role="button" tabIndex={0}
            aria-label={`Parada en ${city}`} aria-description={STOP_STATUS[status]}
            data-extension-status={status} aria-pressed={selected === city}
            transform={`translate(${x} ${y}) scale(${unit})`}
            onKeyDown={event => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                onSelect(city);
              }
            }}>
            <circle r={10} />
            <text textAnchor="middle" dominantBaseline="central">{number}{visits.length > 1 ? '+' : ''}</text>
          </g>
        );
      })}
    </g>
  );
}

export function MapRouteDetails({ city, route }) {
  return (
    <section className="zone postcode-detail" aria-label={`Parada en ${city}`}>
      <h3>{city} · Parada de tu ruta</h3>
      {route.map((stage, index) => stage.city === city && (
        <div key={stage.starts_on} className="map-route-visit">
          <h4>Etapa {index + 1} · {itineraryDay(stage.starts_on)} – {itineraryDay(stage.ends_on)}</h4>
          <StageCosts stage={stage} />
          <p className="muted">{stage.cost_basis}</p>
          {stage.extension ? <StageExtension extension={stage.extension} /> : (
            <p>Extensión sin evaluar. Elige «Trabajar para la extensión», la subclase y el sector en <a href="#destinos">tu perfil de llegada</a>.</p>
          )}
        </div>
      ))}
    </section>
  );
}
