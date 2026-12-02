import { DEFAULT_CATEGORIES, categoryKey, formatMoney, formatMonth, prepareMovement, singleFlight, summarize, today, uniqueCategories } from './domain.js';
import { BackendConnection, BackendStore, signInButton } from './backend.js';
import { browserStorage } from './storage.js';

const $ = id => document.getElementById(id);
const demo = new URLSearchParams(location.search).get('demo') === '1';
const session = browserStorage('sessionStorage');
const draft = demo ? {} : session.get('draft', {});
let selected = null;
let pending = draft.pending || null;
let store = null;
let categories = [...DEFAULT_CATEGORIES];
let movements = [];
let loaded = false;
let busy = false;
let connecting = false;
const connection = new BackendConnection();

function message(id, text = '', error = false) {
  const element = $(id);
  element.textContent = text;
  element.hidden = !text;
  element.classList.toggle('error', error);
}
function formValues() {
  return { amount: $('amount').value, date: $('date').value, category: $('category').value, detail: $('detail').value };
}
function persistDraft() {
  if (!demo) session.set('draft', { form: formValues(), pending });
}
function lockForm() {
  $('expense-fields').disabled = Boolean(pending || busy);
  $('save-button').disabled = busy;
  $('save-button').querySelector('span').textContent = busy ? 'Guardando…' : pending ? 'Reintentar y confirmar' : 'Guardar gasto';
}
function renderCategories(value = $('category').value) {
  const names = uniqueCategories([...categories, ...movements.map(item => item.category), ...(value ? [value] : [])]);
  $('category').replaceChildren(new Option('Elegí una categoría', ''), ...names.map(name => new Option(name, name)));
  $('category').value = names.find(name => categoryKey(name) === categoryKey(value)) || '';
}
function renderConnection() {
  const authorized = demo || connection.authorized;
  $('connection-label').textContent = demo ? 'Modo de prueba' : connecting ? 'Conectando…' : authorized ? 'Sesión iniciada' : 'Iniciar sesión';
  $('connection-button').disabled = demo || connecting;
  $('choose-sheet').hidden = authorized || demo;
  $('choose-sheet').disabled = connecting;
  $('choose-sheet').textContent = 'Iniciar sesión';
  $('disconnect-button').hidden = !authorized || demo;
  $('sheet-link').hidden = !selected || demo;
  if (selected && !demo) $('sheet-link').href = 'https://docs.google.com/spreadsheets/d/' + encodeURIComponent(selected.id) + '/edit';
  $('sheet-heading').textContent = demo ? 'Estás probando la interfaz.' : selected?.name || 'Tu planilla de gastos';
  $('sheet-description').textContent = demo ? 'Estos datos desaparecen al recargar.' : authorized ? 'Siempre conectada a tu planilla privada.' : 'Iniciá sesión con tu cuenta para acceder a tus gastos.';
  $('save-hint').textContent = demo ? 'Modo de prueba: se guarda solamente en memoria.' : store && authorized ? 'Se guarda en tu planilla privada.' : 'Iniciá sesión para guardar. Podés ir completando el gasto.';
  lockForm();
}
function renderData() {
  const thisMonth = today().slice(0, 7);
  const quick = summarize(movements, categories, thisMonth);
  $('current-month-label').textContent = formatMonth(thisMonth);
  $('quick-total').textContent = loaded ? formatMoney(quick.total) : '—';
  $('quick-count').hidden = !loaded;
  $('quick-count').textContent = loaded ? `${quick.count} ${quick.count === 1 ? 'gasto registrado' : 'gastos registrados'}` : '';
  const month = $('summary-month').value || thisMonth;
  const summary = summarize(movements, categories, month);
  $('selected-month-label').textContent = formatMonth(month);
  $('summary-total').textContent = loaded ? formatMoney(summary.total) : '—';
  $('table-total').textContent = loaded ? formatMoney(summary.total) : '—';
  $('summary-count').textContent = loaded ? `${summary.count} ${summary.count === 1 ? 'gasto registrado' : 'gastos registrados'}` : 'Conectá tu planilla para ver el resumen.';
  $('summary-empty').hidden = loaded && summary.count > 0;
  $('summary-empty').textContent = loaded ? 'Todavía no hay gastos para este mes.' : 'Conectá tu planilla para consultar tus gastos.';
  $('category-breakdown').replaceChildren();
  if (loaded) {
    const largest = Math.max(1, ...summary.rows.map(row => Math.abs(row.amount)));
    for (const row of summary.rows) {
      const li = document.createElement('li'); li.className = 'breakdown-item';
      const label = document.createElement('div'); label.className = 'breakdown-label';
      const name = document.createElement('span'); name.textContent = row.category;
      const amount = document.createElement('strong'); amount.textContent = formatMoney(row.amount);
      label.append(name, amount);
      const track = document.createElement('div'); track.className = 'bar-track'; track.setAttribute('aria-hidden', 'true');
      const bar = document.createElement('div'); bar.className = 'bar-fill'; bar.style.width = `${Math.min(100, Math.abs(row.amount) / largest * 100)}%`;
      track.append(bar); li.append(label, track); $('category-breakdown').append(li);
    }
  }

}
function showView(view) {
  const summary = view === 'summary';
  $('entry-view').hidden = summary; $('summary-view').hidden = !summary;
  for (const name of ['entry', 'summary']) {
    $(`tab-${name}`).classList.toggle('active', name === view);
    if (name === view) $(`tab-${name}`).setAttribute('aria-current', 'page'); else $(`tab-${name}`).removeAttribute('aria-current');
  }
  if (summary) renderData();
}
async function refresh() {
  if (!store) throw new Error('Iniciá sesión primero.');
  const data = await store.read();
  categories = data.categories; movements = data.movements; loaded = true;
  renderCategories(); renderData();
}
async function openSheet(info) {
  if (pending && pending.sheetId !== info.sheetId) throw new Error('El gasto pendiente pertenece a otra planilla. Se conservó para evitar guardarlo en otra por accidente.');
  const candidate = new BackendStore(connection);
  const data = await candidate.connect();
  store = candidate; selected = { id: info.sheetId, name: data.title };
  categories = data.categories; movements = data.movements; loaded = true;
  $('login-panel').hidden = true;
  renderCategories(); renderData(); renderConnection();
  message('global-status');
}
const connect = singleFlight(async () => {
  if (demo) return;
  connecting = true; renderConnection();
  try {
    const info = await connection.session();
    if (info.authorized) await openSheet(info);
    else {
      $('login-panel').hidden = false;
      await signInButton($('google-signin'), info, async ({ credential }) => {
        connecting = true; renderConnection();
        try { await openSheet(await connection.login(credential)); }
        catch (error) { message('global-status', error.message, true); }
        finally { connecting = false; renderConnection(); }
      });
    }
  } catch (error) { message('global-status', error.message, true); }
  finally { connecting = false; renderConnection(); }
});

