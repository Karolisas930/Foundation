-- Run once in Supabase SQL Editor. Additive and safe to re-run.
ALTER TABLE public.jobs ADD COLUMN IF NOT EXISTS country text NOT NULL DEFAULT 'DE';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS country text DEFAULT 'DE';
CREATE INDEX IF NOT EXISTS jobs_country_status_idx ON public.jobs (country, status);
CREATE INDEX IF NOT EXISTS profiles_country_idx ON public.profiles (country);
