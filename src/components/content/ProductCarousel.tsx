import {
  Carousel,
  CarouselContent,
  CarouselItem,
} from "@/components/ui/carousel";
import { Card, CardContent } from "@/components/ui/card";
import { Link } from "react-router-dom";
import { useProducts, getPrimaryImage, getHoverImage } from "@/hooks/useProducts";

const ProductCarousel = () => {
  const { products, loading } = useProducts({ limit: 8 });

  if (loading) {
    return (
      <section className="w-full mb-16 px-6">
        <div className="flex gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="flex-shrink-0 w-1/4 animate-pulse">
              <div className="aspect-square bg-muted mb-3" />
              <div className="h-3 bg-muted w-16 mb-2" />
              <div className="h-3 bg-muted w-24" />
            </div>
          ))}
        </div>
      </section>
    );
  }

  if (products.length === 0) return null;

  return (
    <section className="w-full mb-16 px-6">
      <Carousel opts={{ align: "start", loop: false }} className="w-full">
        <CarouselContent>
          {products.map((product) => {
            const primaryImage = getPrimaryImage(product);
            const hoverImage = getHoverImage(product);

            return (
              <CarouselItem key={product.id} className="basis-1/2 md:basis-1/3 lg:basis-1/4 pr-2 md:pr-4">
                <Link to={`/product/${product.slug}`}>
                  <Card className="border-none shadow-none bg-transparent group">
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
                          <div className="absolute top-2 left-2 px-2 py-1 text-xs font-medium text-foreground">NEW</div>
                        )}
                      </div>
                      <div className="space-y-1">
                        <p className="text-sm font-light text-foreground">{product.categories?.name || "Jewelry"}</p>
                        <div className="flex justify-between items-center">
                          <h3 className="text-sm font-medium text-foreground">{product.name}</h3>
                          <p className="text-sm font-light text-foreground">₹{product.price.toFixed(0)}</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              </CarouselItem>
            );
          })}
        </CarouselContent>
      </Carousel>
    </section>
  );
};

export default ProductCarousel;
