export function getEstimatedDeliveryDate(baseDate = null, days = 7) {
  const start = baseDate
    ? new Date(typeof baseDate === 'string' && !baseDate.endsWith('Z') && !baseDate.includes('+') ? `${baseDate.replace(' ', 'T')}Z` : baseDate)
    : new Date();
  const safeDays = Math.max(1, Math.min(30, Number(days) || 7));
  const est = new Date(start.getTime() + safeDays * 24 * 60 * 60 * 1000);
  return est;
}

export function formatDeliveryDate(dateInput, fallbackDays = 7) {
  const d = dateInput ? new Date(typeof dateInput === 'string' && !dateInput.endsWith('Z') && !dateInput.includes('+') ? `${dateInput.replace(' ', 'T')}Z` : dateInput) : getEstimatedDeliveryDate(null, fallbackDays);
  if (Number.isNaN(d.getTime())) {
    return getEstimatedDeliveryDate(null, fallbackDays).toLocaleDateString('en-IN', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });
  }
  return d.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });
}

export function isWithinReturnWindow(order, windowDays = 7) {
  if (!order || order.order_status !== 'Delivered') return false;
  const ref = order.delivered_at || order.updated_at;
  if (!ref) return false;
  const deliveredMs = new Date(typeof ref === 'string' && !ref.endsWith('Z') && !ref.includes('+') ? `${ref.replace(' ', 'T')}Z` : ref).getTime();
  if (Number.isNaN(deliveredMs)) return false;
  const daysElapsed = (Date.now() - deliveredMs) / (1000 * 60 * 60 * 24);
  return daysElapsed <= Number(windowDays || 7);
}
