const app = document.querySelector('#app');
let visitorPoll;
let profileLinkUser;
let profileLinkPromise;
const storageKey = 'quai-demo-ticket';
const logisticsReasons = ['Alimentaire', 'Non alimentaire', 'Mobilier et ameublement'];
const garageReasons = ['Réservation et/ou achat de billet sans bon de continuité', 'Paiement avec bon de continuité 1 à 2 pers.', 'Paiement avec bon de continuité 3 pers. et plus', 'My Capricorne : gestion de billet prime', 'Modification de billet', 'Demande d’informations'];
const reasons = [...logisticsReasons, ...garageReasons];
let garage = sessionStorage.getItem('garage') === 'true';
let rebooking = false;
const queues = [
  { name: 'Véhicule lourd (PL) +19 tonnes', description: 'Créneaux de livraison pour les poids lourds.', open: true },
  { name: 'Demo Mtag', description: 'File de démonstration.', open: false }
];
let reason = '';
let ticket = restoreTicket();
const loader = document.querySelector('#loading');
const loadingDuration = 1800;
let loadingTimer;

function restoreTicket() {
  try {
    const value = JSON.parse(localStorage.getItem(storageKey));
    if (value && reasons.includes(value.reason) && /^Q-\d{4}$/.test(value.code) &&
        /^\d{4}-\d{2}-\d{2}$/.test(value.date) && /^\d{2}:\d{2}$/.test(value.time) &&
        Number.isInteger(value.stage) && value.stage >= 0 && value.stage <= 6) return value;
  } catch { /* Storage is optional. */ }
  return null;
}

function saveTicket() {
  try {
    if (ticket) localStorage.setItem(storageKey, JSON.stringify(ticket));
    else localStorage.removeItem(storageKey);
  } catch { /* Keep this session usable without storage. */ }
}

function go(page) { location.hash = page; }

function visitorSession() {
  try { return JSON.parse(sessionStorage.getItem('lb-user-session') || 'null'); } catch { return null; }
}

async function loadProfileLinkUser() {
  if (profileLinkUser) return profileLinkUser;
  if (!profileLinkPromise) profileLinkPromise = fetch('/api/user-session.js', { credentials: 'same-origin', cache: 'no-store' })
    .then(async response => response.ok ? (await response.json()).user : null)
    .catch(() => null)
    .then(user => { profileLinkUser = user || null; return profileLinkUser; });
  return profileLinkPromise;
}

function escapeHTML(value) {
  return String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
}

function profileIcon(kind) {
  const icons = {
    user: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 12a4.2 4.2 0 1 0 0-8.4 4.2 4.2 0 0 0 0 8.4Zm-8 8.2c.5-4 3.4-6.1 8-6.1s7.5 2.1 8 6.1v.8H4v-.8Z"/></svg>',
    globe: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.4 2.4 3.4 5.4 3.4 9s-1 6.6-3.4 9c-2.4-2.4-3.4-5.4-3.4-9s1-6.6 3.4-9Z"/></svg>',
    phone: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m7.2 3.6 3 1.2 1 3-2 1.8a14 14 0 0 0 5.2 5.2l1.8-2 3 1 1.2 3c.3.8-.1 1.7-.9 2.1-1.4.7-3.1.7-4.7 0a18.5 18.5 0 0 1-8.7-8.7c-.7-1.6-.7-3.3 0-4.7.4-.8 1.3-1.2 2.1-.9Z"/></svg>',
    mail: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="1.5"/><path d="m4 7 8 6 8-6"/></svg>',
    flag: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3v18M6 4h13l-2.5 4L19 12H6"/></svg>',
  };
  return icons[kind];
}

function profileRow(icon, label, value, extraClass = '') {
  return '<div class="profile-row"><span class="profile-icon">' + profileIcon(icon) + '</span><span class="profile-label">' + label + '</span><span class="profile-value ' + extraClass + '">' + escapeHTML(value) + '</span></div>';
}

