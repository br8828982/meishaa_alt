
CREATE TABLE public.site_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  setting_key text UNIQUE NOT NULL,
  setting_value text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Site settings are viewable by everyone" ON public.site_settings
  FOR SELECT TO public USING (true);

CREATE POLICY "Admins can manage site settings" ON public.site_settings
  FOR ALL TO authenticated USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

-- Insert default footer settings
INSERT INTO public.site_settings (setting_key, setting_value) VALUES
  ('footer_brand_description', 'Luxury jewelry crafted with soul — bold designs, timeless elegance.'),
  ('footer_address_line1', '350/4 Roy Bahadur Road'),
  ('footer_address_line2', 'Kolkata - 700053'),
  ('footer_phone', '+91 6289749563'),
  ('footer_email', 'hello@meishaa.com'),
  ('footer_copyright', '© 2026 Meishaa. All rights reserved.');
