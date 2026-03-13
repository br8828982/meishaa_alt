import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

interface FooterSettings {
  footer_brand_description: string;
  footer_address_line1: string;
  footer_address_line2: string;
  footer_phone: string;
  footer_email: string;
  footer_copyright: string;
}

const defaultSettings: FooterSettings = {
  footer_brand_description: "Luxury jewelry crafted with soul — bold designs, timeless elegance.",
  footer_address_line1: "350/4 Roy Bahadur Road",
  footer_address_line2: "Kolkata - 700053",
  footer_phone: "+91 6289749563",
  footer_email: "hello@meishaa.com",
  footer_copyright: "© 2026 Meishaa. All rights reserved.",
};

interface NavCategory {
  id: string;
  name: string;
  slug: string;
}

const Footer = () => {
  const [settings, setSettings] = useState<FooterSettings>(defaultSettings);
  const [categories, setCategories] = useState<NavCategory[]>([]);

  useEffect(() => {
    const fetchData = async () => {
      const [settingsRes, catRes] = await Promise.all([
        supabase.from("site_settings").select("setting_key, setting_value"),
        supabase.from("categories").select("id, name, slug").order("sort_order").limit(5),
      ]);

      if (settingsRes.data) {
        const mapped = { ...defaultSettings };
        settingsRes.data.forEach((row: any) => {
          if (row.setting_key in mapped) {
            (mapped as any)[row.setting_key] = row.setting_value || (defaultSettings as any)[row.setting_key];
          }
        });
        setSettings(mapped);
      }
      if (catRes.data) setCategories(catRes.data);
    };
    fetchData();
  }, []);

  return (
    <footer className="w-full bg-secondary text-secondary-foreground pt-8 pb-2 px-6 border-t border-border mt-48">
      <div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 mb-8">
          {/* Brand */}
          <div>
            <span className="font-display text-xl tracking-[0.15em] text-foreground uppercase mb-4 block">
              Meishaa
            </span>
            <p className="text-sm font-light text-muted-foreground leading-relaxed max-w-md mb-6">
              {settings.footer_brand_description}
            </p>
            <div className="space-y-2 text-sm font-light text-muted-foreground">
              <div>
                <p className="font-normal text-foreground mb-1">Visit Us</p>
                <p>{settings.footer_address_line1}</p>
                <p>{settings.footer_address_line2}</p>
              </div>
              <div>
                <p className="font-normal text-foreground mb-1 mt-3">Contact</p>
                <p>{settings.footer_phone}</p>
                <p>{settings.footer_email}</p>
              </div>
            </div>
          </div>

          {/* Links */}
          <div className="grid grid-cols-2 gap-8">
            <div>
              <h4 className="text-sm font-normal text-foreground mb-4">Shop</h4>
              <ul className="space-y-2">
                <li><Link to="/category/shop" className="text-sm font-light text-muted-foreground hover:text-primary transition-colors">All Jewelry</Link></li>
                {categories.map(cat => (
                  <li key={cat.id}>
                    <Link to={`/category/${cat.slug}`} className="text-sm font-light text-muted-foreground hover:text-primary transition-colors">
                      {cat.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="text-sm font-normal text-foreground mb-4">Account</h4>
              <ul className="space-y-2">
                <li><Link to="/auth" className="text-sm font-light text-muted-foreground hover:text-primary transition-colors">Sign In</Link></li>
              </ul>
            </div>
          </div>
        </div>
      </div>

      <div className="border-t border-border -mx-6 px-6 pt-2">
        <p className="text-sm font-light text-muted-foreground mb-1 text-center">
          {settings.footer_copyright}
        </p>
      </div>
    </footer>
  );
};

export default Footer;