function drawProfile() {
  const user = visitorSession()?.user || profileLinkUser;
  if (!user) {
    app.innerHTML = '<section class="profile-login"><h1>Profil utilisateur</h1><p>Ouvre le lien personnel qui t’a été envoyé pour accéder à ce profil.</p></section>';
    return;
  }
  const isAlbaret = String(user.email || '').toLowerCase() === 'albaret@gmail.com';
  const name = user.name || (isAlbaret ? 'ALBARET' : '');
  const country = user.country || (isAlbaret ? '🇫🇷 +33' : '');
  const phone = user.phone || (isAlbaret ? '06 82 43 60 09' : '');
  app.innerHTML = '<section class="profile"><h1 class="profile-heading">Vos Informations</h1>' +
    profileRow('user', 'Nom', name) + profileRow('globe', 'Code Pays', country) +
    profileRow('phone', 'N° Téléphone', phone) + profileRow('mail', 'E-mail', user.email || '', 'profile-email') +
    '<h2 class="profile-heading profile-subheading">Préférence utilisateur</h2>' +
    '<div class="profile-row"><span class="profile-icon">' + profileIcon('flag') + '</span><span class="profile-label">Langue</span><span class="profile-value">Français <span class="profile-chevron">⌄</span></span></div>' +
    '<h2 class="profile-heading profile-subheading">À propos</h2>' +
    '<div class="profile-about"><a href="https://bit.ly/2XG1HGX">Conditions générales d\'utilisation</a><a href="https://www.lineberty.com/?open=privacy-policy">Politique de confidentialité</a><a href="https://www.lineberty.com/contact">Contactez-nous</a><a href="https://www.lineberty.com/">Notre site internet</a></div>' +
    '<div class="profile-social" aria-label="Réseaux sociaux"><span>f</span><span>◎</span><span>▶</span><span>in</span></div><p class="profile-version">V.2.0.2</p>' +
    '<button class="profile-logout" data-action="lb-logout">Se déconnecter</button><a class="profile-admin" href="#admin">Espace admin</a></section>';
}

function drawVisitorTickets(page, tickets) {
  const active = tickets.filter(ticket => ticket.status === 'active');
  const history = tickets.filter(ticket => ticket.status === 'history');
  const rows = page === 'historique' ? history : active;
  const phaseCopy = {
    blue: ['appointment', 'Vous avez un rendez-vous'],
    teal: ['near', 'Vous avez un rendez-vous'],
    green: ['call', 'C’est votre tour, rendez-vous…'],
    orange: ['hold', 'C’est votre tour, rendez-vous…'],
    valid: ['complete', 'Merci d’avoir utilisé notre service'],
  };
  const cards = rows.map(ticket => {
    let [bell, message] = phaseCopy[ticket.phase] || phaseCopy.blue;
    if (ticket.phase === 'valid' && ticket.validated_at && Date.now() - Date.parse(ticket.validated_at) < 1000) {
      bell = 'call';
      message = 'Passage en cours';
    }
    const appointment = new Date(ticket.appointment_at);
    const date = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'short', timeZone: 'Europe/Paris' }).format(appointment);
    const time = new Intl.DateTimeFormat('fr-FR', { timeStyle: 'short', timeZone: 'Europe/Paris' }).format(appointment);
    const cancelAction = page === 'tickets' && ticket.status === 'active' ? '<div class="lb-ticket-actions"><button class="lb-cancel-trigger" data-action="lb-cancel-open" data-ticket-id="' + escapeHTML(ticket.id) + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3m3 0-.8 13H6.8L6 7m4 3v7m4-7v7"/></svg><span>ANNULER</span></button></div><dialog class="lb-cancel-dialog"><h2>Annuler ce ticket ?</h2><div class="controls"><button class="secondary" data-action="lb-cancel-dismiss">Garder mon ticket</button><button class="action" data-action="lb-cancel-confirm" data-ticket-id="' + escapeHTML(ticket.id) + '">Confirmer l’annulation</button></div><p class="lb-cancel-error" role="alert"></p></dialog>' : '';
    const displayMessage = message === 'Vous avez un rendez-vous'
      ? 'Vous avez un<br>rendez-vous'
      : message === 'C’est votre tour, rendez-vous…' ? 'C’est votre tour,<br>rendez-vous…'
      : ticket.phase === 'valid' ? 'Merci d’avoir utilisé<br>notre service' : escapeHTML(message);
    const bellHtml = page === 'tickets' && ticket.status === 'active' && ticket.phase !== 'valid'
      ? '<button type="button" class="lb-bell-trigger" data-action="lb-validate-ticket" data-ticket-id="' + escapeHTML(ticket.id) + '" aria-label="Valider le ticket ' + escapeHTML(ticket.number) + '">' + bellPicture(bell) + '</button>'
      : bellPicture(bell);
    return '<article class="lb-live-card"><div class="lb-live-head lb-' + escapeHTML(ticket.phase) + '"><b>' + escapeHTML(ticket.place) + '</b><p>' + escapeHTML(ticket.queue) + '</p><div class="lb-live-separator"></div><div class="lb-live-call">' + bellHtml + '<span><span class="lb-live-message">' + displayMessage + '</span><strong>' + date + '<br>' + time + '</strong></span></div></div><div class="lb-live-number">Ticket N°<strong>' + escapeHTML(ticket.number) + '</strong></div>' + cancelAction + '</article>';
  }).join('');
  app.innerHTML = '<section class="ticket-view">' + (cards || '<div class="empty-ticket"><p>' + (page === 'tickets' ? 'Vous n’avez aucun ticket en cours.' : 'Votre historique est vide.') + '</p></div>') + '<p class="lb-sync sr-only" role="status">Mise à jour automatique</p></section>';
}

