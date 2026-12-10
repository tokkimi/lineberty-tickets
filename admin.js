const login = document.querySelector('#login'), editor = document.querySelector('#editor');
const picker = {value:''}, result = document.querySelector('#result');
let token, rows;
function display() {
  const row = rows.find(row => row.id === picker.value);
  for (const key of ['title','description','photo','ticket_number']) editor.elements[key].value = row[key];
}
const byId = id => document.getElementById(id);
function preview() {
  const fields = editor.elements;
  byId('previewTitle').textContent = fields.title.value;
  byId('previewDesc').textContent = fields.description.value;
  byId('previewTicket').textContent = 'Ticket de démo · ' + fields.ticket_number.value;
  const image = byId('picture');
  const url = fields.photo.value.trim();
  image.hidden = !url.startsWith('https://');
  if (!image.hidden && image.getAttribute('src') !== url) image.src = url;
}
function list() {
  const query = byId('search').value.trim().toLowerCase();
  const matches = rows.filter(row => (row.title+' '+row.ticket_number).toLowerCase().includes(query));
  byId('count').textContent = rows.length + ' produits';
  byId('list').replaceChildren(...matches.map(row => {
    const button = document.createElement('button');
    button.textContent = row.title;
    const ticket = document.createElement('small');
    ticket.textContent = 'Ticket · ' + row.ticket_number;
    button.append(ticket);
    button.setAttribute('aria-pressed',row.id === picker.value);
    button.onclick = () => {
      const current = rows.find(item => item.id === picker.value);
      if (current && Object.entries(Object.fromEntries(new FormData(editor))).some(([key,value]) => current[key] !== value) && !confirm('Abandonner les modifications en cours ?')) return;
      choose(row);
    };
    return button;
  }));
  if (!matches.length) byId('list').textContent = 'Aucun produit trouvé.';
}
function choose(row) {
  picker.value = row.id;
  display();
  byId('heading').textContent = row.title;
  preview();
  list();
  result.textContent = '';
}
editor.oninput = preview;
byId('search').oninput = list;
login.onsubmit = async event => {
  event.preventDefault();
  try {
    const session = await catalogRequest('/auth/v1/token?grant_type=password', {method:'POST', body:JSON.stringify(Object.fromEntries(new FormData(login)))});
    if (session.user.app_metadata.catalog_role !== 'admin') throw new Error('Ce compte ne possède pas de droits d’administration.');
    token = session.access_token;
    rows = await catalogRequest('/rest/v1/demo_products?select=*&order=id');
    if (!rows.length) throw new Error('Le catalogue est vide.');
    choose(rows[0]); login.reset(); byId('entry').hidden = true; byId('desk').hidden = false;
  } catch(error) {result.textContent = error.message;}
};
editor.onsubmit = async event => {
  event.preventDefault();
  const id = picker.value;
  try {
    const updated = await catalogRequest('/rest/v1/demo_products?id=eq.' + encodeURIComponent(id), {
      method:'PATCH',headers:{Prefer:'return=representation'},body:JSON.stringify(Object.fromEntries(new FormData(editor)))
    },token);
    if (updated.length !== 1) throw new Error('Modification refusée.');
    Object.assign(rows.find(row => row.id === id),updated[0]);
    if (picker.value === id) byId('heading').textContent = updated[0].title;
    list();
    result.textContent = 'Modifications enregistrées.';
  } catch(error) {result.textContent = error.message;}
};
document.querySelector('#logout').onclick = () => location.reload();
