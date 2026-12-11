BEGIN;

CREATE TABLE IF NOT EXISTS public.lb_profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL UNIQUE,
  name text NOT NULL,
  phone text NOT NULL DEFAULT '',
  country text NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS public.lb_tickets (
  id text PRIMARY KEY,
  owner_id uuid NOT NULL REFERENCES public.lb_profiles(id) ON DELETE CASCADE,
  number text NOT NULL,
  place text NOT NULL,
  queue text NOT NULL,
  appointment_at timestamptz NOT NULL,
  phase text NOT NULL CHECK (phase IN ('blue', 'teal', 'green', 'orange', 'valid')),
  auto_phase boolean NOT NULL DEFAULT true,
  status text NOT NULL CHECK (status IN ('active', 'history')),
  validated_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.lb_tickets
  ADD COLUMN IF NOT EXISTS auto_phase boolean NOT NULL DEFAULT true;

ALTER TABLE public.lb_profiles
  ADD COLUMN IF NOT EXISTS profile_access_hash text;

WITH ranked_active AS (
  SELECT id, row_number() OVER (PARTITION BY owner_id ORDER BY updated_at DESC, appointment_at ASC, id) AS position
  FROM public.lb_tickets
  WHERE status = 'active'
)
UPDATE public.lb_tickets AS ticket
SET status = 'history'
FROM ranked_active
WHERE ticket.id = ranked_active.id AND ranked_active.position > 1;

CREATE UNIQUE INDEX IF NOT EXISTS lb_tickets_one_active_per_owner
  ON public.lb_tickets (owner_id)
  WHERE status = 'active';

ALTER TABLE public.lb_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lb_tickets ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON public.lb_profiles, public.lb_tickets TO authenticated;

CREATE POLICY lb_profile_self_read ON public.lb_profiles
  FOR SELECT TO authenticated USING (id = auth.uid());

CREATE POLICY lb_ticket_self_read ON public.lb_tickets
  FOR SELECT TO authenticated USING (owner_id = auth.uid());

INSERT INTO public.lb_profiles (id, email, name, phone, country)
VALUES ('ebdc03b7-130a-426c-a7d6-24e571042ff5', 'albaret@gmail.com', 'ALBARET', '06 82 43 60 09', '🇫🇷 +33')
ON CONFLICT (id) DO UPDATE SET email = EXCLUDED.email, name = EXCLUDED.name, phone = EXCLUDED.phone, country = EXCLUDED.country;

INSERT INTO public.lb_tickets (id, owner_id, number, place, queue, appointment_at, phase, status)
VALUES
  ('l074', 'ebdc03b7-130a-426c-a7d6-24e571042ff5', 'L074', 'Disneyland Paris', 'Pin Trading 11/12', '2026-12-11T09:30:00+01:00', 'blue', 'active'),
  ('t62', 'ebdc03b7-130a-426c-a7d6-24e571042ff5', '62', 'Disneyland Paris', 'Pin Trading 05/12', '2026-12-05T09:27:00+01:00', 'orange', 'history')
ON CONFLICT (id) DO UPDATE SET owner_id = EXCLUDED.owner_id, phase = EXCLUDED.phase, status = EXCLUDED.status;

DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.lb_tickets;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

COMMIT;

