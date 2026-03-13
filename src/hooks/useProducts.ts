import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export interface ProductWithImages {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  price: number;
  compare_at_price: number | null;
  category_id: string | null;
  material: string | null;
  dimensions: string | null;
  weight: string | null;
  is_new: boolean;
  is_featured: boolean;
  is_published: boolean;
  stock_quantity: number;
  categories: { name: string; slug: string } | null;
  product_images: { id: string; url: string; alt_text: string | null; is_primary: boolean | null; sort_order: number | null }[];
}

export const useProducts = (options?: { featured?: boolean; categorySlug?: string; limit?: number }) => {
  const [products, setProducts] = useState<ProductWithImages[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchProducts = async () => {
      let query = supabase
        .from("products")
        .select("*, categories(name, slug), product_images(*)")
        .eq("is_published", true)
        .order("sort_order", { ascending: true });

      if (options?.featured) query = query.eq("is_featured", true);
      if (options?.limit) query = query.limit(options.limit);

      const { data } = await query;
      
      let result = (data || []) as unknown as ProductWithImages[];
      
      // Filter by category slug client-side (simpler than join filter)
      if (options?.categorySlug && options.categorySlug !== "shop") {
        result = result.filter(p => p.categories?.slug === options.categorySlug);
      }

      setProducts(result);
      setLoading(false);
    };

    fetchProducts();
  }, [options?.featured, options?.categorySlug, options?.limit]);

  return { products, loading };
};

export const useProduct = (slug: string) => {
  const [product, setProduct] = useState<ProductWithImages | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchProduct = async () => {
      // Try by slug first, then by id
      let { data } = await supabase
        .from("products")
        .select("*, categories(name, slug), product_images(*)")
        .eq("slug", slug)
        .maybeSingle();

      if (!data) {
        const result = await supabase
          .from("products")
          .select("*, categories(name, slug), product_images(*)")
          .eq("id", slug)
          .maybeSingle();
        data = result.data;
      }

      setProduct(data as unknown as ProductWithImages | null);
      setLoading(false);
    };

    if (slug) fetchProduct();
  }, [slug]);

  return { product, loading };
};

export const getPrimaryImage = (product: ProductWithImages): string => {
  const primary = product.product_images?.find(img => img.is_primary);
  return primary?.url || product.product_images?.[0]?.url || "/placeholder.svg";
};

export const getHoverImage = (product: ProductWithImages): string | null => {
  const nonPrimary = product.product_images?.filter(img => !img.is_primary);
  return nonPrimary?.[0]?.url || null;
};
