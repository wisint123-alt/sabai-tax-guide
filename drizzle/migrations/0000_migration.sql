CREATE TABLE public.tax_records (
  user_id uuid PRIMARY KEY,
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.tax_records TO authenticated;
GRANT ALL ON public.tax_records TO service_role;
ALTER TABLE public.tax_records ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own select" ON public.tax_records FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "own insert" ON public.tax_records FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "own update" ON public.tax_records FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "own delete" ON public.tax_records FOR DELETE TO authenticated USING (auth.uid() = user_id);