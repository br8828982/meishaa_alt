import { useState, useMemo, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import Header from "../components/header/Header";
import Footer from "../components/footer/Footer";
import { useProducts, getPrimaryImage, getHoverImage, ProductWithImages } from "@/hooks/useProducts";
import { useCart } from "@/contexts/CartContext";
import { ShoppingBag, SlidersHorizontal } from "lucide-react";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger,
} from "@/components/ui/sheet";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

const priceRanges = [
  { label: "Under ₹10,000", min: 0, max: 10000 },
  { label: "₹10,000 - ₹25,000", min: 10000, max: 25000 },
  { label: "₹25,000 - ₹50,000", min: 25000, max: 50000 },
  { label: "Over ₹50,000", min: 50000, max: Infinity },
];

// Materials fetched dynamically

const Category = () => {
  const { category } = useParams();
  const { products, loading } = useProducts({ categorySlug: category === "shop" ? undefined : category });
  const { addToCart } = useCart();
  const [sortBy, setSortBy] = useState("featured");
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [selectedPriceRanges, setSelectedPriceRanges] = useState<number[]>([]);
  const [selectedMaterials, setSelectedMaterials] = useState<string[]>([]);
  const [categories, setCategories] = useState<{ name: string; slug: string }[]>([]);
  const [materialOptions, setMaterialOptions] = useState<string[]>([]);
  const [filtersOpen, setFiltersOpen] = useState(false);

  useEffect(() => {
    const fetchCategories = async () => {
      const { data } = await supabase.from("categories").select("name, slug").order("sort_order");
      setCategories(data || []);
    };
    const fetchMaterials = async () => {
      const { data } = await supabase.from("products").select("material").eq("is_published", true);
      if (data) {
        const unique = [...new Set(data.map(p => p.material).filter(Boolean))] as string[];
        setMaterialOptions(unique.sort());
      }
    };
    fetchCategories();
    fetchMaterials();
  }, []);

  const toggleArrayItem = <T,>(arr: T[], item: T): T[] =>
    arr.includes(item) ? arr.filter(i => i !== item) : [...arr, item];

  const activeFilterCount = selectedCategories.length + selectedPriceRanges.length + selectedMaterials.length;

  const clearFilters = () => {
    setSelectedCategories([]);
    setSelectedPriceRanges([]);
    setSelectedMaterials([]);
  };

  const filteredAndSorted = useMemo(() => {
    let result = [...products];

    if (selectedCategories.length > 0) {
      result = result.filter(p => p.categories && selectedCategories.includes(p.categories.slug));
    }

    if (selectedPriceRanges.length > 0) {
      result = result.filter(p =>
        selectedPriceRanges.some(i => p.price >= priceRanges[i].min && p.price < priceRanges[i].max)
      );
    }

    if (selectedMaterials.length > 0) {
      result = result.filter(p =>
        p.material && selectedMaterials.some(m => p.material!.toLowerCase().includes(m.toLowerCase()))
      );
    }

    switch (sortBy) {
      case "price-low": result.sort((a, b) => a.price - b.price); break;
      case "price-high": result.sort((a, b) => b.price - a.price); break;
      case "newest": result.sort((a, b) => (b.is_new ? 1 : 0) - (a.is_new ? 1 : 0)); break;
      case "name": result.sort((a, b) => a.name.localeCompare(b.name)); break;
    }
    return result;
  }, [products, sortBy, selectedCategories, selectedPriceRanges, selectedMaterials]);

  const handleAddToCart = (product: ProductWithImages) => {
    addToCart({
      id: product.id,
      name: product.name,
      price: product.price,
      image: getPrimaryImage(product),
      category: product.categories?.name || "Jewelry",
    });
  };

  const categoryTitle = category === "shop" ? "All Jewelry" : (category ? category.charAt(0).toUpperCase() + category.slice(1) : "All Jewelry");

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="pt-6">
        {/* Header */}
        <div className="px-6 mb-6">
          <h1 className="font-display text-3xl md:text-4xl text-foreground">{categoryTitle}</h1>
          <p className="text-sm text-muted-foreground mt-1">{filteredAndSorted.length} products</p>
        </div>

        {/* Filter & Sort Bar */}
        <div className="px-6 mb-8 border-b border-border pb-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Sheet open={filtersOpen} onOpenChange={setFiltersOpen}>
                <SheetTrigger asChild>
                  <Button variant="outline" size="sm" className="rounded-none font-light gap-2">
                    <SlidersHorizontal className="h-4 w-4" />
                    Filters
                    {activeFilterCount > 0 && (
                      <span className="bg-primary text-primary-foreground text-[10px] w-5 h-5 rounded-full flex items-center justify-center">
                        {activeFilterCount}
                      </span>
                    )}
                  </Button>
                </SheetTrigger>
                <SheetContent side="left" className="w-80 bg-background flex flex-col">
                  <SheetHeader className="mb-6 border-b border-border pb-4 shrink-0">
                    <SheetTitle className="text-lg font-light">Filters</SheetTitle>
                  </SheetHeader>

                  <div className="space-y-8 overflow-y-auto flex-1 min-h-0">
                    {/* Category Filter */}
                    {(category === "shop" || !category) && (
                      <>
                        <div>
                          <h3 className="text-sm font-medium mb-4 text-foreground">Category</h3>
                          <div className="space-y-3">
                            {categories.map((cat) => (
                              <div key={cat.slug} className="flex items-center space-x-3">
                                <Checkbox
                                  id={`cat-${cat.slug}`}
                                  checked={selectedCategories.includes(cat.slug)}
                                  onCheckedChange={() => setSelectedCategories(toggleArrayItem(selectedCategories, cat.slug))}
                                  className="border-border data-[state=checked]:bg-primary data-[state=checked]:border-primary"
                                />
                                <Label htmlFor={`cat-${cat.slug}`} className="text-sm font-light text-foreground cursor-pointer">{cat.name}</Label>
                              </div>
                            ))}
                          </div>
                        </div>
                        <Separator />
                      </>
                    )}

                    {/* Price Filter */}
                    <div>
                      <h3 className="text-sm font-medium mb-4 text-foreground">Price</h3>
                      <div className="space-y-3">
                        {priceRanges.map((range, i) => (
                          <div key={range.label} className="flex items-center space-x-3">
                            <Checkbox
                              id={`price-${i}`}
                              checked={selectedPriceRanges.includes(i)}
                              onCheckedChange={() => setSelectedPriceRanges(toggleArrayItem(selectedPriceRanges, i))}
                              className="border-border data-[state=checked]:bg-primary data-[state=checked]:border-primary"
                            />
                            <Label htmlFor={`price-${i}`} className="text-sm font-light text-foreground cursor-pointer">{range.label}</Label>
                          </div>
                        ))}
                      </div>
                    </div>

                    <Separator />

                    {/* Material Filter */}
                    <div>
                      <h3 className="text-sm font-medium mb-4 text-foreground">Material</h3>
                      <div className="space-y-3">
                        {materialOptions.map((mat) => (
                          <div key={mat} className="flex items-center space-x-3">
                            <Checkbox
                              id={`mat-${mat}`}
                              checked={selectedMaterials.includes(mat)}
                              onCheckedChange={() => setSelectedMaterials(toggleArrayItem(selectedMaterials, mat))}
                              className="border-border data-[state=checked]:bg-primary data-[state=checked]:border-primary"
                            />
                            <Label htmlFor={`mat-${mat}`} className="text-sm font-light text-foreground cursor-pointer">{mat}</Label>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-3 pt-4 border-t border-border shrink-0">
                    <Button onClick={() => setFiltersOpen(false)} className="flex-1 rounded-none bg-primary text-primary-foreground hover:bg-primary-hover">
                      Apply
                    </Button>
                    <Button variant="outline" onClick={clearFilters} className="flex-1 rounded-none">
                      Clear All
                    </Button>
                  </div>
                </SheetContent>
              </Sheet>

              {/* Active filter tags */}
              {activeFilterCount > 0 && (
                <button onClick={clearFilters} className="text-xs text-muted-foreground hover:text-foreground underline">
                  Clear all filters
                </button>
              )}
            </div>

            <Select value={sortBy} onValueChange={setSortBy}>
              <SelectTrigger className="w-[180px] rounded-none border-border text-sm font-light">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="rounded-none">
                <SelectItem value="featured">Featured</SelectItem>
                <SelectItem value="price-low">Price: Low to High</SelectItem>
                <SelectItem value="price-high">Price: High to Low</SelectItem>
                <SelectItem value="newest">Newest First</SelectItem>
                <SelectItem value="name">Name A-Z</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Product Grid */}
        <section className="px-6 pb-16">
          {loading ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="animate-pulse">
                  <div className="aspect-square bg-muted" />
                  <div className="mt-3 h-4 bg-muted w-3/4" />
                  <div className="mt-2 h-4 bg-muted w-1/3" />
                </div>
              ))}
            </div>
          ) : filteredAndSorted.length === 0 ? (
            <div className="text-center py-24">
              <p className="text-muted-foreground">No products found. Try adjusting your filters.</p>
              {activeFilterCount > 0 && (
                <Button variant="outline" onClick={clearFilters} className="mt-4 rounded-none">Clear Filters</Button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
              {filteredAndSorted.map((product) => {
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
                        <img src={hoverImage} alt={product.name} className="absolute inset-0 w-full h-full object-cover opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                      )}
                      {product.is_new && (
                        <span className="absolute top-2 left-2 bg-primary text-primary-foreground text-[10px] tracking-[0.15em] uppercase px-2 py-1">New</span>
                      )}
                    </Link>
                    <div className="space-y-1.5">
                      <Link to={`/product/${product.slug}`}>
                        <h3 className="text-sm font-light text-foreground group-hover:text-primary transition-colors truncate">{product.name}</h3>
                      </Link>
                      {product.material && <p className="text-xs text-muted-foreground">{product.material}</p>}
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-primary">₹{product.price.toLocaleString("en-IN")}</span>
                        {product.compare_at_price && (
                          <span className="text-xs text-muted-foreground line-through">₹{product.compare_at_price.toLocaleString("en-IN")}</span>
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
      </main>
      <Footer />
    </div>
  );
};

export default Category;
