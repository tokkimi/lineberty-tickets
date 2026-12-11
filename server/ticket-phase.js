const minute = 60_000;

function phaseAt(appointmentAt, now = Date.now()) {
  const appointment = Date.parse(appointmentAt);
  if (!Number.isFinite(appointment)) return 'blue';
  const remaining = appointment - now;
  if (remaining > 15 * minute) return 'blue';
  if (remaining > 5 * minute) return 'teal';
  if (remaining > -5 * minute) return 'green';
  return 'orange';
}

async function syncTicketPhases(tickets, url, serviceKey) {
  const now = Date.now();
  const current = tickets.slice();
  for (let index = 0; index < current.length; index += 1) {
    const ticket = current[index];
    if (ticket.status === 'active' && ticket.validated_at && now - Date.parse(ticket.validated_at) >= 24 * 60 * minute) {
      const endpoint = new URL('/rest/v1/lb_tickets', url);
      endpoint.search = new URLSearchParams({ id: 'eq.' + ticket.id, status: 'eq.active' });
      const response = await fetch(endpoint, {
        method: 'PATCH',
        headers: { apikey: serviceKey, Authorization: 'Bearer ' + serviceKey, 'Content-Type': 'application/json', Prefer: 'return=representation' },
        body: JSON.stringify({ status: 'history', updated_at: new Date(now).toISOString() }),
        signal: AbortSignal.timeout(8000),
      });
      if (!response.ok) throw new Error('L’archivage du ticket validé a échoué.');
      const updated = await response.json();
      if (updated.length) current[index] = updated[0];
      continue;
    }
    if (ticket.status !== 'active' || ticket.phase === 'valid' || ticket.auto_phase === false) continue;
    const phase = phaseAt(ticket.appointment_at, now);
    if (phase === ticket.phase) continue;
    const endpoint = new URL('/rest/v1/lb_tickets', url);
    endpoint.search = new URLSearchParams({ id: 'eq.' + ticket.id, status: 'eq.active', auto_phase: 'eq.true' });
    const response = await fetch(endpoint, {
      method: 'PATCH',
      headers: { apikey: serviceKey, Authorization: 'Bearer ' + serviceKey, 'Content-Type': 'application/json', Prefer: 'return=representation' },
      body: JSON.stringify({ phase, updated_at: new Date(now).toISOString() }),
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) throw new Error('La synchronisation de l’animation du ticket a échoué.');
    const updated = await response.json();
    if (updated.length) current[index] = updated[0];
  }
  return current;
}

module.exports = { phaseAt, syncTicketPhases };
