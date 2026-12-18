import { useEffect, useMemo, useRef, useState } from 'react';

const AUSTRALIA = [-65, -12, 995, 800];

// Desplazamientos en píxeles para dejar espacio entre localidades vecinas.
const LABEL_OFFSETS = {
  '4877': [-9, -9], '4870': [8, 8], '4567': [-9, -10],
  '4000': [-9, 4], '4217': [10, -5], '2481': [-9, 17], '2000': [-9, 6], '2026': [10, 15], '2095': [10, -6],
  '4810': [10, -6], '2450': [9, -5], '2444': [9, 8],
};

function PlaceLabels({ places, postcodes, view, pixels, onSelect }) {
  const [left, top, width, height] = view;
  const unit = Math.max(width / pixels.width, height / pixels.height);
  return places.map(({ name, postcode }) => {
    const bounds = postcodes[postcode]?.[1];
    if (!bounds) return null;
    const [west, north, east, south] = bounds;
    const x = (east + west) / 2;
    const y = (south + north) / 2;
    if (x < left || x > left + width || y < top || y > top + height) return null;
    const [dx, dy] = LABEL_OFFSETS[postcode] ?? [-8, -5];
    return (
      <g key={postcode} className="map-place" data-place-postcode={postcode}
        role="button" aria-label={name} tabIndex={0}
        transform={`translate(${x} ${y}) scale(${unit})`}
        onKeyDown={event => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            onSelect(postcode);
          }
        }}>
        <line x2={dx * .75} y2={dy * .75} />
        <circle r={3.5} />
        <text x={dx} y={dy} textAnchor={dx < 0 ? 'end' : 'start'} dominantBaseline="middle">{name}</text>
      </g>
    );
  });
}

function around([x, y, width, height], factor) {
  const scale = Math.max(0.8, Math.min(2100, width * factor)) / width;
  return [x + width * (1 - scale) / 2, y + height * (1 - scale) / 2, width * scale, height * scale];
}

export function VisaMapCanvas({ geometry, areas, ready, selected, focused, places, onSelect, onCouncil }) {
  const [view, setView] = useState(null);
  const drag = useRef(null);
  const svgRef = useRef(null);
  const [pixels, setPixels] = useState({ width: 995, height: 800 });

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      if (width && height) setPixels({ width, height });
    });
    observer.observe(svgRef.current);
    return () => observer.disconnect();
  }, []);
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
            className={`map-postcode${matched.has(code) ? ' map-match' : ready ? ' map-outside' : ''}${code === selected ? ' map-selected' : ''}`}
          ><title>{code}</title></path>
        ))}
        {Object.entries(areas.councils).map(([code, name]) => (
          <path key={code} d={geometry.councils[code]?.[0]} data-council={code} className="map-council">
            <title>{name} · Área declarada</title>
          </path>
        ))}
      </>
    );
  }, [geometry, areas, ready, selected]);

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
        ref={svgRef}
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
            code: event.target.closest('[data-place-postcode]')?.dataset.placePostcode
              ?? event.target.closest('[data-postcode]')?.dataset.postcode,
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
        <PlaceLabels places={places} postcodes={geometry.postcodes} view={box} pixels={pixels} onSelect={onSelect} />
      </svg>
    </div>
  );
}
