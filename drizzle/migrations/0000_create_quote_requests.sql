CREATE TABLE public.quote_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  name text NOT NULL,
  email text NOT NULL,
  phone text NOT NULL,
  property_type text,
  address text,
  diagnostics text,
  email_sent boolean NOT NULL DEFAULT false,
  details jsonb NOT NULL DEFAULT '{}'::jsonb
);
GRANT INSERT ON public.quote_requests TO anon, authenticated;
GRANT ALL ON public.quote_requests TO service_role;
ALTER TABLE public.quote_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Visitors can submit quote requests" ON public.quote_requests
  FOR INSERT TO anon, authenticated
  WITH CHECK (length(name) BETWEEN 2 AND 100 AND length(email) <= 255 AND length(phone) <= 30 AND pg_column_size(details) < 20000);