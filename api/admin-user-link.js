const { randomBytes, createHash } = require('crypto');
const { requireAdmin, supabase, respondError, HttpError } = require('../server/admin-context');

module.exports = async function adminUserLink(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Referrer-Policy', 'no-referrer');
  try {
    const ctx = await requireAdmin(req);
    if (req.method !== 'POST') {
      res.setHeader('Allow', 'POST');
      return res.status(405).json({ error: 'Méthode non autorisée.' });
    }
    const userId = typeof req.body?.user_id === 'string' ? req.body.user_id : '';
    if (!/^[0-9a-f-]{36}$/i.test(userId)) throw new HttpError(400, 'Profil utilisateur invalide.');
    const profile = await supabase(ctx, '/rest/v1/lb_profiles?id=eq.' + encodeURIComponent(userId) + '&select=id');
    if (!profile?.length) throw new HttpError(404, 'Profil utilisateur introuvable.');
    const token = randomBytes(32).toString('base64url');
    const hash = createHash('sha256').update(token).digest('hex');
    const updated = await supabase(ctx, '/rest/v1/lb_profiles?id=eq.' + encodeURIComponent(userId), {
      method: 'PATCH',
      headers: { Prefer: 'return=representation' },
      body: JSON.stringify({ profile_access_hash: hash }),
    });
    if (!updated?.length) throw new HttpError(503, 'Le lien n’a pas pu être créé.');
    return res.status(200).json({ access_path: '/access.html#token=' + token });
  } catch (error) {
    return respondError(res, error);
  }
};

