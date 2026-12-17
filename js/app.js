const CATS = {
  'Carné': 'fa-id-card', 'Llaves': 'fa-key', 'Teléfono': 'fa-mobile-screen',
  'Mochila': 'fa-bag-shopping', 'Libros': 'fa-book', 'Ropa': 'fa-shirt',
  'Electrónica': 'fa-headphones', 'Documentos': 'fa-file-lines', 'Otro': 'fa-box'
};
const ESTADOS = {
  perdido: { label: 'Perdido', icon: 'fa-circle-question' },
  encontrado: { label: 'Encontrado', icon: 'fa-hand-holding-heart' },
  devuelto: { label: 'Devuelto', icon: 'fa-circle-check' }
};

let items = Store.load();
let filters = { q: '', estado: 'todos', cat: '' };
let editId = null;
let pendingDelete = null;

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const norm = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const today = () => new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD en hora local
const fmtDate = (d) => new Date(d + 'T00:00:00').toLocaleDateString('es', { day: 'numeric', month: 'long', year: 'numeric' });

/* ---------- Utilidades ---------- */
function toast(msg, error = false) {
  const t = $('#toast');
  t.textContent = msg;
  t.className = 'show' + (error ? ' error' : '');
  clearTimeout(toast.t);
  toast.t = setTimeout(() => (t.className = ''), 3200);
}

function persist() {
  if (!Store.save(items)) {
    toast('No se pudo guardar en el navegador. Revisa que el almacenamiento local esté permitido.', true);
    return false;
  }
  return true;
}

/* ---------- Tarjetas ---------- */
function cardHTML(it) {
  const e = ESTADOS[it.estado];
  const done = it.estado === 'devuelto';
  return `
  <article class="card ${it.estado}">
    <span class="badge"><i class="fa-solid ${e.icon}"></i> ${e.label}</span>
    <h3 class="name">${esc(it.nombre)}</h3>
    <p class="desc">${esc(it.descripcion)}</p>
    <div class="meta">
      <span><i class="fa-solid ${CATS[it.categoria] || 'fa-box'}"></i>${esc(it.categoria)}</span>
      <span><i class="fa-solid fa-location-dot"></i>${esc(it.lugar)}</span>
      <span><i class="fa-solid fa-calendar"></i>${fmtDate(it.fecha)}</span>
    </div>
    <div class="card-actions">
      <button class="btn sm ${done ? 'ghost' : 'found'}" data-act="toggle" data-id="${it.id}">
        <i class="fa-solid ${done ? 'fa-rotate-left' : 'fa-check'}"></i> ${done ? 'Reabrir' : 'Marcar como devuelto'}
      </button>
      <button class="btn sm ghost" data-act="edit" data-id="${it.id}"><i class="fa-solid fa-pen"></i> Editar</button>
      <button class="btn sm ghost" data-act="delete" data-id="${it.id}"><i class="fa-solid fa-trash"></i> Eliminar</button>
    </div>
  </article>`;
}

const byDate = (a, b) => b.fecha.localeCompare(a.fecha) || b.creado - a.creado;

/* ---------- Vistas ---------- */
function renderHome() {
  const open = items.filter((i) => i.estado !== 'devuelto').length;
  const back = items.length - open;
  $('#summary').textContent = items.length
    ? `Hay ${open} objeto${open === 1 ? '' : 's'} esperando a su dueño y ${back} ya ${back === 1 ? 'fue devuelto' : 'fueron devueltos'}.`
    : 'Todavía no hay registros. Sé la primera persona en publicar uno.';
  const recent = [...items].sort(byDate).slice(0, 3);
  $('#recent').innerHTML = recent.length
    ? recent.map(cardHTML).join('')
    : '<div class="empty"><i class="fa-solid fa-box-open"></i>Aún no hay objetos registrados.</div>';
}

function renderList() {
  const counts = { todos: items.length, perdido: 0, encontrado: 0, devuelto: 0 };
  items.forEach((i) => counts[i.estado]++);
  $('#chips').innerHTML = [['todos', 'Todos'], ['perdido', 'Perdidos'], ['encontrado', 'Encontrados'], ['devuelto', 'Devueltos']]
    .map(([k, l]) => `<button class="chip ${filters.estado === k ? 'on' : ''}" data-estado="${k}">${l} (${counts[k]})</button>`).join('');

  const q = norm(filters.q.trim());
  const res = items.filter((i) =>
    (filters.estado === 'todos' || i.estado === filters.estado) &&
    (!filters.cat || i.categoria === filters.cat) &&
    (!q || norm([i.nombre, i.descripcion, i.categoria, i.lugar].join(' ')).includes(q))
  ).sort(byDate);

  $('#count').textContent = `${res.length} resultado${res.length === 1 ? '' : 's'}`;
  $('#list').innerHTML = res.length
    ? res.map(cardHTML).join('')
    : `<div class="empty"><i class="fa-solid fa-magnifying-glass"></i>${items.length
        ? 'No hay registros que coincidan. Prueba con otras palabras o quita los filtros.'
        : 'Todavía no hay registros.'}<br><a href="#/perdido">Registrar algo perdido</a> o <a href="#/encontrado">algo encontrado</a>.</div>`;
}

function openForm(tipo, item) {
  const f = $('#itemForm');
  f.reset();
  clearErrors();
  editId = item ? item.id : null;
  $('#formTitle').textContent = item ? 'Editar registro' : tipo === 'perdido' ? 'Registrar objeto perdido' : 'Registrar objeto encontrado';
  $('#saveBtn').textContent = item ? 'Guardar cambios' : 'Guardar registro';
  const devuelto = item && item.estado === 'devuelto';
  f.tipo.forEach((r) => { r.disabled = devuelto; });
  const t = item ? (devuelto ? item.origen : item.estado) : tipo;
  f.tipo.value = t;
  f.nombre.value = item ? item.nombre : '';
  f.categoria.value = item ? item.categoria : '';
  f.descripcion.value = item ? item.descripcion : '';
  f.lugar.value = item ? item.lugar : '';
  f.fecha.value = item ? item.fecha : today();
  f.fecha.max = today();
}

