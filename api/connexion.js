module.exports = async function connexion(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Méthode non autorisée.' });
  }

  const { email, password } = req.body || {};
  if (typeof email !== 'string' || typeof password !== 'string' ||
      !email.trim() || !password || email.length > 254 || password.length > 1024) {
    return res.status(400).json({ error: 'Saisis ton e-mail et ton mot de passe.' });
  }

  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_ANON_KEY;
  if (!url || !key) {
    return res.status(503).json({ error: 'Connexion temporairement indisponible.' });
  }

  try {
    const response = await fetch(new URL('/auth/v1/token?grant_type=password', url), {
      method: 'POST',
      headers: { apikey: key, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: email.trim().toLowerCase(), password }),
      signal: AbortSignal.timeout(8000),
    });
    if (response.status === 400 || response.status === 401) {
      return res.status(401).json({ error: 'Identifiants incorrects ou compte non activé.' });
    }
    if (!response.ok) {
      return res.status(503).json({ error: 'Connexion temporairement indisponible.' });
    }
    const session = await response.json();
    let profile = {};
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;
    if (serviceKey) {
      try {
        const profileUrl = new URL('/rest/v1/lb_profiles', url);
        profileUrl.search = new URLSearchParams({ id: 'eq.' + session.user.id, select: 'name,phone,country' });
        const profileResponse = await fetch(profileUrl, { headers: { apikey: serviceKey, Authorization: 'Bearer ' + serviceKey }, signal: AbortSignal.timeout(5000) });
        if (profileResponse.ok) profile = (await profileResponse.json())[0] || {};
      } catch { /* Profile details are optional; sign-in must still succeed. */ }
    }
    return res.status(200).json({
      user: {
        id: session.user.id,
        email: session.user.email,
        name: profile.name || session.user.user_metadata?.name || '',
        phone: profile.phone || session.user.user_metadata?.phone || '',
        country: profile.country || session.user.user_metadata?.country || '',
      },
      access_token: session.access_token,
      refresh_token: session.refresh_token,
    });
  } catch {
    return res.status(503).json({ error: 'Connexion temporairement indisponible.' });
  }
};
