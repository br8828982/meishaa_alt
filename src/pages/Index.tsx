import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import Header from "../components/header/Header";
import Footer from "../components/footer/Footer";
import { useProducts, getPrimaryImage, getHoverImage } from "@/hooks/useProducts";
import { useCart } from "@/contexts/CartContext";
import { ShoppingBag } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import heroModelFallback from "@/assets/hero-model.jpg";

interface HeroBanner {
  title: string;
  subtitle: string | null;
  description: string | null;
  button_text: string | null;
  button_link: string | null;
  image_url: string | null;
}

const Index = () => {
  const { products, loading } = useProducts();
  const { addToCart } = useCart();
  const [hero, setHero] = useState<HeroBanner | null>(null);

  useEffect(() => {
    const fetchHero = async () => {
      const { data } = await supabase
        .from("site_banners")
        .select("title, subtitle, description, button_text, button_link, image_url")
        .eq("is_active", true)
        .order("sort_order", { ascending: true })
        .limit(1)
        .maybeSingle();
      if (data) setHero(data);
    };
    fetchHero();
  }, []);

  const handleAddToCart = (product: any) => {
    const image = getPrimaryImage(product);
    addToCart({
      id: product.id,
      name: product.name,
      price: product.price,
      image,
      category: product.categories?.name || "Jewelry",
    });
  };

  const heroImage = hero?.image_url || heroModelFallback;
  const heroTitle = hero?.title || "Jewelry That Speaks Your Soul";
  const heroSubtitle = hero?.subtitle || "Handcrafted in India";
  const heroDescription = hero?.description || "Discover bold, timeless pieces crafted with love — from our studio in Kolkata to you.";
  const heroButtonText = hero?.button_text || "Shop Collection";
  const heroButtonLink = hero?.button_link || "/category/shop";

  return (
    <div className="min-h-screen bg-background">
      <Header />

      {/* Hero Section — Dynamic from DB */}
      <section className="relative w-full h-[70vh] md:h-[80vh] bg-charcoal overflow-hidden flex items-center">
        <div className="absolute inset-0 bg-gradient-to-r from-charcoal/95 via-charcoal/70 to-transparent z-10" />
        <img
          src={heroImage}
          alt="Meishaa luxury jewelry"
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        <div className="relative z-20 max-w-7xl mx-auto px-6 md:px-12 w-full">
          <p className="text-gold-light text-sm tracking-[0.3em] uppercase mb-4 font-sans">
            {heroSubtitle}
          </p>
          <h1 className="font-display text-4xl md:text-6xl lg:text-7xl text-white leading-tight mb-6">
            {heroTitle}
          </h1>
          <p className="text-white/70 text-base md:text-lg max-w-md mb-8 font-light">
            {heroDescription}
          </p>
          <Link
            to={heroButtonLink}
            className="inline-block bg-primary text-primary-foreground px-8 py-3.5 text-sm tracking-[0.15em] uppercase hover:bg-primary-hover transition-colors"
          >
            {heroButtonText}
          </Link>
        </div>
      </section>

      {/* Products Section */}
      <section className="max-w-7xl mx-auto px-6 py-16 md:py-24">
        <div className="text-center mb-12">
          <h2 className="font-display text-3xl md:text-4xl text-foreground mb-3">Our Collection</h2>
          <p className="text-muted-foreground font-light">Curated pieces for every occasion</p>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="animate-pulse">
                <div className="aspect-square bg-muted rounded-none" />
                <div className="mt-3 h-4 bg-muted w-3/4" />
                <div className="mt-2 h-4 bg-muted w-1/3" />
              </div>
            ))}
          </div>
        ) : products.length === 0 ? (
          <p className="text-center text-muted-foreground py-12">No products available yet. Check back soon!</p>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
            {products.map((product) => {
              const primaryImage = getPrimaryImage(product);
              const hoverImage = getHoverImage(product);

              return (
                <div key={product.id} className="group">
                  <Link to={`/product/${product.slug}`} className="block relative aspect-square overflow-hidden bg-muted mb-3">
                    <img
                      src={primaryImage}
                      alt={product.name}
                      className={`w-full h-full object-cover transition-opacity duration-500 ${hoverImage ? "group-hover:opacity-0" : ""}`}
                    />
                    {hoverImage && (
                      <img
                        src={hoverImage}
                        alt={product.name}
                        className="absolute inset-0 w-full h-full object-cover opacity-0 group-hover:opacity-100 transition-opacity duration-500"
                      />
                    )}
                    {product.is_new && (
                      <span className="absolute top-2 left-2 bg-primary text-primary-foreground text-[10px] tracking-[0.15em] uppercase px-2 py-1">
                        New
                      </span>
                    )}
                  </Link>

                  <div className="space-y-1.5">
                    <Link to={`/product/${product.slug}`}>
                      <h3 className="text-sm font-light text-foreground group-hover:text-primary transition-colors truncate">
                        {product.name}
                      </h3>
                    </Link>
                    {product.material && (
                      <p className="text-xs text-muted-foreground">{product.material}</p>
                    )}
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-primary">
                        ₹{product.price.toLocaleString("en-IN")}
                      </span>
                      {product.compare_at_price && (
                        <span className="text-xs text-muted-foreground line-through">
                          ₹{product.compare_at_price.toLocaleString("en-IN")}
                        </span>
                      )}
                    </div>

                    <button
                      onClick={() => handleAddToCart(product)}
                      className="mt-2 w-full flex items-center justify-center gap-2 bg-primary text-primary-foreground py-2.5 text-xs tracking-[0.1em] uppercase hover:bg-primary-hover transition-colors"
                    >
                      <ShoppingBag className="h-3.5 w-3.5" />
                      Add to Cart
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <Footer />
    </div>
  );
};

export default Index;
