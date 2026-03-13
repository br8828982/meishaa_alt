import { Card, CardContent } from "@/components/ui/card";
import { Link } from "react-router-dom";
import { useProducts, getPrimaryImage, getHoverImage } from "@/hooks/useProducts";
import { useParams } from "react-router-dom";
import Pagination from "./Pagination";

const ProductGrid = () => {
  const { category } = useParams();
  const { products, loading } = useProducts({ categorySlug: category });

  if (loading) {
    return (
      <section className="w-full px-6 mb-16">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="animate-pulse">
              <div className="aspect-square bg-muted mb-3" />
              <div className="h-3 bg-muted w-16 mb-2" />
              <div className="h-3 bg-muted w-24" />
            </div>
          ))}
        </div>
      </section>
    );
  }

  if (products.length === 0) {
    return (
      <section className="w-full px-6 mb-16">
        <div className="text-center py-24">
          <p className="text-muted-foreground text-sm">No products found. Check back soon!</p>
        </div>
      </section>
    );
  }

  return (
    <section className="w-full px-6 mb-16">
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
        {products.map((product) => {
          const primaryImage = getPrimaryImage(product);
          const hoverImage = getHoverImage(product);

          return (
            <Link key={product.id} to={`/product/${product.slug}`}>
              <Card className="border-none shadow-none bg-transparent group cursor-pointer">
                <CardContent className="p-0">
                  <div className="aspect-square mb-3 overflow-hidden bg-muted/10 relative">
                    <img
                      src={primaryImage}
                      alt={product.name}
                      className={`w-full h-full object-cover transition-all duration-300 ${hoverImage ? "group-hover:opacity-0" : ""}`}
                    />
                    {hoverImage && (
                      <img
                        src={hoverImage}
                        alt={`${product.name} alternate`}
                        className="absolute inset-0 w-full h-full object-cover transition-all duration-300 opacity-0 group-hover:opacity-100"
                      />
                    )}
                    <div className="absolute inset-0 bg-black/[0.03]" />
                    {product.is_new && (
                      <div className="absolute top-2 left-2 px-2 py-1 text-xs font-medium text-foreground">
                        NEW
                      </div>
                    )}
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-light text-foreground">
                      {product.categories?.name || "Jewelry"}
                    </p>
                    <div className="flex justify-between items-center">
                      <h3 className="text-sm font-medium text-foreground">{product.name}</h3>
                      <p className="text-sm font-light text-foreground">₹{product.price.toFixed(0)}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>
      {products.length > 24 && <Pagination />}
    </section>
  );
};

export default ProductGrid;
