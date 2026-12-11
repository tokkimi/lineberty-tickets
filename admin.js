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
let users = [];
let tickets = [];
let dashboardPoll = null;
const normalizeSearch = value => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('fr-FR').trim();

function say(message, error = false) {
  result.textContent = message;
  result.dataset.error = error ? 'true' : 'false';
}

async function adminApi(path, options = {}) {
  const response = await fetch(path, {
    ...options,
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers,
    },
    credentials: 'same-origin',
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
  const query = normalizeSearch(byId('ticket-search').value);
  const owners = new Map(users.map(user => [user.id, user]));
  const filtered = tickets.filter(ticket => {
    if (!query) return true;
    const owner = owners.get(ticket.owner_id);
    return normalizeSearch([
      ticket.number, ticket.place, ticket.queue, ticket.phase, ticket.status,
      owner?.name, owner?.email, owner?.phone, owner?.country,
    ].join(' ')).includes(query);
  });
  if (!filtered.length) {
    list.textContent = query || tickets.length
      ? 'Aucun ticket ni utilisateur ne correspond à cette recherche.'
      : 'Aucun ticket. Ajoute un ticket et associe-le à un profil.';
    return;
  }
  for (const ticket of filtered) {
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
  const query = normalizeSearch(byId('user-search').value);
  const filtered = users.filter(user => !query || normalizeSearch([
    user.name, user.email, user.phone, user.country,
  ].join(' ')).includes(query));
  if (!filtered.length) {
    list.textContent = users.length ? 'Aucun utilisateur ne correspond à cette recherche.' : 'Aucun profil utilisateur.';
    return;
  }
  for (const user of filtered) {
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
    const access = document.createElement('button');
    access.type = 'button';
    access.className = 'secondary edit-record user-access-link';
    access.dataset.userId = user.id;
    access.textContent = 'Copier le lien du profil';
    const edit = document.createElement('button');
    edit.type = 'button';
    edit.className = 'secondary edit-record';
    edit.textContent = 'Modifier';
    edit.onclick = () => openUserEditor(user);
    card.append(detail, access, edit);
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
  form.elements.auto_phase.checked = ticket ? ticket.auto_phase !== false : true;
  form.elements.phase.disabled = form.elements.auto_phase.checked;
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
  byId('user-heading').textContent = user ? `Modifier ${user.name}` : 'Nouveau profil';
  form.hidden = false;
  form.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

async function loadDashboard(quiet = false) {
  if (!quiet) say('Chargement des profils et des tickets…');
  const [userData, ticketData] = await Promise.all([
    adminApi('/api/admin-users.js'),
    adminApi('/api/admin-tickets.js'),
  ]);
  users = userData.users || [];
  tickets = ticketData.tickets || [];
  renderUsers();
  renderTickets();
  if (!quiet) say(`${users.length} profil${users.length === 1 ? '' : 's'} · ${tickets.length} ticket${tickets.length === 1 ? '' : 's'}`);
}

function startDashboardPolling() {
  if (dashboardPoll) window.clearInterval(dashboardPoll);
  dashboardPoll = window.setInterval(() => {
    if (byId('desk').hidden || !byId('ticket-editor').hidden || !byId('user-editor').hidden) return;
    loadDashboard(true).catch(() => {});
  }, 2500);
}

login.onsubmit = async event => {
  event.preventDefault();
  try {
    const response = await fetch('/api/admin-session.js', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin', cache: 'no-store',
      body: JSON.stringify(Object.fromEntries(new FormData(login))),
    });
    const session = await response.json();
    if (!response.ok) throw new Error(session.error || 'Mot de passe administrateur incorrect.');
    byId('entry').hidden = true;
    byId('desk').hidden = false;
    login.reset();
    byId('login-result').textContent = '';
    await loadDashboard();
    startDashboardPolling();
  } catch (error) {
    const message = error.message || 'Connexion impossible.';
    byId('login-result').textContent = message;
    byId('login-result').dataset.error = 'true';
  }
};

document.querySelectorAll('.admin-tabs [data-panel]').forEach(button => {
  button.onclick = () => {
    document.querySelectorAll('.admin-tabs [data-panel]').forEach(item => {
      item.removeAttribute('aria-current');
      byId('panel-' + item.dataset.panel).hidden = true;
    });
    button.setAttribute('aria-current', 'page');
    byId('panel-' + button.dataset.panel).hidden = false;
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
byId('ticket-search').addEventListener('input', renderTickets);
byId('user-search').addEventListener('input', renderUsers);
byId('ticket-editor').elements.auto_phase.addEventListener('change', event => {
  byId('ticket-editor').elements.phase.disabled = event.currentTarget.checked;
});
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
  try {
    const data = await adminApi('/api/admin-users.js', {
      method: editing ? 'PATCH' : 'POST', body: JSON.stringify(fields),
    });
    byId('user-editor').hidden = true;
    await loadDashboard();
    say(editing ? `Profil ${data.user.name} modifié.` : `Profil ${data.user.name} créé. Génère son lien d’accès dans la liste des profils.`);
  } catch (error) { say(error.message, true); }
};

byId('user-list').onclick = async event => {
  const button = event.target.closest('.user-access-link');
  if (!button) return;
  button.disabled = true;
  try {
    const data = await adminApi('/api/admin-user-link.js', { method: 'POST', body: JSON.stringify({ user_id: button.dataset.userId }) });
    const url = new URL(data.access_path, location.origin).href;
    try {
      await navigator.clipboard.writeText(url);
      say(`Lien d’accès copié pour ${users.find(user => user.id === button.dataset.userId)?.name || 'le profil'}. Garde-le confidentiel.`);
    } catch {
      window.prompt('Copie ce lien personnel et transmets-le à l’utilisateur :', url);
      say('Le nouveau lien personnel est affiché. Il remplace le lien précédent.');
    }
  } catch (error) { say(error.message, true); }
  finally { button.disabled = false; }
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
      body: JSON.stringify({ ...ticket, phase: nextPhase, auto_phase: false }),
    });
    await loadDashboard();
  } catch (error) { say(error.message, true); button.disabled = false; }
};

if (byId('logout')) byId('logout').onclick = async () => {
  try { await fetch('/api/admin-session.js', { method: 'DELETE', credentials: 'same-origin', cache: 'no-store' }); }
  finally { location.reload(); }
};

fetch('/api/admin-session.js', { credentials: 'same-origin', cache: 'no-store' }).then(async response => {
  if (!response.ok) return;
  byId('entry').hidden = true;
  byId('desk').hidden = false;
  await loadDashboard();
  startDashboardPolling();
}).catch(() => {});