async function loadVisitorTickets(page) {
  const session = visitorSession();
  const linkedUser = session?.user || await loadProfileLinkUser();
  if (!linkedUser) {
    app.innerHTML = '<section class="panel"><h1>Mes tickets</h1><p>Ouvre le lien personnel de ton profil pour retrouver tes tickets.</p></section>';
    return;
  }
  const response = await fetch('/api/tickets.js', { credentials: 'same-origin', headers: session?.access_token ? { Authorization: 'Bearer ' + session.access_token } : {} });
  if (response.status === 401) {
    if (session?.access_token) sessionStorage.removeItem('lb-user-session');
    profileLinkUser = null;
    profileLinkPromise = null;
    app.innerHTML = '<section class="panel"><h1>Mes tickets</h1><p>La session a expiré. Ouvre à nouveau le lien personnel de ton profil.</p></section>';
    return;
  }
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Chargement des tickets impossible.');
  drawVisitorTickets(page, data.tickets || []);
  if (page === 'tickets' && location.hash === '#tickets' && !visitorPoll) {
    visitorPoll = window.setInterval(() => {
      if (location.hash !== '#tickets' || app.querySelector('.lb-cancel-dialog[open]')) return;
      loadVisitorTickets('tickets').catch(() => {});
    }, 2500);
  }
}

async function loadAdminTickets() {
  location.assign('/admin.html');
}

function dateValue() {
  const now = new Date();
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
  return now.toISOString().slice(0, 10);
}

