# Lineberty

This repository contains the deployed static site, visitor tickets, ticket administration, Supabase API functions, and the original React screen sources.

## Deployment

The project deploys from the repository root on Vercel. Production environment variables are supplied by the connected Supabase integration. Required server variables include `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` (or `SUPABASE_ANON_KEY`), and `SUPABASE_SERVICE_ROLE_KEY` (or `SUPABASE_SECRET_KEY`).

## Visitor tickets

- `/tickets.html#tickets` displays a visitor's active tickets after Supabase sign-in.
- `/tickets.html#historique` displays ticket history.
- `/tickets.html#profil` links to ticket administration.
- `/api/connexion.js` authenticates a visitor with Supabase Auth.
- `/api/tickets.js` reads the authenticated visitor's tickets and accepts owner cancellation.
- `/admin.html` provides admin-only ticket and profile management. Its ticket editor can assign tickets, edit the number, place, queue text, appointment date/time, phase, and status. Date and time fields use Europe/Paris.
- `/api/admin-tickets.js` and `/api/admin-users.js` write those changes to the same live Supabase tables used by visitor profiles.
- Admin changes are reflected by visitor ticket polling (every 2.5 seconds). In the admin ticket list, tapping the bell preview silently advances the phase as a shortcut.

Admin access is checked against the existing admin Auth project and its `catalog_role=admin` claim. The server uses the configured service role only for database and Auth Admin API calls; it is never sent to the browser.

The ticket records live in the `public.lb_profiles` and `public.lb_tickets` tables. Row-level security limits visitor reads to their own profile and tickets. Admin updates run through the server function.

The SQL schema and initial ticket rows are in `data/lineberty-schema.sql`. Bell animation assets are the paired WebP and PNG files at the repository root.

## Original React sources

The `src/` tree keeps the contributed TanStack screens and ticket components. The Vercel deployment uses the root static pages and `api/` functions.
