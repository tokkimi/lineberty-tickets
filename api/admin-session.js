const { config, clearSessionCookie, requireAdmin, respondError } = require('../server/admin-context');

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
    config();
    return res.status(200).json({ authenticated: true });
  } catch (error) {
    return respondError(res, error);
  }
};

