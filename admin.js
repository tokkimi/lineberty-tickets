const login = document.querySelector('#login');
const result = document.querySelector('#result');
const byId = id => document.getElementById(id);
const phases = ['blue', 'teal', 'green', 'orange', 'valid'];
const phaseLabels = {
  blue: 'Bleu · cloche endormie',
  teal: 'Bleu canard · cloche souriante',
  green: 'Vert · cloche qui sonne',
  orange: 'Orange · cloche endormie',
  valid: 'Ticket validé',
};
let token = '';
let users = [];
let tickets = [];
let products = [];
let selectedProduct = '';

function say(message, error = false) {
  result.textContent = message;
  result.dataset.error = error ? 'true' : 'false';
}

async function adminApi(path, options = {}) {
  const response = await fetch(path, {
    ...options,
    headers: {
      Authorization: 'Bearer ' + token,
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers,
    },
    cache: 'no-store',
  });
  const data = response.status === 204 ? {} : await response.json();
  if (!response.ok) throw new Error(data.error || 'La modification a échoué.');
  return data;
}

function phaseBell(phase) {
  if (phase === 'teal' || phase === 'valid') return 'happy';
  if (phase === 'green') return 'ring';
  return 'sleep';
}

function parisParts(value) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(new Date(value));
  return Object.fromEntries(parts.filter(part => part.type !== 'literal').map(part => [part.type, part.value]));
}

function parisDateTimeToIso(date, time) {
  const [year, month, day] = date.split('-').map(Number);
  const [hour, minute] = time.split(':').map(Number);
  const assumedUtc = Date.UTC(year, month - 1, day, hour, minute);
  const paris = parisParts(assumedUtc);
  const parisClockAsUtc = Date.UTC(Number(paris.year), Number(paris.month) - 1, Number(paris.day), Number(paris.hour), Number(paris.minute));
  return new Date(assumedUtc - (parisClockAsUtc - assumedUtc)).toISOString();
}

function setTicketDateFields(form, appointmentAt) {
  const parts = parisParts(appointmentAt);
  form.elements.date.value = `${parts.year}-${parts.month}-${parts.day}`;
  form.elements.time.value = `${parts.hour}:${parts.minute}`;
}

function fillOwnerSelect(selectedId = '') {
  const select = document.querySelector('#ticket-editor [name="owner_id"]');
  select.replaceChildren();
  for (const user of users) {
    const option = document.createElement('option');
    option.value = user.id;
    option.textContent = `${user.name} · ${user.email}`;
    option.selected = user.id === selectedId;
    select.append(option);
  }
}

function renderTickets() {
  const list = byId('ticket-list');
  list.replaceChildren();
  if (!tickets.length) {
    list.textContent = 'Aucun ticket. Ajoute un ticket et associe-le à un profil.';
    return;
  }
  const owners = new Map(users.map(user => [user.id, user]));
  for (const ticket of tickets) {
    const card = document.createElement('article');
    card.className = 'record ticket-record';
    const bell = document.createElement('button');
    bell.type = 'button';
    bell.className = 'bell-shortcut';
    bell.dataset.ticketId = ticket.id;
    bell.setAttribute('aria-label', `Changer l’animation et la couleur du ticket ${ticket.number}`);
    const img = document.createElement('img');
    img.src = `/bell_${phaseBell(ticket.phase)}.gif`;
    img.alt = '';
    bell.append(img);
    const detail = document.createElement('div');
    detail.className = 'record-detail';
    const heading = document.createElement('strong');
    heading.textContent = `${ticket.place} · ${ticket.number}`;
    const queue = document.createElement('p');
    queue.textContent = ticket.queue;
    const owner = owners.get(ticket.owner_id);
    const appointment = new Date(ticket.appointment_at);
    const when = document.createElement('small');
    when.textContent = `${owner?.name || 'Profil absent'} · ${owner?.email || ''} · ${new Intl.DateTimeFormat('fr-FR', { dateStyle: 'short', timeZone: 'Europe/Paris' }).format(appointment)} à ${new Intl.DateTimeFormat('fr-FR', { timeStyle: 'short', timeZone: 'Europe/Paris' }).format(appointment)}`;
    const status = document.createElement('span');
    status.className = `phase-badge phase-${ticket.phase}`;
    status.textContent = `${phaseLabels[ticket.phase] || ticket.phase} · ${ticket.status === 'active' ? 'En cours' : 'Historique'}`;
    detail.append(heading, queue, when, status);
    const edit = document.createElement('button');
    edit.type = 'button';
    edit.className = 'secondary edit-record';
    edit.textContent = 'Modifier';
    edit.onclick = () => openTicketEditor(ticket);
    card.append(bell, detail, edit);
    list.append(card);
  }
}

