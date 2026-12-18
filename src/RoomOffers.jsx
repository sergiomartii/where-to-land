import { useEffect, useState } from 'react';

const STORAGE_KEY = 'ruta-australia.room-offers.v1';
const PRICE = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'AUD', currencyDisplay: 'code' });
const SOURCES = ['Flatmates', 'Facebook'];
const BILLS = { included: 'Incluidos', excluded: 'Aparte', unknown: 'Por confirmar' };

function readOffers() {
  const value = window.localStorage.getItem(STORAGE_KEY);
  if (value === null) return [];
  const offers = JSON.parse(value);
  if (!Array.isArray(offers) || offers.some(offer => (
    !offer || typeof offer.id !== 'string' || typeof offer.city !== 'string'
    || typeof offer.neighborhood !== 'string' || !Number.isFinite(offer.price)
    || !SOURCES.includes(offer.source) || !Object.hasOwn(BILLS, offer.bills)
    || !/^\d{4}-\d{2}-\d{2}$/.test(offer.date)
  ))) throw new TypeError('Formato de ofertas inválido');
  return offers;
}

function readInitialState() {
  try {
    return { offers: readOffers(), error: '' };
  } catch {
    return { offers: [], error: 'No se pudieron leer las ofertas guardadas en este navegador.' };
  }
}

function OfferTable({ offers, showCity, onUseOffer, validCities }) {
  if (!offers.length) return <p className="muted">Todavía no hay ofertas guardadas para esta selección.</p>;
  return (
    <div className="table-scroll">
      <table className="offers-table">
        <caption>Ofertas ordenadas por precio semanal anunciado</caption>
        <thead>
          <tr>
            {showCity && <th scope="col">Destino</th>}
            <th scope="col">Barrio</th>
            <th scope="col">Fuente</th>
            <th scope="col">Precio semanal</th>
            <th scope="col">Gastos</th>
            <th scope="col">Fecha</th>
            <th scope="col">Presupuesto</th>
          </tr>
        </thead>
        <tbody>
          {offers.map(offer => (
            <tr key={offer.id}>
              {showCity && <td>{offer.city}</td>}
              <th scope="row">{offer.neighborhood}</th>
              <td>{offer.source}</td>
              <td className="offer-price">{PRICE.format(offer.price)}</td>
              <td>{BILLS[offer.bills]}</td>
              <td><time dateTime={offer.date}>{offer.date.split('-').reverse().join('/')}</time></td>
              <td>{validCities.some(item => item.city === offer.city) && <button type="button" onClick={() => onUseOffer(offer)}>Usar precio</button>}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function RoomOffers({ cities, selectedCity, onUseOffer }) {
  const [stored, setStored] = useState(readInitialState);
  const [notification, setNotification] = useState('');
  const showCity = selectedCity === 'all';
  const visibleOffers = stored.offers
    .filter(offer => showCity || offer.city === selectedCity)
    .sort((a, b) => a.price - b.price || b.date.localeCompare(a.date));

  useEffect(() => {
    function refresh(event) {
      if (event.key === STORAGE_KEY || event.key === null) setStored(readInitialState());
    }
    window.addEventListener('storage', refresh);
    return () => window.removeEventListener('storage', refresh);
  }, []);

  function save(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    const city = showCity ? fields.get('city') : selectedCity;
    const neighborhood = fields.get('neighborhood').trim();
    const source = fields.get('source');
    const price = Number(fields.get('price'));
    const date = fields.get('date');
    const bills = fields.get('bills');
    setNotification('');

    if (!neighborhood || !Number.isFinite(price) || price <= 0 || !date || !Object.hasOwn(BILLS, bills)
        || !SOURCES.includes(source) || !cities.some(item => item.city === city)) {
      setStored(previous => ({ ...previous, error: 'Revisa el barrio, el precio semanal, la fecha y los gastos.' }));
      return;
    }

    try {
      const offer = { id: crypto.randomUUID(), city, neighborhood, source, price, date, bills };
      const offers = [...readOffers(), offer];
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(offers));
      setStored({ offers, error: '' });
      form.reset();
      setNotification(`Oferta guardada en ${city}.`);
    } catch {
      setStored(previous => ({ ...previous, error: 'No se pudo guardar la oferta. Tus datos siguen en el formulario para que puedas reintentar.' }));
    }
  }

  return (
    <section className="room-offers" id="ofertas" aria-labelledby="room-offers-heading">
      <h3 id="room-offers-heading">Ofertas de habitaciones</h3>
      <p className="muted">Guarda cotizaciones de Flatmates o Facebook en este navegador y compáralas por precio y gastos.</p>
      <form className="room-offer-form" onSubmit={save} key={selectedCity}>
        <div className="grid">
          {showCity && (
            <label className="field">
              Destino de la oferta
              <select name="city" required>
                {cities.map(item => <option key={item.city}>{item.city}</option>)}
              </select>
            </label>
          )}
          <label className="field">
            Barrio
            <input name="neighborhood" type="text" maxLength={100} required />
          </label>
          <label className="field">
            Fuente de la oferta
            <select name="source">{SOURCES.map(source => <option key={source}>{source}</option>)}</select>
          </label>
          <label className="field">
            Precio semanal (AUD)
            <input name="price" type="number" min="0.01" step="0.01" required />
          </label>
          <label className="field">
            Fecha de la oferta
            <input name="date" type="date" required />
          </label>
          <label className="field">
            ¿Incluye gastos?
            <select name="bills" defaultValue="" required>
              <option value="" disabled>Elige una opción</option>
              {Object.entries(BILLS).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
            </select>
          </label>
        </div>
        <button type="submit">Guardar oferta</button>
        {notification && <p role="status">{notification}</p>}
        {stored.error && <p className="notice" role="alert">{stored.error}</p>}
      </form>
      <OfferTable offers={visibleOffers} showCity={showCity}
        onUseOffer={onUseOffer}
        validCities={cities} />
    </section>
  );
}