const save = singleFlight(async () => {
  if (!pending && !$('expense-form').reportValidity()) return;
  busy = true; lockForm(); message('form-status');
  try {
    if (!store) throw new Error('Primero iniciá sesión. El gasto quedó en el formulario.');
    if (!pending) {
      pending = { sheetId: demo ? 'demo' : selected.id, movement: prepareMovement(formValues()), metadataId: null };
      persistDraft(); lockForm();
    }
    if (pending.sheetId !== (demo ? 'demo' : selected.id)) throw new Error('Reconectá la planilla original del gasto pendiente.');
    await store.saveMovement(pending, persistDraft);
    const saved = pending.movement;
    if (!movements.some(item => item.id === saved.id)) movements.push(saved);
    pending = null;
    $('amount').value = ''; $('detail').value = '';
    persistDraft(); renderData();
    message('form-status', demo ? `Guardado en la demo: ${formatMoney(saved.amount)} en ${saved.category}.` : `Gasto guardado: ${formatMoney(saved.amount)} en ${saved.category}.`);
  } catch (error) {
    message('form-status', `${error.message}${pending ? ' Conservamos los datos. Reintentá para confirmar este mismo gasto.' : ''}`, true);
  } finally { busy = false; renderConnection(); }
});

const addCategory = singleFlight(async () => {
  if (!store) { message('category-status', 'Conectá tu planilla antes de agregar una categoría.', true); return; }
  $('add-category').disabled = true;
  const oldValue = $('category').value;
  try {
    const result = await store.addCategory($('new-category').value);
    if (!categories.some(name => categoryKey(name) === categoryKey(result.name))) categories.push(result.name);
    renderCategories(result.name); persistDraft();
    message('category-status', result.existed ? `«${result.name}» ya existía. La seleccionamos para este gasto.` : `«${result.name}» agregada y seleccionada.`);
    $('new-category').value = '';
  } catch (error) { $('category').value = oldValue; message('category-status', error.message, true); }
  finally { $('add-category').disabled = false; }
});

