import { useParams, Link } from "react-router-dom";
import Header from "../components/header/Header";
import Footer from "../components/footer/Footer";
import ProductImageGallery from "../components/product/ProductImageGallery";
import ProductInfo from "../components/product/ProductInfo";
import ProductDescription from "../components/product/ProductDescription";
import ProductCarousel from "../components/content/ProductCarousel";
import { useProduct } from "@/hooks/useProducts";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";

const ProductDetail = () => {
  const { productId } = useParams();
  const { product, loading } = useProduct(productId || "");

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="pt-6 px-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 animate-pulse">
            <div className="aspect-square bg-muted" />
            <div className="space-y-4">
              <div className="h-4 bg-muted w-20" />
              <div className="h-8 bg-muted w-48" />
              <div className="h-6 bg-muted w-24" />
            </div>
          </div>
        </main>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="pt-6 px-6 text-center py-24">
          <h1 className="font-display text-2xl text-foreground mb-2">Product not found</h1>
          <p className="text-muted-foreground text-sm mb-6">This product may no longer be available.</p>
          <Link to="/category/shop" className="text-sm text-primary hover:underline">Browse all products</Link>
        </main>
        <Footer />
      </div>
    );
  }

  const categoryName = product.categories?.name || "Jewelry";
  const categorySlug = product.categories?.slug || "shop";
  const images = product.product_images?.sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0)).map(img => img.url) || [];
  if (images.length === 0) images.push("/placeholder.svg");

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="pt-6">
        <section className="w-full px-6">
          <div className="lg:hidden mb-6">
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

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-0">
            <ProductImageGallery images={images} productName={product.name} />
            <div className="lg:pl-12 mt-8 lg:mt-0 lg:sticky lg:top-6 lg:h-fit">
              <ProductInfo product={product} />
              <ProductDescription description={product.description} productId={product.id} material={product.material} dimensions={product.dimensions} weight={product.weight} />
            </div>
          </div>
        </section>

        <section className="w-full mt-16 lg:mt-24">
          <div className="mb-4 px-6">
            <h2 className="text-sm font-light text-foreground">You might also like</h2>
          </div>
          <ProductCarousel />
        </section>
      </main>
      <Footer />
    </div>
  );
};

export default ProductDetail;