function render(moveFocus = true) {
  const page = location.hash.slice(1) || 'home';
  if (page !== 'tickets' && visitorPoll) {
    window.clearInterval(visitorPoll);
    visitorPoll = null;
  }
  document.body.dataset.page = page;
  const ticketTabs = document.querySelector('#ticket-tabs');
  ticketTabs.hidden = !['tickets', 'historique'].includes(page);
  ticketTabs.querySelectorAll('a').forEach(link => {
    if (link.hash === '#' + page) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  document.querySelector('.back').href = '#' + ({ garage: 'lieux', parc: 'lieux', files: 'lieux', motif: garage ? 'garage' : 'files', creneau: 'motif', historique: 'tickets' }[page] || 'home');
  const navPage = page === 'historique' ? 'tickets' : ['home', 'garage', 'parc', 'files', 'motif', 'creneau'].includes(page) ? 'lieux' : page;
  document.querySelectorAll('nav a').forEach(link => {
    if (link.hash === '#' + navPage) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  document.querySelector('#page-title').textContent = ({
    lieux: 'Lieux', tickets: 'Mes tickets', historique: 'Mes tickets', profil: 'Profil'
  })[page] || 'Demo Logistique';

  if (page === 'garage' || page === 'files') {
    garage = page === 'garage';
    sessionStorage.setItem('garage', String(garage));
  }
  const locationName = garage ? 'Demo garage' : 'Demo Logistique';
  const queueName = garage ? 'RDV Camille' : queues[0].name;
  if (['garage','files','motif','creneau'].includes(page)) {
    document.querySelector('#page-title').textContent = ['motif','creneau'].includes(page) ? queueName : locationName;
  }
  if (page === 'home') {
    app.innerHTML = '<section class="landing"><h1>Lineberty</h1><p>La solution qui fait la queue à votre place !</p><a class="action" href="#lieux">Prendre un ticket</a></section>';
  } else if (page === 'lieux') {
    app.innerHTML = '<h1 class="sr-only">Lieux</h1><div class="places"><input id="place-search" type="search" placeholder="Rechercher un lieu" aria-label="Rechercher un lieu">' +
      [['Disneyland Paris','parc'],['Demo garage','garage'],['Demo Logistique','files']].map(([name,route]) => '<a href="#' + route + '" data-place="' + route + '">' + name + '<small>›</small></a>').join('') + '</div>';
  } else if (page === 'parc') {
    document.querySelector('#page-title').textContent = 'Disneyland Paris';
    app.innerHTML = '<section class="park"><h1>Parc Disneyland</h1>' + ['Produit Trading','Produit Collectible'].map((group,i) => '<details><summary>' + group + '</summary><p>' + (i ? 'Produit Collectible' : 'Pin Trading') + ' · Fermé</p><a href="https://web.lineberty.net/">Consulter les prochaines ouvertures</a></details>').join('') + '</section>';
    app.insertAdjacentHTML('beforeend','<a class="action" href="#exemple">Voir les tickets de démonstration Pin Trading</a>');
  } else if (page === 'exemple') {
    document.querySelector('#page-title').textContent = 'Mes tickets';
    document.querySelector('.back').href = '#parc';
    app.innerHTML = '<h1 class="sr-only">Exemple de réservation Pin Trading</h1><article class="demo-pass film-card"><div class="pass-top stage-0"><b>Disneyland Paris</b><p>Pin Trading 05/12</p><div class="pass-call">' + bellPicture('appointment') +
      '<span>Vous avez un rendez-vous<br><b>05/12/2026<br>09:27</b></span></div></div><div class="pass-number">Ticket de démonstration<strong>62</strong></div><button data-action="cancel-example">Annuler</button><dialog><h2>Annuler ce ticket de démonstration ?</h2><form method="dialog"><button>Conserver</button><button type="button" data-action="remove-example">Confirmer l’annulation</button></form></dialog></article>' +
      completedCard('Disneyland Paris','Pin Trading 28/11','128');
  } else if (page === 'profil') {
    drawProfile();
    if (!visitorSession()?.user && !profileLinkUser) loadProfileLinkUser().then(user => { if (user && location.hash === '#profil') drawProfile(); });
  } else if (page === 'tickets' || page === 'historique') {
    loadVisitorTickets(page).catch(() => { app.innerHTML = '<p role="alert">Impossible de charger les tickets. Réessaie.</p>'; });
  } else if (page === 'admin') {
    loadAdminTickets().catch(() => { app.innerHTML = '<p role="alert">Impossible de charger les tickets.</p>'; });
  } else if (page === 'tickets-old' || page === 'historique-old') {
    app.innerHTML = '<section class="ticket-view"><h1 class="sr-only">Mes tickets</h1><div class="ticket-tabs"><a href="#tickets"' +
      (page === 'tickets' ? ' aria-current="page"' : '') + '>En cours</a><a href="#historique"' +
      (page === 'historique' ? ' aria-current="page"' : '') + '>Historique</a></div>' +
      (page === 'tickets' && ticket ? ticketMarkup() : (page === 'historique' && historyMarkup()) || '<div class="empty-ticket"><img alt="" src="https://web.lineberty.net/assets/imgs/sleep.png"><p>' +
      (page === 'tickets' ? 'Vous n’avez actuellement aucun ticket en cours' : 'Votre historique est vide') + '</p></div>') + '</section>';
  } else if (page === 'motif' && !ticket) {
    app.innerHTML = '<section class="panel enter"><p class="eyebrow">Étape 1 sur 2</p><progress value="1" max="2" aria-label="Progression"></progress><h1>Choisissez votre motif de visite</h1><p>' + queueName + '</p><div class="stack">' +
      (garage ? garageReasons : logisticsReasons).map((name, i) => '<button class="secondary" data-reason="' + i + '">' + name + '</button>').join('') +
      '</div><a class="action secondary" href="#' + (garage ? 'garage' : 'files') + '">Retour aux files</a></section>';
  } else if (page === 'creneau' && reason && (!ticket || rebooking)) {
    const today = dateValue();
    app.innerHTML = '<section class="panel enter"><p class="eyebrow">Étape 2 sur 2</p><progress value="2" max="2" aria-label="Progression"></progress><h1>Je souhaite venir le</h1><p>' + reason + ' · ' + queueName + '</p>' +
      '<form id="booking"><div class="fields"><label>Date<input required name="date" type="date" min="' + today + '" value="' + today + '"></label><label>Heure<select name="time">' +
      ['08:30','10:00','11:30','13:30','15:30','16:30'].map(time => '<option>' + time + '</option>').join('') +
      '</select></label></div><div class="controls"><button>Prendre ce ticket</button><a class="action secondary" href="#motif">Retour</a></div></form></section>';
  } else {
    app.innerHTML = '<h1 class="sr-only">Demo Logistique</h1><div class="grid">' +
      (garage ? [{...queues[0], name: queueName}] : queues).map((queue, i) => '<article class="card enter"><div class="row"><h2>' + queue.name + '</h2><span class="status ' + (queue.open ? '' : 'closed') + '">' +
      (queue.open ? 'Ouverte' : 'Fermée') + '</span></div><div class="controls"><button class="secondary" data-info="' + i + '">Infos</button>' +
      (queue.open ? '<a class="action" href="' + (ticket ? '#tickets">Voir mon ticket' : '#motif">Prendre un ticket') + '</a>' : '<button disabled>Prendre un ticket</button>') + '</div></article>').join('') +
      '</div><dialog id="info"><h2></h2><p></p><form method="dialog"><button>Fermer</button></form></dialog>';
  }
  if (page === 'profil') {
    // The live profile layout is rendered directly above.
  }
  if (page === 'files') {
    const card = app.querySelectorAll('.card')[1];
    if (card) {
      card.querySelector('.status').textContent = 'En cours · relevé du test';
      card.querySelector('button:disabled').outerHTML = '<a class="action" href="#tickets">Voir le relevé A01</a>';
    }
  }
  applyCatalog(page);
  if (moveFocus) {
    const heading = app.querySelector('h1');
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
}

function readArchive() {
  try {
    return JSON.parse(localStorage.getItem('quai-history') || '[]').filter(row =>
      /^Q-[0-9]{4}$/.test(row.code) && reasons.includes(row.reason) &&
      ['Validé', 'Annulé'].includes(row.status));
  } catch { return []; }
}

function bellPicture(state) {
  const names = { appointment: 'sleep', near: 'happy', call: 'ring', hold: 'sleep', complete: 'happy' };
  const bell = names[state] || 'sleep';
  return '<picture class="filmed-bell"><source media="(prefers-reduced-motion: reduce)" srcset="/bell_' + bell + '.png"><img src="/bell_' + bell + '.gif" alt=""></picture>';
}

function completedCard(place, service, code) {
  const stored = Number(localStorage.getItem('rating-' + code));
  const rated = stored >= 1 && stored <= 5;
  return '<article class="demo-pass film-card"><div class="pass-top finished"><b>' + place + '</b><p>' + service + '</p><div class="pass-call">' + bellPicture('complete') +
    '<strong>Merci d’avoir utilisé notre service</strong></div></div><div class="pass-number">Ticket de démonstration<strong>' + code +
    '</strong></div><details class="rating"><summary>★ ' + (rated ? 'Votre note : ' + stored + '/5' : 'Notez votre expérience') +
    '</summary><div>' + [1,2,3,4,5].map(n => '<button data-rating="' + n + '" data-code="' + code + '" aria-label="' + n + ' sur 5">' + n + ' ★</button>').join('') + '</div></details></article>';
}

function historyMarkup() {
  return readArchive().map(row => row.status === 'Validé' ? completedCard(garageReasons.includes(row.reason) ? 'Demo garage' : 'Demo Logistique', garageReasons.includes(row.reason) ? 'RDV Camille' : row.reason, row.code) : '<article class="history-row"><strong>' +
    row.code + '</strong><span>' + row.reason + '</span><b class="' +
    (row.status === 'Validé' ? 'validated' : 'cancelled') + '">' + row.status + '</b></article>').join('');
}

function ticketMarkup() {
  const date = new Intl.DateTimeFormat('fr-FR', { dateStyle:'short' }).format(new Date(ticket.date + 'T12:00:00'));
  const states = [
    ['Réservé','Votre rendez-vous',date + ' à ' + ticket.time,'appointment'],
    ['Alerté','Bientôt votre tour','Votre passage approche','near'],
    ['Appelé','C’est votre tour','Présentez-vous à l’accueil','call'],
    ['En attente de passage','Votre tour a été appelé','Présentez-vous à l’accueil','hold'],
    ['En cours','Prise en charge','Votre passage est en cours',null],
    ['À confirmer','Confirmation attendue','Confirmez votre réservation',null],
    ['Absent','Passage manqué','Une validation manuelle reste possible',null]
  ];
  const [label,heading,timing,bell] = states[ticket.stage];
  const flow = [
    [[1,'Simuler l’alerte'],[5,'Demander confirmation']],
    [[2,'Simuler l’appel']],
    [[4,'Commencer la prise en charge'],[3,'Signaler une attente']],
    [[4,'Commencer la prise en charge'],[6,'Signaler une absence']],
    [], [[0,'Confirmer la réservation']], [[4,'Simuler la prise en charge manuelle']]
  ];
  return '<div class="demo-pass film-card"><div class="pass-top stage-' + ticket.stage + '"><small class="demo-label">DÉMONSTRATION</small><b>' + (ticket.garage ? 'Demo garage' : 'Demo Logistique') + '</b><p>' + (ticket.garage ? 'RDV Camille' : ticket.reason) + '</p><div class="pass-call">' + (bell ? bellPicture(bell) : '') + '<span>' + heading + '<br><b>' + timing + '</b></span></div></div><div class="pass-number">Ticket de démonstration<strong>' + ticket.code + '</strong>1 personne</div>' + ([0,1,5].includes(ticket.stage) ? '<button data-action="replan">Replanifier</button>' : '') + '</div><p id="ticket-status" role="status">État du ticket de démonstration · ' + label + '</p><div class="controls">' + flow[ticket.stage].map(([next,text]) => '<button data-next="' + next + '">' + text + '</button>').join('') + (ticket.stage === 4 ? '<button data-action="validate">Terminer le passage démo</button>' : '') +
    '<button class="secondary" data-action="cancel">Annuler le ticket</button></div><dialog id="cancel"><h2>Annuler ce ticket ?</h2><form method="dialog" class="controls"><button class="secondary" autofocus>Conserver</button><button type="button" data-action="confirm-cancel">Confirmer l’annulation</button></form></dialog>';
}

app.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  if (button.dataset.action === 'lb-validate-ticket') {
    const session = visitorSession();
    button.disabled = true;
    fetch('/api/tickets.js', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', ...(session?.access_token ? { Authorization: 'Bearer ' + session.access_token } : {}) },
      body: JSON.stringify({ id: button.dataset.ticketId, validate: true }),
    }).then(async response => {
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Validation impossible.');
      await loadVisitorTickets('tickets');
    }).catch(error => {
      button.disabled = false;
      const status = app.querySelector('.lb-sync');
      if (status) status.textContent = error.message;
    });
    return;
  }
  if (button.dataset.action === 'lb-logout') {
    sessionStorage.removeItem('lb-user-session');
    fetch('/api/user-session.js', { method: 'DELETE', credentials: 'same-origin', cache: 'no-store' }).catch(() => {});
    profileLinkUser = null;
    profileLinkPromise = null;
    if (visitorPoll) window.clearInterval(visitorPoll);
    visitorPoll = null;
    if (location.hash === '#profil') render();
    else loadVisitorTickets('tickets');
    return;
  }
  if (button.dataset.action === 'lb-cancel-open') {
    button.closest('.lb-live-card').querySelector('.lb-cancel-dialog').showModal();
    return;
  }
  if (button.dataset.action === 'lb-cancel-dismiss') {
    button.closest('.lb-cancel-dialog').close();
    return;
  }
  if (button.dataset.action === 'lb-cancel-confirm') {
    const session = visitorSession();
    const dialog = button.closest('.lb-cancel-dialog');
    const error = dialog.querySelector('.lb-cancel-error');
    button.disabled = true;
    fetch('/api/tickets.js', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', ...(session?.access_token ? { Authorization: 'Bearer ' + session.access_token } : {}) }, body: JSON.stringify({ id: button.dataset.ticketId, cancel: true }) })
      .then(async response => { const data = await response.json(); if (!response.ok) throw new Error(data.error || 'Annulation impossible.'); dialog.close(); await loadVisitorTickets('tickets'); })
      .catch(reason => { button.disabled = false; if (error) error.textContent = reason.message; });
    return;
  }
  if (button.dataset.action === 'cancel-example') button.parentElement.querySelector('dialog').showModal();
  if (button.dataset.action === 'remove-example') button.closest('article').remove();
  if (button.dataset.rating) {
    localStorage.setItem('rating-' + button.dataset.code, button.dataset.rating);
    const rating = button.closest('details');
    rating.querySelector('summary').textContent = '★ Votre note : ' + button.dataset.rating + '/5';
    rating.open = false;
  }
  if (button.dataset.reason !== undefined) {
    reason = (garage ? garageReasons : logisticsReasons)[Number(button.dataset.reason)];
    go('creneau');
  }
  if (button.dataset.info !== undefined) {
    const queue = queues[Number(button.dataset.info)];
    const dialog = document.querySelector('#info');
    dialog.querySelector('h2').textContent = garage ? 'RDV Camille' : queue.name;
    dialog.querySelector('p').textContent = queue.open ? queue.description : 'Cette file est fermée dans la démonstration.';
    dialog.showModal();
  }
  if (button.dataset.action === 'replan' && ticket) {
    garage = Boolean(ticket.garage);
    reason = ticket.reason;
    rebooking = true;
    go('creneau');
  }
  if (button.dataset.next !== undefined && ticket) {
    ticket.stage = Number(button.dataset.next);
    saveTicket();
    render(false);
    const status = document.querySelector('#ticket-status');
    status.tabIndex = -1;
    status.focus();
  }
  if (button.dataset.action === 'cancel') document.querySelector('#cancel').showModal();
  if (button.dataset.action === 'confirm-cancel' || button.dataset.action === 'validate') {
    const validated = button.dataset.action === 'validate';
    if (!ticket || (validated && ticket.stage !== 4)) return;
    if (validated) {
      button.disabled = true;
      const panel = app.querySelector('.film-card .pass-top');
      panel.className = 'pass-top finished';
      panel.querySelector('.pass-call').innerHTML = bellPicture('call') + '<strong>Passage en cours</strong>';
    }
    const row = { code: ticket.code, reason: ticket.reason, status: validated ? 'Validé' : 'Annulé' };
    try { localStorage.setItem('quai-history', JSON.stringify([row, ...readArchive()].slice(0, 100))); } catch {}

    ticket = null;
    saveTicket();
    if (validated) window.setTimeout(() => {
      if (location.hash === '#tickets') go('historique');
    }, 1000);
    else go('historique');
  }
});

app.addEventListener('submit', event => {
  if (event.target.id === 'lb-login') {
    event.preventDefault();
    const fields = new FormData(event.target);
    const error = document.querySelector('#lb-login-error');
    fetch('/api/connexion.js', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: fields.get('email'), password: fields.get('password') }) })
      .then(async response => { const data = await response.json(); if (!response.ok) throw new Error(data.error); sessionStorage.setItem('lb-user-session', JSON.stringify(data)); await loadVisitorTickets('tickets'); })
      .catch(reason => { if (error) error.textContent = reason.message; });
    return;
  }
  if (event.target.id !== 'booking') return;
  event.preventDefault();
  if ((ticket && !rebooking) || !reason) return;
  const fields = new FormData(event.target);
  ticket = { reason, garage, code: ticket?.code || 'Q-' + (1000 + Math.floor(Math.random() * 9000)),
    date: fields.get('date'), time: fields.get('time'), stage: 0 };
  rebooking = false;
  saveTicket();
  go('tickets');
});

