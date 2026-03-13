
CREATE TABLE public.site_banners (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  subtitle text,
  description text,
  button_text text DEFAULT 'Shop Collection',
  button_link text DEFAULT '/category/shop',
  image_url text,
  is_active boolean DEFAULT true,
  sort_order integer DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE public.site_banners ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Banners are viewable by everyone" ON public.site_banners
  FOR SELECT TO public USING (true);

CREATE POLICY "Admins can manage banners" ON public.site_banners
  FOR ALL TO authenticated USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

-- Insert default hero banner
INSERT INTO public.site_banners (title, subtitle, description, button_text, button_link, is_active)
VALUES (
  'Jewelry That Speaks Your Soul',
  'Handcrafted in India',
  'Discover bold, timeless pieces crafted with love — from our studio in Kolkata to you.',
  'Shop Collection',
  '/category/shop',
  true
);