$('date').value = draft.form?.date || today();
$('amount').value = draft.form?.amount || '';
$('detail').value = draft.form?.detail || '';
$('summary-month').value = today().slice(0, 7);
renderCategories(draft.form?.category || '');
$('today-label').textContent = new Intl.DateTimeFormat('es-AR', { weekday:'long', day:'numeric', month:'long' }).format(new Date());
$('expense-form').addEventListener('submit', event => { event.preventDefault(); void save(); });
$('expense-form').addEventListener('input', persistDraft);
$('expense-form').addEventListener('change', persistDraft);
$('add-category-toggle').addEventListener('click', () => {
  const open = $('category-editor').hidden;
  $('category-editor').hidden = !open;
  $('add-category-toggle').setAttribute('aria-expanded', String(open));
  if (open) $('new-category').focus();
});
$('new-category').addEventListener('keydown', event => { if (event.key === 'Enter') { event.preventDefault(); void addCategory(); } });
$('add-category').addEventListener('click', () => void addCategory());
$('connection-button').addEventListener('click', () => void connect());
$('choose-sheet').addEventListener('click', () => void connect());
$('disconnect-button').addEventListener('click', async () => {
  try {
    await connection.clear(); store = null; selected = null; loaded = false; movements = []; categories = [...DEFAULT_CATEGORIES];
    renderData(); renderCategories(); renderConnection();
    message('global-status', 'Sesión cerrada. Conservamos el borrador de esta pestaña.');
  } catch (error) { message('global-status', error.message, true); }
});
$('tab-entry').addEventListener('click', () => showView('entry'));
$('tab-summary').addEventListener('click', () => showView('summary'));
$('see-summary').addEventListener('click', () => showView('summary'));
$('summary-month').addEventListener('change', renderData);
$('refresh-button').addEventListener('click', async () => {
  $('refresh-button').disabled = true;
  try { await refresh(); message('global-status', 'Resumen actualizado desde tu planilla.'); }
  catch (error) { message('global-status', error.message, true); }
  finally { $('refresh-button').disabled = false; renderConnection(); }
});
window.addEventListener('offline', () => message('global-status', 'Estás sin conexión. Conservamos el formulario; podés reintentar cuando vuelva internet.', true));
window.addEventListener('online', () => message('global-status', 'Volvió la conexión. Si quedó un gasto pendiente, tocá Reintentar y confirmar.'));

if (pending) message('form-status', 'Recuperamos un gasto pendiente de confirmación. Iniciá sesión y reintentá; se usará el mismo ID.');
if (demo) {
  const { createDemoStore } = await import('./demo.js');
  store = createDemoStore(); pending = null; selected = null;
  $('demo-banner').hidden = false;
  await refresh();
} else {
  void connect();
}
renderConnection(); renderData();
