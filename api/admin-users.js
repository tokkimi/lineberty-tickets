const { HttpError, requireAdmin, supabase, respondError } = require('../server/admin-context');

const clean = value => typeof value === 'string' ? value.trim() : '';
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

module.exports = async function adminUsers(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  try {
    const ctx = await requireAdmin(req);
    if (req.method === 'GET') {
      const users = await supabase(ctx, '/rest/v1/lb_profiles?select=id,email,name,phone,country&order=name.asc');
      return res.status(200).json({ users });
    }
    if (req.method !== 'POST' && req.method !== 'PATCH') {
      res.setHeader('Allow', 'GET, POST, PATCH');
      return res.status(405).json({ error: 'Méthode non autorisée.' });
    }
    const body = req.body || {};
    const id = clean(body.id);
    const name = clean(body.name);
    const email = clean(body.email).toLowerCase();
    const phone = clean(body.phone);
    const country = clean(body.country) || '🇫🇷 +33';
    const password = typeof body.password === 'string' ? body.password : '';
    if (!name || name.length > 120 || !emailPattern.test(email) || email.length > 254 || phone.length > 40 || country.length > 24) {
      throw new HttpError(400, 'Vérifie le nom, l’e-mail, le téléphone et le code pays.');
    }

    if (req.method === 'POST') {
      if (id) throw new HttpError(400, 'Un nouveau profil ne doit pas avoir d’identifiant.');
      if (password.length < 6 || password.length > 128) throw new HttpError(400, 'Le mot de passe doit contenir entre 6 et 128 caractères.');
      const authUser = await supabase(ctx, '/auth/v1/admin/users', {
        method: 'POST',
        body: JSON.stringify({
          email,
          password,
          email_confirm: true,
          user_metadata: { name, phone, country },
        }),
      });
      try {
        const profile = await supabase(ctx, '/rest/v1/lb_profiles', {
          method: 'POST',
          headers: { Prefer: 'return=representation' },
          body: JSON.stringify({ id: authUser.id, email, name, phone, country }),
        });
        return res.status(201).json({ user: profile?.[0] || { id: authUser.id, email, name, phone, country } });
      } catch (error) {
        await supabase(ctx, '/auth/v1/admin/users/' + encodeURIComponent(authUser.id), { method: 'DELETE' }).catch(() => {});
        throw error;
      }
    }

    if (!id || !/^[0-9a-f-]{36}$/i.test(id)) throw new HttpError(400, 'Profil invalide.');
    if (password && (password.length < 6 || password.length > 128)) throw new HttpError(400, 'Le mot de passe doit contenir entre 6 et 128 caractères.');
    const authUpdate = { email, user_metadata: { name, phone, country } };
    if (password) authUpdate.password = password;
    await supabase(ctx, '/auth/v1/admin/users/' + encodeURIComponent(id), { method: 'PUT', body: JSON.stringify(authUpdate) });
    const profile = await supabase(ctx, '/rest/v1/lb_profiles?id=eq.' + encodeURIComponent(id), {
      method: 'PATCH',
      headers: { Prefer: 'return=representation' },
      body: JSON.stringify({ email, name, phone, country }),
    });
    if (!profile?.length) throw new HttpError(404, 'Profil utilisateur introuvable.');
    return res.status(200).json({ user: profile[0] });
  } catch (error) {
    return respondError(res, error);
  }
};