/* ---------- Formulario ---------- */
function clearErrors() {
  document.querySelectorAll('.err').forEach((e) => (e.textContent = ''));
  document.querySelectorAll('.field.bad').forEach((e) => e.classList.remove('bad'));
}

function setError(name, msg) {
  document.querySelector(`.err[data-for="${name}"]`).textContent = msg;
  document.getElementById(name).closest('.field').classList.add('bad');
}

$('#itemForm').addEventListener('submit', (ev) => {
  ev.preventDefault();
  const f = ev.target;
  clearErrors();
  const d = {
    nombre: f.nombre.value.trim(), categoria: f.categoria.value,
    descripcion: f.descripcion.value.trim(), lugar: f.lugar.value.trim(), fecha: f.fecha.value
  };
  const labels = { nombre: 'el nombre', categoria: 'una categoría', descripcion: 'una descripción', lugar: 'el lugar', fecha: 'la fecha' };
  let bad = 0;
  Object.keys(labels).forEach((k) => { if (!d[k]) { setError(k, `Escribe ${labels[k]}.`.replace('Escribe una categoría', 'Elige una categoría').replace('Escribe la fecha', 'Elige la fecha')); bad++; } });
  if (d.fecha && d.fecha > today()) { setError('fecha', 'La fecha no puede ser futura.'); bad++; }
  if (bad) { toast('Faltan datos o hay errores. Revisa los campos marcados.', true); return; }

  const tipo = f.tipo.value;
  if (editId) {
    const it = items.find((i) => i.id === editId);
    Object.assign(it, d);
    if (it.estado !== 'devuelto') { it.estado = tipo; it.origen = tipo; }
  } else {
    items.push({ id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2),
      ...d, estado: tipo, origen: tipo, creado: Date.now() });
  }
  if (!persist()) return;
  toast(editId ? 'Cambios guardados.' : 'Registro guardado correctamente.');
  filters = { q: '', estado: 'todos', cat: '' };
  location.hash = '#/listado';
});

/* ---------- Acciones en tarjetas ---------- */
document.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-act]');
  if (!b) return;
  const it = items.find((i) => i.id === b.dataset.id);
  if (!it) return;
  if (b.dataset.act === 'edit') { location.hash = '#/editar/' + it.id; }
  if (b.dataset.act === 'toggle') {
    it.estado = it.estado === 'devuelto' ? it.origen : 'devuelto';
    if (persist()) toast(it.estado === 'devuelto' ? 'Marcado como devuelto.' : 'Registro reabierto.');
    render();
  }
  if (b.dataset.act === 'delete') {
    pendingDelete = it.id;
    $('#confirmMsg').textContent = `¿Eliminar "${it.nombre}"? Esta acción no se puede deshacer.`;
    $('#confirm').showModal();
  }
});

$('#confirm').addEventListener('close', () => {
  if ($('#confirm').returnValue === 'ok' && pendingDelete) {
    items = items.filter((i) => i.id !== pendingDelete);
    if (persist()) toast('Registro eliminado.');
    render();
  }
  pendingDelete = null;
});

/* ---------- Búsqueda y filtros ---------- */
$('#heroSearch').addEventListener('submit', (ev) => {
  ev.preventDefault();
  filters = { q: $('#heroQ').value, estado: 'todos', cat: '' };
  location.hash = '#/listado';
});
$('#q').addEventListener('input', (e) => { filters.q = e.target.value; renderList(); });
$('#fCat').addEventListener('change', (e) => { filters.cat = e.target.value; renderList(); });
$('#chips').addEventListener('click', (e) => {
  const c = e.target.closest('[data-estado]');
  if (c) { filters.estado = c.dataset.estado; renderList(); }
});

/* ---------- Navegación ---------- */
function render() {
  const [, route = 'inicio', arg] = location.hash.split('/');
  const edit = route === 'editar' ? items.find((i) => i.id === arg) : null;
  const view = route === 'listado' ? 'listado' : ['perdido', 'encontrado'].includes(route) || edit ? 'form' : 'inicio';

  ['inicio', 'form', 'listado'].forEach((v) => ($('#view-' + v).hidden = v !== view));
  document.querySelectorAll('nav a').forEach((a) => a.classList.toggle('active', a.dataset.r === (edit ? 'listado' : view === 'form' ? route : view)));

  if (view === 'inicio') renderHome();
  if (view === 'listado') { $('#q').value = filters.q; $('#fCat').value = filters.cat; renderList(); }
  if (view === 'form' && render.last !== location.hash) openForm(route, edit);
  render.last = location.hash;
  if (route === 'editar' && !edit) location.hash = '#/listado';
  $('#nav').classList.remove('open');
  $('#menuBtn').setAttribute('aria-expanded', 'false');
}

$('#menuBtn').addEventListener('click', () => {
  const open = $('#nav').classList.toggle('open');
  $('#menuBtn').setAttribute('aria-expanded', open);
});
window.addEventListener('hashchange', () => { render.last = null; render(); window.scrollTo(0, 0); });

/* ---------- Inicio ---------- */
$('#categoria').innerHTML = '<option value="">Elige una categoría</option>' + Object.keys(CATS).map((c) => `<option>${c}</option>`).join('');
$('#fCat').innerHTML = '<option value="">Todas las categorías</option>' + Object.keys(CATS).map((c) => `<option>${c}</option>`).join('');
render();
