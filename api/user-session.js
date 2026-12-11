const { config, supabase } = require('../server/admin-context');
const { readProfileSession, clearProfileCookie } = require('../server/profile-session');

module.exports = async function userSession(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  try {
    const ctx = config();
    if (req.method === 'DELETE') {
      clearProfileCookie(res);
      return res.status(204).end();
    }
    if (req.method !== 'GET') {
      res.setHeader('Allow', 'GET, DELETE');
      return res.status(405).json({ error: 'Méthode non autorisée.' });
    }
    const session = readProfileSession(req, ctx.serviceKey);
    if (!session) return res.status(401).json({ error: 'Ouvre le lien personnel de ce profil.' });
    const profiles = await supabase(ctx, '/rest/v1/lb_profiles?id=eq.' + encodeURIComponent(session.uid) + '&select=id,email,name,phone,country');
    if (!profiles?.length) {
      clearProfileCookie(res);
      return res.status(401).json({ error: 'Profil introuvable.' });
    }
    return res.status(200).json({ user: profiles[0] });
  } catch {
    return res.status(503).json({ error: 'Profil temporairement indisponible.' });
  }
};