function renderUsers() {
  const list = byId('user-list');
  list.replaceChildren();
  if (!users.length) {
    list.textContent = 'Aucun profil utilisateur.';
    return;
  }
  for (const user of users) {
    const card = document.createElement('article');
    card.className = 'record user-record';
    const detail = document.createElement('div');
    detail.className = 'record-detail';
    const heading = document.createElement('strong');
    heading.textContent = user.name;
    const contact = document.createElement('p');
    contact.textContent = user.email;
    const phone = document.createElement('small');
    phone.textContent = [user.phone, user.country].filter(Boolean).join(' · ');
    detail.append(heading, contact, phone);
    const edit = document.createElement('button');
    edit.type = 'button';
    edit.className = 'secondary edit-record';
    edit.textContent = 'Modifier';
    edit.onclick = () => openUserEditor(user);
    card.append(detail, edit);
    list.append(card);
  }
}

function openTicketEditor(ticket) {
  const form = byId('ticket-editor');
  form.reset();
  fillOwnerSelect(ticket?.owner_id || users[0]?.id || '');
  form.elements.id.value = ticket?.id || '';
  form.elements.number.value = ticket?.number || '';
  form.elements.place.value = ticket?.place || 'Disneyland Paris';
  form.elements.queue.value = ticket?.queue || '';
  form.elements.phase.value = ticket?.phase || 'blue';
  form.elements.status.value = ticket?.status || 'active';
  if (ticket) setTicketDateFields(form, ticket.appointment_at);
  else {
    const parts = parisParts(Date.now());
    form.elements.date.value = `${parts.year}-${parts.month}-${parts.day}`;
    form.elements.time.value = `${parts.hour}:${parts.minute}`;
  }
  byId('ticket-heading').textContent = ticket ? `Modifier le ticket ${ticket.number}` : 'Nouveau ticket';
  form.hidden = false;
  form.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function openUserEditor(user) {
  const form = byId('user-editor');
  form.reset();
  form.elements.id.value = user?.id || '';
  form.elements.name.value = user?.name || '';
  form.elements.email.value = user?.email || '';
  form.elements.phone.value = user?.phone || '';
  form.elements.country.value = user?.country || '🇫🇷 +33';
  form.elements.password.value = '';
  form.elements.password.required = !user;
  byId('password-hint').textContent = user ? 'Laisse vide pour conserver le mot de passe actuel.' : 'Au moins 6 caractères. À communiquer au nouvel utilisateur.';
  byId('user-heading').textContent = user ? `Modifier ${user.name}` : 'Nouveau profil';
  form.hidden = false;
  form.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

async function loadDashboard() {
  say('Chargement des profils et des tickets…');
  const [userData, ticketData] = await Promise.all([
    adminApi('/api/admin-users.js'),
    adminApi('/api/admin-tickets.js'),
  ]);
  users = userData.users || [];
  tickets = ticketData.tickets || [];
  renderUsers();
  renderTickets();
  say(`${users.length} profil${users.length === 1 ? '' : 's'} · ${tickets.length} ticket${tickets.length === 1 ? '' : 's'}`);
}

login.onsubmit = async event => {
  event.preventDefault();
  try {
    const session = await catalogRequest('/auth/v1/token?grant_type=password', {
      method: 'POST', body: JSON.stringify(Object.fromEntries(new FormData(login))),
    });
    if (session.user.app_metadata?.catalog_role !== 'admin') throw new Error('Ce compte ne possède pas de droits d’administration.');
    token = session.access_token;
    byId('entry').hidden = true;
    byId('desk').hidden = false;
    login.reset();
    byId('login-result').textContent = '';
    await loadDashboard();
  } catch (error) {
    const message = error.message || 'Connexion impossible.';
    byId('login-result').textContent = message;
    byId('login-result').dataset.error = 'true';
  }
};

document.querySelectorAll('.admin-tabs [data-panel]').forEach(button => {
  button.onclick = async () => {
    document.querySelectorAll('.admin-tabs [data-panel]').forEach(item => {
      item.removeAttribute('aria-current');
      byId('panel-' + item.dataset.panel).hidden = true;
    });
    button.setAttribute('aria-current', 'page');
    byId('panel-' + button.dataset.panel).hidden = false;
    if (button.dataset.panel === 'catalog' && !products.length) await loadCatalog();
  };
});

byId('new-ticket').onclick = () => {
  if (!users.length) {
    document.querySelector('[data-panel="users"]').click();
    say('Crée d’abord un profil utilisateur pour pouvoir lui attribuer un ticket.', true);
    openUserEditor();
    return;
  }
  openTicketEditor();
};
byId('new-user').onclick = () => openUserEditor();
document.querySelectorAll('[data-close]').forEach(button => {
  button.onclick = () => { byId(button.dataset.close).hidden = true; };
});

byId('ticket-editor').onsubmit = async event => {
  event.preventDefault();
  const form = event.currentTarget;
  const fields = Object.fromEntries(new FormData(form));
  try {
    const data = await adminApi('/api/admin-tickets.js', {
      method: 'POST',
      body: JSON.stringify({ ...fields, appointment_at: parisDateTimeToIso(fields.date, fields.time) }),
    });
    byId('ticket-editor').hidden = true;
    await loadDashboard();
    say(fields.id ? `Ticket ${data.ticket.number} modifié. Le profil le verra sur le site.` : `Ticket ${data.ticket.number} créé et attribué au profil.`, false);
  } catch (error) { say(error.message, true); }
};

byId('user-editor').onsubmit = async event => {
  event.preventDefault();
  const fields = Object.fromEntries(new FormData(event.currentTarget));
  const editing = Boolean(fields.id);
  if (!fields.password) delete fields.password;
  try {
    const data = await adminApi('/api/admin-users.js', {
      method: editing ? 'PATCH' : 'POST', body: JSON.stringify(fields),
    });
    byId('user-editor').hidden = true;
    await loadDashboard();
    say(editing ? `Profil ${data.user.name} modifié.` : `Profil ${data.user.name} créé. E-mail : ${data.user.email}.`);
  } catch (error) { say(error.message, true); }
};

byId('ticket-list').onclick = async event => {
  const button = event.target.closest('.bell-shortcut');
  if (!button) return;
  const ticket = tickets.find(item => item.id === button.dataset.ticketId);
  if (!ticket) return;
  const nextPhase = phases[(phases.indexOf(ticket.phase) + 1) % phases.length];
  button.disabled = true;
  try {
    await adminApi('/api/admin-tickets.js', {
      method: 'POST',
      body: JSON.stringify({ ...ticket, phase: nextPhase }),
    });
    await loadDashboard();
  } catch (error) { say(error.message, true); button.disabled = false; }
};

byId('logout').onclick = () => { token = ''; location.reload(); };

const editor = byId('editor');
function catalogDisplay() {
  const row = products.find(item => String(item.id) === selectedProduct);
  if (!row) return;
  for (const key of ['title', 'description', 'photo', 'ticket_number']) editor.elements[key].value = row[key] || '';
  byId('heading').textContent = row.title;
  catalogPreview();
}
function catalogPreview() {
  const fields = editor.elements;
  byId('previewTitle').textContent = fields.title.value;
  byId('previewDesc').textContent = fields.description.value;
  byId('previewTicket').textContent = 'Ticket de démo · ' + fields.ticket_number.value;
  const image = byId('picture');
  const url = fields.photo.value.trim();
  image.hidden = !url.startsWith('https://');
  if (!image.hidden && image.getAttribute('src') !== url) image.src = url;
}
function renderCatalog() {
  const query = byId('search').value.trim().toLowerCase();
  const list = byId('list');
  list.replaceChildren();
  const matches = products.filter(row => (row.title + ' ' + row.ticket_number).toLowerCase().includes(query));
  for (const row of matches) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = `${row.title} · Ticket ${row.ticket_number}`;
    button.setAttribute('aria-pressed', String(String(row.id) === selectedProduct));
    button.onclick = () => { selectedProduct = String(row.id); catalogDisplay(); renderCatalog(); };
    list.append(button);
  }
  if (!matches.length) list.textContent = 'Aucun produit trouvé.';
}
async function loadCatalog() {
  try {
    products = await catalogRequest('/rest/v1/demo_products?select=*&order=id', {}, token);
    if (products.length) selectedProduct = String(products[0].id);
    catalogDisplay(); renderCatalog();
  } catch (error) { say(error.message, true); }
}
editor.oninput = catalogPreview;
byId('search').oninput = renderCatalog;
editor.onsubmit = async event => {
  event.preventDefault();
  try {
    const updated = await catalogRequest('/rest/v1/demo_products?id=eq.' + encodeURIComponent(selectedProduct), {
      method: 'PATCH', headers: { Prefer: 'return=representation' },
      body: JSON.stringify(Object.fromEntries(new FormData(editor))),
    }, token);
    if (updated.length !== 1) throw new Error('Modification refusée.');
    Object.assign(products.find(row => String(row.id) === selectedProduct), updated[0]);
    catalogDisplay(); renderCatalog(); say('Fiche de démonstration enregistrée.');
  } catch (error) { say(error.message, true); }
};
