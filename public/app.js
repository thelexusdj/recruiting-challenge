const merchantSelect = document.getElementById('merchant-select');
const totalOrdersEl = document.getElementById('total-orders');
const uniqueCustomersEl = document.getElementById('unique-customers');
const avgOrderEl = document.getElementById('avg-order');
const revenue30dEl = document.getElementById('revenue-30d');

const filtersForm = document.getElementById('filters');
const filterFrom = document.getElementById('filter-from');
const filterTo = document.getElementById('filter-to');
const filterStatus = document.getElementById('filter-status');
const filterType = document.getElementById('filter-type');
const filterEmail = document.getElementById('filter-email');
const filterMin = document.getElementById('filter-min');
const filterMax = document.getElementById('filter-max');
const filterLimit = document.getElementById('filter-limit');
const resetButton = document.getElementById('filters-reset');
const statusLine = document.getElementById('search-status');

const ordersTbody = document.getElementById('orders-tbody');
const prevButton = document.getElementById('pager-prev');
const nextButton = document.getElementById('pager-next');
const pageInfo = document.getElementById('pager-info');

const orderDialog = document.getElementById('order-dialog');
const orderDetail = document.getElementById('order-detail');
const dialogClose = document.getElementById('dialog-close');

let ordersById = new Map();
let offset = 0;
let pageSize = 10;
let total = 0;

/**
 * Rejects non-2xx responses instead of rendering empty cells: a 400 from the search
 * contract must be visible, not silent.
 */
async function api(path) {
  const response = await fetch(path, { headers: { 'X-Merchant-Id': merchantSelect.value } });
  const body = await response.json().catch(() => ({}));

  if (!response.ok) {
    const detail = body && body.detail ? `: ${body.detail}` : '';
    throw new Error(`${(body && body.error) || response.status}${detail}`);
  }
  return body;
}

function money(cents) {
  return (cents / 100).toLocaleString('en-US', { style: 'currency', currency: 'USD' });
}

/** `YYYY-MM-DD` from a date input to the first millisecond of that local day. */
function localDayStart(value) {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day, 0, 0, 0, 0).getTime();
}

/**
 * `YYYY-MM-DD` from a date input to the last millisecond of that local day.
 *
 * Built as "start of the next day minus 1" instead of "start plus 24h" so DST days of 23
 * or 25 hours still land on the right boundary.
 */
function localDayEnd(value) {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day + 1, 0, 0, 0, 0).getTime() - 1;
}

function isoFrom(epochMs) {
  return new Date(epochMs).toISOString();
}

function readFilters() {
  return {
    from: filterFrom.value,
    to: filterTo.value,
    status: filterStatus.value,
    type: filterType.value,
    email: filterEmail.value.trim(),
    min: filterMin.value.trim(),
    max: filterMax.value.trim(),
    limit: filterLimit.value,
  };
}

function buildParams(filters, nextOffset) {
  const params = new URLSearchParams();

  if (filters.from) params.set('from', isoFrom(localDayStart(filters.from)));
  if (filters.to) params.set('to', isoFrom(localDayEnd(filters.to)));
  if (filters.status) params.set('status', filters.status);
  if (filters.type) params.set('type', filters.type);
  if (filters.email) params.set('email', filters.email);
  if (filters.min) params.set('min_amount_cents', filters.min);
  if (filters.max) params.set('max_amount_cents', filters.max);

  params.set('limit', filters.limit);
  params.set('offset', String(nextOffset));

  return params;
}

function showStatus(message, isError) {
  statusLine.textContent = message;
  statusLine.className = isError ? 'status error' : 'status muted';
}

function renderRows(orders) {
  ordersTbody.replaceChildren();

  if (orders.length === 0) {
    const row = document.createElement('tr');
    const cell = document.createElement('td');
    cell.colSpan = 5;
    cell.className = 'muted';
    cell.textContent = 'No orders match these filters.';
    row.appendChild(cell);
    ordersTbody.appendChild(row);
    return;
  }

  for (const order of orders) {
    const row = document.createElement('tr');
    row.tabIndex = 0;

    const values = [
      new Date(order.created_at).toLocaleString(),
      order.customer_email,
      order.type === 'refund' ? 'Refund' : 'Sale',
      order.status,
      money(order.total_amount),
    ];

    for (const value of values) {
      const cell = document.createElement('td');
      cell.textContent = value;
      row.appendChild(cell);
    }

    row.addEventListener('click', () => openOrder(order.id));
    row.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        openOrder(order.id);
      }
    });

    ordersTbody.appendChild(row);
  }
}

