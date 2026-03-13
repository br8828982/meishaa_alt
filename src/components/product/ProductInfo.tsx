import { useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/breadcrumb";
import { Minus, Plus } from "lucide-react";
import { useCart } from "@/contexts/CartContext";
import { getPrimaryImage, type ProductWithImages } from "@/hooks/useProducts";

interface ProductInfoProps {
  product: ProductWithImages;
}

const ProductInfo = ({ product }: ProductInfoProps) => {
  const [quantity, setQuantity] = useState(1);
  const { addToCart } = useCart();

  const categoryName = product.categories?.name || "Jewelry";
  const categorySlug = product.categories?.slug || "shop";
  const stock = product.stock_quantity;
  const isLowStock = stock > 0 && stock <= 5;

  const handleAddToCart = () => {
    addToCart({
      id: product.id,
      name: product.name,
      price: product.price,
      image: getPrimaryImage(product),
      category: categoryName,
    }, quantity);
    setQuantity(1);
  };

  return (
    <div className="space-y-6">
      <div className="hidden lg:block">
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem><BreadcrumbLink asChild><Link to="/">Home</Link></BreadcrumbLink></BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem><BreadcrumbLink asChild><Link to={`/category/${categorySlug}`}>{categoryName}</Link></BreadcrumbLink></BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem><BreadcrumbPage>{product.name}</BreadcrumbPage></BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </div>

      <div className="space-y-2">
        <div className="flex justify-between items-start">
          <div>
            <p className="text-sm font-light text-muted-foreground mb-1">{categoryName}</p>
            <h1 className="text-2xl md:text-3xl font-light text-foreground">{product.name}</h1>
          </div>
          <div className="text-right">
            <p className="text-xl font-light text-foreground">₹{product.price.toFixed(0)}</p>
            {product.compare_at_price && (
              <p className="text-sm text-muted-foreground line-through">₹{product.compare_at_price.toFixed(0)}</p>
            )}
          </div>
        </div>
      </div>

      {/* Stock indicator */}
      {stock <= 0 && (
        <p className="text-sm font-medium text-destructive">Out of Stock</p>
      )}
      {isLowStock && (
        <p className="text-sm font-medium text-orange-600">Only {stock} left in stock</p>
      )}

      <div className="space-y-4 py-4 border-b border-border">
        {product.material && (
          <div className="space-y-2">
            <h3 className="text-sm font-light text-foreground">Material</h3>
            <p className="text-sm font-light text-muted-foreground">{product.material}</p>
          </div>
        )}
        {product.dimensions && (
          <div className="space-y-2">
            <h3 className="text-sm font-light text-foreground">Dimensions</h3>
            <p className="text-sm font-light text-muted-foreground">{product.dimensions}</p>
          </div>
        )}
        {product.weight && (
          <div className="space-y-2">
            <h3 className="text-sm font-light text-foreground">Weight</h3>
            <p className="text-sm font-light text-muted-foreground">{product.weight}</p>
          </div>
        )}
      </div>

      <div className="space-y-4">
        <div className="flex items-center gap-4">
          <span className="text-sm font-light text-foreground">Quantity</span>
          <div className="flex items-center border border-border">
            <Button variant="ghost" size="sm" onClick={() => setQuantity(q => Math.max(1, q - 1))} className="h-10 w-10 p-0 hover:bg-transparent hover:opacity-50 rounded-none border-none">
              <Minus className="h-4 w-4" />
            </Button>
            <span className="h-10 flex items-center px-4 text-sm font-light min-w-12 justify-center border-l border-r border-border">{quantity}</span>
            <Button variant="ghost" size="sm" onClick={() => setQuantity(q => Math.min(stock, q + 1))} className="h-10 w-10 p-0 hover:bg-transparent hover:opacity-50 rounded-none border-none" disabled={quantity >= stock}>
              <Plus className="h-4 w-4" />
            </Button>
          </div>
          {stock > 0 && <span className="text-xs text-muted-foreground">{stock} available</span>}
        </div>

        <Button onClick={handleAddToCart} className="w-full h-12 font-light rounded-none" disabled={stock <= 0}>
          {stock <= 0 ? "Out of Stock" : "Add to Bag"}
        </Button>
      </div>
    </div>
  );
};

export default ProductInfo;
