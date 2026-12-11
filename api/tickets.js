const phases = new Set(['blue', 'teal', 'green', 'orange', 'valid']);
const statuses = new Set(['active', 'history']);
const { syncTicketPhases } = require('../server/ticket-phase');
const { readProfileSession } = require('../server/profile-session');

async function getUser(req) {
  const token = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_ANON_KEY;
  if (token && key) {
    const response = await fetch(new URL('/auth/v1/user', url), {
      headers: { apikey: key, Authorization: 'Bearer ' + token },
      signal: AbortSignal.timeout(8000),
    });
    if (response.ok) return response.json();
  }
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;
  const profileSession = serviceKey && readProfileSession(req, serviceKey);
  return profileSession ? { id: profileSession.uid, app_metadata: {} } : null;
}

module.exports = async function tickets(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const url = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;
  if (!url || !serviceKey) return res.status(503).json({ error: 'Service indisponible.' });
  try {
    const user = await getUser(req);
    const isAdmin = user?.app_metadata?.catalog_role === 'admin';
    if (!user) return res.status(401).json({ error: 'Connecte-toi pour voir tes tickets.' });

    if (req.method === 'GET') {
      const endpoint = new URL('/rest/v1/lb_tickets', url);
      endpoint.searchParams.set('select', 'id,number,place,queue,appointment_at,phase,status,auto_phase,validated_at');
      endpoint.searchParams.set('order', 'status.asc,appointment_at.asc');
      if (!isAdmin) endpoint.searchParams.set('owner_id', 'eq.' + user.id);
      const response = await fetch(endpoint, {
        headers: { apikey: serviceKey, Authorization: 'Bearer ' + serviceKey },
        signal: AbortSignal.timeout(8000),
      });
      if (!response.ok) return res.status(503).json({ error: 'Lecture des tickets impossible.' });
      const tickets = await syncTicketPhases(await response.json(), url, serviceKey);
      return res.status(200).json({ tickets });
    }

    if (req.method === 'POST') {
      const { id, phase, status, cancel, validate } = req.body || {};
      if (typeof id !== 'string' || !id || id.length > 80) return res.status(400).json({ error: 'Ticket invalide.' });
      if (isAdmin) {
        if ((phase && !phases.has(phase)) || (status && !statuses.has(status)) || (!phase && !status)) {
          return res.status(400).json({ error: 'Modification de ticket invalide.' });
        }
      } else if (validate === true) {
        if (cancel || phase || status) return res.status(403).json({ error: 'Action refusée.' });
      } else if (cancel !== true || phase || status) {
        return res.status(403).json({ error: 'Action refusée.' });
      }
      const endpoint = new URL('/rest/v1/lb_tickets', url);
      endpoint.searchParams.set('id', 'eq.' + id);
      if (!isAdmin) endpoint.searchParams.set('owner_id', 'eq.' + user.id);
      if (!isAdmin && validate === true) endpoint.searchParams.set('status', 'eq.active');
      const patch = { updated_at: new Date().toISOString() };
      if (!isAdmin && validate === true) {
        patch.phase = 'valid';
        patch.auto_phase = false;
        patch.validated_at = new Date().toISOString();
      } else if (phase) {
        patch.phase = phase;
        patch.auto_phase = false;
        patch.validated_at = phase === 'valid' ? new Date().toISOString() : null;
      }
      if (status) patch.status = status;
      if (!isAdmin && cancel === true) patch.status = 'history';
      const response = await fetch(endpoint, {
        method: 'PATCH',
        headers: { apikey: serviceKey, Authorization: 'Bearer ' + serviceKey, 'Content-Type': 'application/json', Prefer: 'return=representation' },
        body: JSON.stringify(patch),
        signal: AbortSignal.timeout(8000),
      });
      if (!response.ok) return res.status(503).json({ error: 'Mise à jour du ticket impossible.' });
      const changed = await response.json();
      if (!changed.length) return res.status(404).json({ error: 'Ticket introuvable.' });
      return res.status(200).json({ tickets: changed });
    }

    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ error: 'Méthode non autorisée.' });
  } catch {
    return res.status(503).json({ error: 'Service temporairement indisponible.' });
  }
};

