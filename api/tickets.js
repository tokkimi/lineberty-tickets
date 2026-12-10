const phases = new Set(['blue', 'teal', 'green', 'orange', 'valid']);

async function getUser(req) {
  const token = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  if (!token) return null;
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_ANON_KEY;
  const response = await fetch(new URL('/auth/v1/user', url), {
    headers: { apikey: key, Authorization: 'Bearer ' + token },
    signal: AbortSignal.timeout(8000),
  });
  return response.ok ? response.json() : null;
}

module.exports = async function tickets(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const url = process.env.SUPABASE_URL;
  const anonKey = process.env.SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_ANON_KEY;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;
  if (!url || !anonKey || !serviceKey) return res.status(503).json({ error: 'Service indisponible.' });
  let step = 'request';
  try {
    if (req.method === 'GET') {
      step = 'auth';
      const user = await getUser(req);
      step = 'query';
      const endpoint = new URL('/rest/v1/lb_tickets', url);
      const isAdmin = req.headers['x-admin-password'] === 'AdminL074';
      if (!user && !isAdmin) return res.status(401).json({ error: 'Connecte-toi pour voir tes tickets.' });
      endpoint.searchParams.set('select', 'id,number,place,queue,appointment_at,phase,status,validated_at');
      endpoint.searchParams.set('order', 'status.asc,appointment_at.asc');
      if (user && !isAdmin) endpoint.searchParams.set('owner_id', 'eq.' + user.id);
      const result = await fetch(endpoint, { headers: { apikey: serviceKey, Authorization: 'Bearer ' + serviceKey }, signal: AbortSignal.timeout(8000) });
      if (!result.ok) return res.status(503).json({ error: 'Lecture des tickets impossible.', upstream: result.status });
      return res.status(200).json({ tickets: await result.json() });
    }
    if (req.method === 'POST') {
      step = 'update';
      const { password, id, phase, status, cancel } = req.body || {};
      const isAdmin = password === 'AdminL074';
      const user = !isAdmin && cancel === true ? await getUser(req) : null;
      if (typeof id !== 'string' || !id || (isAdmin && ((phase && !phases.has(phase)) || (status && !['active', 'history'].includes(status)))) || (!isAdmin && (!user || cancel !== true || phase || status))) {
        return res.status(403).json({ error: 'Action refusée.' });
      }
      const endpoint = new URL('/rest/v1/lb_tickets', url);
      endpoint.search = new URLSearchParams({ id: 'eq.' + id });
      if (user && !isAdmin) endpoint.searchParams.set('owner_id', 'eq.' + user.id);
      const patch = {};
      if (phase) patch.phase = phase;
      if (status) patch.status = status;
      if (user && !isAdmin) patch.status = 'history';
      if (phase === 'valid') patch.validated_at = new Date().toISOString();
      patch.updated_at = new Date().toISOString();
      const result = await fetch(endpoint, {
        method: 'PATCH',
        headers: { apikey: serviceKey, Authorization: 'Bearer ' + serviceKey, 'Content-Type': 'application/json', Prefer: 'return=representation' },
        body: JSON.stringify(patch),
        signal: AbortSignal.timeout(8000),
      });
      if (!result.ok) return res.status(503).json({ error: 'Mise à jour du ticket impossible.', upstream: result.status });
      const tickets = await result.json();
      if (!tickets.length) return res.status(404).json({ error: 'Ticket introuvable.' });
      return res.status(200).json({ tickets });
    }
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ error: 'Méthode non autorisée.' });
  } catch (error) {
    return res.status(503).json({ error: 'Service temporairement indisponible.', step, reason: error.message });
  }
};