function renderRoute() {
  clearTimeout(loadingTimer);
  app.inert = false;
  loader.hidden = true;
  const route = location.hash;
  if (route !== '#tickets' && route !== '#files' && route !== '#creneau' && route !== '#lieux') {
    render();
    return;
  }
  app.inert = true;
  loader.hidden = false;
  loadingTimer = setTimeout(() => {
    loader.hidden = true;
    app.inert = false;
    render();
  }, window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 120 : loadingDuration);
}

app.addEventListener('input', event => {
  if (event.target.id !== 'place-search') return;
  const query = event.target.value.trim().toLocaleLowerCase('fr');
  document.querySelectorAll('[data-place]').forEach(place => { place.hidden = !place.textContent.toLocaleLowerCase('fr').includes(query); });
});

window.addEventListener('hashchange', renderRoute);
let products = [];
function decorate(card, id) {
  const item = products.find(row => row.id === id);
  if (!card || !item) return;
  const title = card.querySelector('.pass-top p, h2');
  if (title) title.textContent = item.title;
  const number = card.querySelector('.pass-number strong');
  if (number) number.textContent = item.ticket_number;
  const info = document.createElement('div');
  if (item.photo && item.photo.startsWith('https://')) {
    const image = document.createElement('img');
    image.src = item.photo; image.alt = item.title; image.style.cssText = 'width:100%;max-height:200px;object-fit:contain'; info.append(image);
  }
  if (item.description) {const p = document.createElement('p'); p.textContent = item.description; info.append(p);}
  if (info.childElementCount) card.append(info);
}
function applyCatalog(page) {
  if (page === 'exemple') {
    const cards = app.querySelectorAll('.film-card'); decorate(cards[0],'pin-current'); decorate(cards[1],'pin-complete');
  } else if (page === 'tickets' && ticket) decorate(app.querySelector('.demo-pass'),ticket.garage ? 'garage' : 'logistics');
  else if (page === 'files' || page === 'garage') app.querySelectorAll('.card').forEach((card,i)=>decorate(card,garage ? 'garage' : i ? 'mtag' : 'logistics'));
}
render(false);

if (catalogConnection.url) catalogRequest('/rest/v1/demo_products?select=*').then(rows => {
  products = rows; applyCatalog(location.hash.slice(1));
}).catch(() => {});

