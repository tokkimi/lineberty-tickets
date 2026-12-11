const { HttpError, requireAdmin, supabase, respondError } = require('../server/admin-context');
const { randomUUID } = require('crypto');
const { phaseAt, syncTicketPhases } = require('../server/ticket-phase');

const phases = new Set(['blue', 'teal', 'green', 'orange', 'valid']);
const statuses = new Set(['active', 'history']);
const clean = value => typeof value === 'string' ? value.trim() : '';

module.exports = async function adminTickets(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  try {
    const ctx = await requireAdmin(req);
    if (req.method === 'GET') {
      const tickets = await supabase(ctx, '/rest/v1/lb_tickets?select=id,owner_id,number,place,queue,appointment_at,phase,status,auto_phase,validated_at,updated_at&order=appointment_at.desc');
      return res.status(200).json({ tickets: await syncTicketPhases(tickets, ctx.url, ctx.serviceKey) });
    }
    if (req.method !== 'POST') {
      res.setHeader('Allow', 'GET, POST');
      return res.status(405).json({ error: 'Méthode non autorisée.' });
    }

    const body = req.body || {};
    const id = clean(body.id);
    const ownerId = clean(body.owner_id);
    const number = clean(body.number);
    const place = clean(body.place);
    const queue = clean(body.queue);
    const phase = clean(body.phase);
    const autoPhase = body.auto_phase === true || body.auto_phase === 'true' || body.auto_phase === 'on';
    const status = clean(body.status);
    const appointmentAt = typeof body.appointment_at === 'string' ? new Date(body.appointment_at) : null;
    if (!ownerId || !/^[0-9a-f-]{36}$/i.test(ownerId)) throw new HttpError(400, 'Choisis un profil utilisateur.');
    if (id && id.length > 80) throw new HttpError(400, 'Identifiant de ticket invalide.');
    if (!number || number.length > 16 || !place || place.length > 120 || !queue || queue.length > 160) {
      throw new HttpError(400, 'Complète le numéro, le lieu et le texte du ticket.');
    }
    if ((!autoPhase && !phases.has(phase)) || !statuses.has(status)) throw new HttpError(400, 'État de ticket invalide.');
    if (!appointmentAt || Number.isNaN(appointmentAt.valueOf())) throw new HttpError(400, 'Date et heure invalides.');

    const owner = await supabase(ctx, '/rest/v1/lb_profiles?id=eq.' + encodeURIComponent(ownerId) + '&select=id');
    if (!owner?.length) throw new HttpError(400, 'Ce profil utilisateur n’existe plus.');
    if (id) {
      const existing = await supabase(ctx, '/rest/v1/lb_tickets?id=eq.' + encodeURIComponent(id) + '&select=id');
      if (!existing?.length) throw new HttpError(404, 'Ticket introuvable.');
    }

    const now = new Date().toISOString();
    const targetId = id || 'lb-' + randomUUID();
    let resolvedPhase = phase;
    if (autoPhase) resolvedPhase = phaseAt(appointmentAt.toISOString());
    if (!phases.has(resolvedPhase) || !statuses.has(status)) throw new HttpError(400, 'État de ticket invalide.');
    const payload = {
      owner_id: ownerId,
      number,
      place,
      queue,
      appointment_at: appointmentAt.toISOString(),
      phase: resolvedPhase,
      auto_phase: autoPhase,
      status,
      updated_at: now,
    };
    if (resolvedPhase === 'valid') {
      if (id) {
        const existing = await supabase(ctx, '/rest/v1/lb_tickets?id=eq.' + encodeURIComponent(id) + '&select=phase,validated_at');
        if (!existing?.length) throw new HttpError(404, 'Ticket introuvable.');
        payload.validated_at = existing[0].phase === 'valid' && existing[0].validated_at ? existing[0].validated_at : now;
      } else payload.validated_at = now;
    } else payload.validated_at = null;

    if (status === 'active') {
      await supabase(ctx, '/rest/v1/lb_tickets?owner_id=eq.' + encodeURIComponent(ownerId) + '&status=eq.active&id=neq.' + encodeURIComponent(targetId), {
        method: 'PATCH',
        headers: { Prefer: 'return=minimal' },
        body: JSON.stringify({ status: 'history', updated_at: now }),
      });
    }

    if (id) {
      const updated = await supabase(ctx, '/rest/v1/lb_tickets?id=eq.' + encodeURIComponent(id), {
        method: 'PATCH',
        headers: { Prefer: 'return=representation' },
        body: JSON.stringify(payload),
      });
      if (!updated?.length) throw new HttpError(404, 'Ticket introuvable.');
      return res.status(200).json({ ticket: updated[0] });
    }

    payload.id = targetId;
    const created = await supabase(ctx, '/rest/v1/lb_tickets', {
      method: 'POST',
      headers: { Prefer: 'return=representation' },
      body: JSON.stringify(payload),
    });
    if (!created?.length) throw new HttpError(503, 'Le ticket n’a pas pu être créé.');
    return res.status(201).json({ ticket: created[0] });
  } catch (error) {
    return respondError(res, error);
  }
};

