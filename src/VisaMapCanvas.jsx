import { useMemo, useRef, useState } from 'react';

const AUSTRALIA = [-65, -12, 995, 800];

function around([x, y, width, height], factor) {
  const scale = Math.max(0.8, Math.min(2100, width * factor)) / width;
  return [x + width * (1 - scale) / 2, y + height * (1 - scale) / 2, width * scale, height * scale];
}

export function VisaMapCanvas({ geometry, areas, selected, focused, onSelect, onCouncil }) {
  const [view, setView] = useState(null);
  const drag = useRef(null);
  const bounds = geometry.postcodes[focused]?.[1];
  const initial = bounds ? around([
    bounds[0], bounds[1],
    Math.max(1, bounds[2] - bounds[0]), Math.max(1, bounds[3] - bounds[1]),
  ], 2.2) : AUSTRALIA;
  const box = view ?? initial;
  const layers = useMemo(() => {
    const matched = new Set(areas.postcodes);
    return (
      <>
        {Object.entries(geometry.postcodes).map(([code, [path]]) => (
          <path
            key={code} d={path} data-postcode={code}
            className={`map-postcode${matched.has(code) ? ' map-match' : ''}${code === selected ? ' map-selected' : ''}`}
          ><title>{code}</title></path>
        ))}
        {Object.entries(areas.councils).map(([code, name]) => (
          <path key={code} d={geometry.councils[code]?.[0]} data-council={code} className="map-council">
            <title>{name} · Área declarada</title>
          </path>
        ))}
      </>
    );
  }, [geometry, areas, selected]);

  function nudge(dx, dy) {
    setView([box[0] + dx * box[2], box[1] + dy * box[3], box[2], box[3]]);
  }

  return (
    <div className="visa-map-container">
      <div className="choices map-controls">
        <button type="button" onClick={() => setView(around(box, .65))} aria-label="Acercar mapa">+</button>
        <button type="button" onClick={() => setView(around(box, 1.55))} aria-label="Alejar mapa">−</button>
        <button type="button" onClick={() => setView(AUSTRALIA)}>Vista general</button>
      </div>
      <svg
        className="visa-map"
        viewBox={box.join(' ')}
        role="group"
        aria-label="Mapa de zonas de trabajo especificado en Australia"
        tabIndex="0"
        onKeyDown={event => {
          const directions = { ArrowUp: [0, -.18], ArrowDown: [0, .18], ArrowLeft: [-.18, 0], ArrowRight: [.18, 0] };
          const direction = directions[event.key];
          if (direction) {
            event.preventDefault();
            nudge(...direction);
          }
        }}
        onPointerDown={event => {
          if (event.button !== 0) return;
          const svg = event.currentTarget;
          const scale = svg.getScreenCTM()?.a;
          if (!scale) return;
          drag.current = {
            x: event.clientX, y: event.clientY, box, scale, moved: false,
            code: event.target.closest('[data-postcode]')?.dataset.postcode,
            council: event.target.closest('[data-council]')?.dataset.council,
          };
          svg.setPointerCapture(event.pointerId);
        }}
        onPointerMove={event => {
          const start = drag.current;
          if (!start) return;
          const dx = event.clientX - start.x;
          const dy = event.clientY - start.y;
          if (!start.moved && Math.hypot(dx, dy) <= 5) return;
          start.moved = true;
          const [x, y, width, height] = start.box;
          setView([x - dx / start.scale, y - dy / start.scale, width, height]);
        }}
        onPointerCancel={() => { drag.current = null; }}
        onPointerUp={() => {
          const start = drag.current;
          drag.current = null;
          if (start?.moved) return;
          if (start?.council) onCouncil(start.council);
          else if (start?.code) onSelect(start.code);
        }}
      >
        {layers}
      </svg>
    </div>
  );
}