function renderPager() {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const current = Math.floor(offset / pageSize) + 1;

  pageInfo.textContent = `Page ${current} of ${pages} — ${total} order(s)`;
  prevButton.disabled = offset === 0;
  nextButton.disabled = offset + pageSize >= total;
}

function openOrder(id) {
  const order = ordersById.get(id);
  if (!order) return;

  const entries = [
    ['Order id', order.id],
    ['Customer', order.customer_email],
    ['Amount', `${money(order.total_amount)} (${order.total_amount} cents)`],
    ['Type', order.type === 'refund' ? 'Refund' : 'Sale'],
    ['Status', order.status],
    ['Created', new Date(order.created_at).toLocaleString()],
    ['Merchant', order.merchant_id],
  ];

  orderDetail.replaceChildren();
  for (const [term, value] of entries) {
    const dt = document.createElement('dt');
    dt.textContent = term;
    const dd = document.createElement('dd');
    dd.textContent = value;
    orderDetail.append(dt, dd);
  }

  orderDialog.showModal();
}

function syncUrl(filters, nextOffset) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value !== '') params.set(key, value);
  }
  params.set('offset', String(nextOffset));
  history.replaceState(null, '', `?${params}`);
}

function restoreFromUrl() {
  const params = new URLSearchParams(window.location.search);

  filterFrom.value = params.get('from') ?? '';
  filterTo.value = params.get('to') ?? '';
  filterStatus.value = params.get('status') ?? '';
  filterType.value = params.get('type') ?? '';
  filterEmail.value = params.get('email') ?? '';
  filterMin.value = params.get('min') ?? '';
  filterMax.value = params.get('max') ?? '';

  const limit = params.get('limit');
  if (limit) filterLimit.value = limit;

  const restored = Number(params.get('offset') ?? '0');
  return Number.isSafeInteger(restored) && restored >= 0 ? restored : 0;
}

async function loadOrders(nextOffset) {
  const filters = readFilters();

  if (Boolean(filters.from) !== Boolean(filters.to)) {
    showStatus('Provide both dates or neither.', true);
    return;
  }

  try {
    const body = await api(`/api/orders?${buildParams(filters, nextOffset)}`);

    offset = body.offset;
    total = body.total;
    pageSize = body.limit;
    ordersById = new Map(body.orders.map((order) => [order.id, order]));

    renderRows(body.orders);
    renderPager();
    syncUrl(filters, offset);
    showStatus(`${body.total} order(s) match.`, false);
  } catch (error) {
    showStatus(error.message, true);
  }
}

async function loadSummary() {
  try {
    const summary = await api('/api/metrics/summary');
    totalOrdersEl.textContent = summary.total_orders ?? '—';
    uniqueCustomersEl.textContent = summary.unique_customers ?? '—';
    avgOrderEl.textContent = money(summary.avg_order_value_cents ?? 0);
  } catch (error) {
    showStatus(error.message, true);
  }

  try {
    // Last 30 local calendar days, including today. Day arithmetic goes through Date's
    // local setters so DST boundaries do not shift the window by an hour.
    const now = new Date();

    const start = new Date(now);
    start.setHours(0, 0, 0, 0);
    start.setDate(start.getDate() - 29);

    const end = new Date(now);
    end.setHours(0, 0, 0, 0);
    end.setDate(end.getDate() + 1);

    const revenue = await api(
      `/api/revenue?from=${isoFrom(start.getTime())}&to=${isoFrom(end.getTime() - 1)}`,
    );
    revenue30dEl.textContent = money(revenue.revenue_cents ?? 0);
  } catch (error) {
    showStatus(error.message, true);
  }
}

filtersForm.addEventListener('submit', (event) => {
  event.preventDefault();
  loadOrders(0);
});

resetButton.addEventListener('click', () => {
  filtersForm.reset();
  filterLimit.value = '10';
  showStatus('', false);
  loadOrders(0);
});

prevButton.addEventListener('click', () => {
  if (offset > 0) loadOrders(Math.max(0, offset - pageSize));
});

nextButton.addEventListener('click', () => {
  loadOrders(offset + pageSize);
});

dialogClose.addEventListener('click', () => orderDialog.close());

orderDialog.addEventListener('click', (event) => {
  // Clicking the backdrop targets the dialog element itself.
  if (event.target === orderDialog) orderDialog.close();
});

merchantSelect.addEventListener('change', () => {
  loadSummary();
  loadOrders(0);
});

const initialOffset = restoreFromUrl();
loadSummary();
loadOrders(initialOffset);
