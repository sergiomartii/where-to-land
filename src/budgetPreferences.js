export const roundMoney = amount => Math.round((amount + Number.EPSILON) * 100) / 100;

export function housingCosts({ stay, nights, quote, reference, defaults }) {
  // A weekly hostel offer is converted only for the initial nights being planned.
  const quoted = quote === '' ? null : Number(quote);
  const hostel = stay !== 'room';
  const nightly = hostel && quoted !== null
    ? quoted / 7
    : stay === 'private' ? null : reference?.hostel?.[1] / 7;
  const hasNightlyRate = Number.isFinite(nightly);
  const initialNights = Number(nights);
  const temporary = initialNights === 0 ? 0
    : hasNightlyRate ? roundMoney(nightly * initialNights) : '';

  if (hostel) {
    return {
      temporary_stay: 0,
      weekly_rent: quoted ?? (hasNightlyRate ? roundMoney(nightly * 7) : ''),
    };
  }
  return { temporary_stay: temporary, weekly_rent: quoted ?? defaults?.weekly_rent ?? '' };
}

export function forecastExpenses(costs, days, temporaryNights) {
  const nightsAtHostel = Math.min(days, temporaryNights);
  const temporary = temporaryNights > 0 ? roundMoney(costs.temporary_stay * nightsAtHostel / temporaryNights) : 0;
  const rent = roundMoney(costs.weekly_rent * (days - nightsAtHostel) / 7);
  const housing = roundMoney(temporary + rent);
  const food = roundMoney(costs.weekly_basics * days / 7);
  const transport = roundMoney(costs.weekly_transport * days / 7);
  return { housing, temporary, rent, food, transport, total: roundMoney(housing + food + transport) };
}

export function departureDate(arrival, nights) {
  if (!arrival || nights === '') return null;
  const end = new Date(`${arrival}T00:00:00Z`);
  if (!Number.isFinite(end.getTime())) return null;
  end.setUTCDate(end.getUTCDate() + Number(nights));
  return new Intl.DateTimeFormat('es-ES', { dateStyle: 'medium', timeZone: 'UTC' }).format(end);
}
