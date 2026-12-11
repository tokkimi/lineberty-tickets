const { createHash } = require('crypto');
const { config, supabase } = require('../server/admin-context');
const { setProfileCookie } = require('../server/profile-session');

module.exports = async function userAccess(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Referrer-Policy', 'no-referrer');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Méthode non autorisée.' });
  }
  const token = typeof req.body?.token === 'string' ? req.body.token : '';
  if (!/^[A-Za-z0-9_-]{40,50}$/.test(token)) return res.status(401).json({ error: 'Lien de profil invalide.' });
  try {
    const ctx = config();
    const hash = createHash('sha256').update(token).digest('hex');
    const profiles = await supabase(ctx, '/rest/v1/lb_profiles?select=id&profile_access_hash=eq.' + encodeURIComponent(hash));
    if (!profiles?.length) return res.status(401).json({ error: 'Lien de profil invalide ou remplacé.' });
    setProfileCookie(res, ctx.serviceKey, profiles[0].id);
    return res.status(200).json({ authenticated: true });
  } catch {
    return res.status(503).json({ error: 'Accès au profil temporairement indisponible.' });
  }
};

