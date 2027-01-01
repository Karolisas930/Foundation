DROP POLICY IF EXISTS help_select ON public.help_requests;
CREATE POLICY help_select ON public.help_requests
  FOR SELECT TO authenticated
  USING (
    owner_id = (select auth.uid())
    OR (select public.is_verified_contractor((select auth.uid())))
  );

CREATE INDEX IF NOT EXISTS help_requests_owner_idx
  ON public.help_requests (owner_id);

DROP POLICY IF EXISTS pending_projects_insert_anyone ON public.pending_projects;
CREATE POLICY pending_projects_insert_unclaimed ON public.pending_projects
  FOR INSERT TO anon, authenticated
  WITH CHECK (
    claimed_at IS NULL
    AND claimed_job_id IS NULL
    AND email = lower(btrim(email))
    AND email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
    AND char_length(title) BETWEEN 1 AND 200
    AND (description IS NULL OR char_length(description) <= 4000)
    AND (trade IS NULL OR char_length(trade) <= 200)
    AND (estimated_budget IS NULL OR estimated_budget > 0)
    AND (location_zip IS NULL OR char_length(location_zip) <= 20)
    AND (city IS NULL OR char_length(city) <= 120)
    AND (language IS NULL OR char_length(language) <= 40)
    AND (urgency IS NULL OR char_length(urgency) <= 40)
    AND cardinality(media_keys) <= 20
    AND NOT EXISTS (
      SELECT 1
      FROM unnest(media_keys) AS media_key
      WHERE char_length(media_key) > 200
    )
  );