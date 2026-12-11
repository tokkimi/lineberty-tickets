const { config, passwordMatches, setSessionCookie, clearSessionCookie, requireAdmin, respondError } = require('../server/admin-context');

module.exports = async function adminSession(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  try {
    if (req.method === 'GET') {
      await requireAdmin(req);
      return res.status(200).json({ authenticated: true });
    }
    if (req.method === 'DELETE') {
      clearSessionCookie(res);
      return res.status(204).end();
    }
    if (req.method !== 'POST') {
      res.setHeader('Allow', 'GET, POST, DELETE');
      return res.status(405).json({ error: 'Méthode non autorisée.' });
    }
    const ctx = config();
    if (!passwordMatches(req.body?.password, ctx.adminPassword)) return res.status(401).json({ error: 'Mot de passe administrateur incorrect.' });
    setSessionCookie(res, ctx.serviceKey);
    return res.status(200).json({ authenticated: true });
  } catch (error) {
    return respondError(res, error);
  }
};
