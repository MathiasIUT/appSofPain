export function getAccountingDate(order) {
  return order?.date_livraison_reelle
    || order?.date_livraison_souhaitee
    || order?.date_commande
    || null;
}

export function toLocalIsoDate(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatAccountingDateInput(isoDate) {
  if (!isoDate) return '';
  const [year, month, day] = isoDate.split('-');
  return `${day}/${month}/${year}`;
}

export function parseAccountingDateInput(value) {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value.trim());
  if (!match) return null;

  const [, dayText, monthText, yearText] = match;
  const day = Number(dayText);
  const month = Number(monthText);
  const year = Number(yearText);
  const date = new Date(year, month - 1, day);
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
    return null;
  }
  return toLocalIsoDate(date);
}

export function isInAccountingPeriod(order, startDate, endDate) {
  const accountingDate = getAccountingDate(order);
  if (!accountingDate) return false;

  const accountingDay = /^\d{4}-\d{2}-\d{2}$/.test(accountingDate)
    ? accountingDate
    : toLocalIsoDate(new Date(accountingDate));
  return accountingDay >= startDate && accountingDay <= endDate;
}

export function filterOrdersByAccountingPeriod(orders, startDate, endDate) {
  return orders.filter(order => isInAccountingPeriod(order, startDate, endDate));
}

export function applyAccountingPeriodFilter(query, startDate, endDate) {
  const [startYear, startMonth, startDay] = startDate.split('-').map(Number);
  const [endYear, endMonth, endDay] = endDate.split('-').map(Number);
  const startOfPeriod = new Date(startYear, startMonth - 1, startDay);
  const dayAfterEnd = new Date(endYear, endMonth - 1, endDay + 1);
  const endDateExclusive = toLocalIsoDate(dayAfterEnd);
  const startTimestamp = startOfPeriod.toISOString();
  const endTimestamp = dayAfterEnd.toISOString();

  return query
    .or(`and(date_livraison_reelle.gte.${startDate},date_livraison_reelle.lt.${endDateExclusive}),and(date_livraison_souhaitee.gte.${startDate},date_livraison_souhaitee.lt.${endDateExclusive}),and(date_commande.gte.${startTimestamp},date_commande.lt.${endTimestamp})`);
}

export async function fetchAllRows(query, pageSize = 1000) {
  const rows = [];
  for (let from = 0; ; from += pageSize) {
    const { data, error } = await query.range(from, from + pageSize - 1);
    if (error) throw error;
    rows.push(...(data || []));
    if (!data || data.length < pageSize) return rows;
  }
}
