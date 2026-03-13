import { useState, useEffect, useRef, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import ShoppingBag from "./ShoppingBag";
import { useCart } from "@/contexts/CartContext";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { User, Package, MapPin, LogOut, Shield } from "lucide-react";

interface SearchResult {
  id: string;
  name: string;
  slug: string;
  price: number;
  material: string | null;
  category_name: string | null;
  image_url: string | null;
}

interface NavCategory {
  name: string;
  slug: string;
}

const Navigation = () => {
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const { cartItems, updateQuantity, totalItems, isShoppingBagOpen, setIsShoppingBagOpen } = useCart();
  const { user, isAdmin, signOut } = useAuth();
  const navigate = useNavigate();

  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const searchTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [categories, setCategories] = useState<NavCategory[]>([]);

  // Fetch categories dynamically
  useEffect(() => {
    const fetchCategories = async () => {
      const { data } = await supabase
        .from("categories")
        .select("name, slug")
        .order("sort_order", { ascending: true });
      setCategories(data || []);
    };
    fetchCategories();
  }, []);

  // Build nav items: "Shop All" + dynamic categories
  const navItems = [
    { name: "Shop All", href: "/category/shop" },
    ...categories.map(c => ({ name: c.name, href: `/category/${c.slug}` })),
  ];

  // Popular searches based on actual categories
  const popularSearches = categories.length > 0
    ? categories.slice(0, 4).map(c => c.name)
    : ["Jewelry"];

  const handleSearch = useCallback(async (query: string) => {
    if (!query.trim()) {
      setSearchResults([]);
      setIsSearching(false);
      return;
    }
    setIsSearching(true);
    const { data } = await supabase
      .from("products")
      .select("id, name, slug, price, material, category_id, categories(name), product_images(url, is_primary)")
      .eq("is_published", true)
      .ilike("name", `%${query}%`)
      .limit(8);

    const results: SearchResult[] = (data || []).map((p: any) => ({
      id: p.id,
      name: p.name,
      slug: p.slug,
      price: p.price,
      material: p.material,
      category_name: p.categories?.name || null,
      image_url: p.product_images?.find((img: any) => img.is_primary)?.url || p.product_images?.[0]?.url || null,
    }));
    setSearchResults(results);
    setIsSearching(false);
  }, []);

  const onSearchInput = (value: string) => {
    setSearchQuery(value);
    if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
    searchTimeoutRef.current = setTimeout(() => handleSearch(value), 300);
  };

  const handlePopularSearch = (term: string) => {
    setSearchQuery(term);
    handleSearch(term);
  };

  const closeSearch = () => {
    setIsSearchOpen(false);
    setSearchQuery("");
    setSearchResults([]);
  };

  const handleSignOut = async () => {
    await signOut();
    navigate("/");
  };

  const userInitial = user?.user_metadata?.display_name
    ? user.user_metadata.display_name.charAt(0).toUpperCase()
    : user?.email?.charAt(0).toUpperCase() || "?";

  const userName = user?.user_metadata?.display_name || user?.email?.split("@")[0] || "";

  const AccountIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" className="w-5 h-5">
      <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.501 20.118a7.5 7.5 0 0 1 14.998 0A17.933 17.933 0 0 1 12 21.75c-2.676 0-5.216-.584-7.499-1.632Z" />
    </svg>
  );

  const SearchIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" className="w-5 h-5">
      <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z" />
    </svg>
  );

  const BagIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" className="w-5 h-5">
      <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 10.5V6a3.75 3.75 0 1 0-7.5 0v4.5m11.356-1.993 1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 0 1-1.12-1.243l1.264-12A1.125 1.125 0 0 1 5.513 7.5h12.974c.576 0 1.059.435 1.119 1.007ZM8.625 10.5a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm7.5 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Z" />
    </svg>
  );

  const UserAccountDropdown = ({ isMobile = false }: { isMobile?: boolean }) => {
    if (!user) {
      if (isMobile) {
        return (
          <Link to="/auth" className="flex items-center gap-3 text-nav-foreground hover:text-nav-hover transition-colors duration-200 text-base font-light py-2" onClick={() => setIsMobileMenuOpen(false)}>
            <AccountIcon /> Sign In
          </Link>
        );
      }
      return (
        <Link to="/auth" className="p-2 text-nav-foreground hover:text-nav-hover transition-colors duration-200" aria-label="Account">
          <AccountIcon />
        </Link>
      );
    }

    if (isMobile) {
      return (
        <div className="space-y-2">
          <div className="flex items-center gap-3 py-2">
            <div className="w-7 h-7 rounded-full bg-foreground text-background flex items-center justify-center text-xs font-medium">
              {userInitial}
            </div>
            <span className="text-sm font-light text-nav-foreground">{userName}</span>
          </div>
          <Link to="/account" className="flex items-center gap-3 text-nav-foreground hover:text-nav-hover transition-colors duration-200 text-sm font-light py-1.5 pl-10" onClick={() => setIsMobileMenuOpen(false)}>
            My Account
          </Link>
          <Link to="/account?tab=orders" className="flex items-center gap-3 text-nav-foreground hover:text-nav-hover transition-colors duration-200 text-sm font-light py-1.5 pl-10" onClick={() => setIsMobileMenuOpen(false)}>
            Orders
          </Link>
          {isAdmin && (
            <Link to="/admin" className="flex items-center gap-3 text-nav-foreground hover:text-nav-hover transition-colors duration-200 text-sm font-light py-1.5 pl-10" onClick={() => setIsMobileMenuOpen(false)}>
              Admin Dashboard
            </Link>
          )}
          <button onClick={() => { handleSignOut(); setIsMobileMenuOpen(false); }} className="flex items-center gap-3 text-nav-foreground hover:text-nav-hover transition-colors duration-200 text-sm font-light py-1.5 pl-10 w-full">
            Sign Out
          </button>
        </div>
      );
    }

    return (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button className="p-2 text-nav-foreground hover:text-nav-hover transition-colors duration-200 flex items-center gap-1.5" aria-label="Account menu">
            <div className="w-6 h-6 rounded-full bg-foreground text-background flex items-center justify-center text-[0.6rem] font-medium">
              {userInitial}
            </div>
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48 rounded-none">
          <div className="px-2 py-1.5">
            <p className="text-sm font-medium truncate">{userName}</p>
            <p className="text-xs text-muted-foreground truncate">{user.email}</p>
          </div>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => navigate("/account")} className="cursor-pointer">
            <User className="w-4 h-4 mr-2" /> My Account
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => navigate("/account?tab=orders")} className="cursor-pointer">
            <Package className="w-4 h-4 mr-2" /> Orders
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => navigate("/account?tab=addresses")} className="cursor-pointer">
            <MapPin className="w-4 h-4 mr-2" /> Addresses
          </DropdownMenuItem>
          {isAdmin && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => navigate("/admin")} className="cursor-pointer">
                <Shield className="w-4 h-4 mr-2" /> Admin Dashboard
              </DropdownMenuItem>
            </>
          )}
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={handleSignOut} className="cursor-pointer text-destructive">
            <LogOut className="w-4 h-4 mr-2" /> Sign Out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    );
  };

  return (
    <nav className="relative" style={{ backgroundColor: 'rgba(255, 255, 255, 0.9)', backdropFilter: 'blur(10px)' }}>
      <div className="flex items-center justify-between h-16 px-6">
        {/* Mobile hamburger */}
        <button className="lg:hidden p-2 mt-0.5 text-nav-foreground hover:text-nav-hover transition-colors duration-200" onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)} aria-label="Toggle menu">
          <div className="w-5 h-5 relative">
            <span className={`absolute block w-5 h-px bg-current transform transition-all duration-300 ${isMobileMenuOpen ? 'rotate-45 top-2.5' : 'top-1.5'}`} />
            <span className={`absolute block w-5 h-px bg-current transform transition-all duration-300 top-2.5 ${isMobileMenuOpen ? 'opacity-0' : 'opacity-100'}`} />
            <span className={`absolute block w-5 h-px bg-current transform transition-all duration-300 ${isMobileMenuOpen ? '-rotate-45 top-2.5' : 'top-3.5'}`} />
          </div>
        </button>

        {/* Left nav - desktop */}
        <div className="hidden lg:flex space-x-8">
          {navItems.map((item) => (
            <Link key={item.name} to={item.href} className="text-nav-foreground hover:text-nav-hover transition-colors duration-200 text-sm font-light py-6 block">
              {item.name}
            </Link>
          ))}
        </div>

        {/* Center logo */}
        <div className="absolute left-1/2 transform -translate-x-1/2">
          <Link to="/" className="block">
            <span className="font-display text-xl tracking-[0.15em] text-foreground uppercase">Meishaa</span>
          </Link>
        </div>

        {/* Right icons - desktop */}
        <div className="hidden lg:flex items-center space-x-1">
          <button className="p-2 text-nav-foreground hover:text-nav-hover transition-colors duration-200" aria-label="Search" onClick={() => setIsSearchOpen(!isSearchOpen)}>
            <SearchIcon />
          </button>
          <UserAccountDropdown />
          <button className="p-2 text-nav-foreground hover:text-nav-hover transition-colors duration-200 relative" aria-label="Shopping bag" onClick={() => setIsShoppingBagOpen(true)}>
            <BagIcon />
            {totalItems > 0 && (
              <span className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-[30%] text-[0.5rem] font-semibold text-foreground pointer-events-none">{totalItems}</span>
            )}
          </button>
        </div>

        {/* Mobile - cart icon */}
        <div className="lg:hidden flex items-center">
          <button className="p-2 text-nav-foreground hover:text-nav-hover transition-colors duration-200 relative" aria-label="Shopping bag" onClick={() => setIsShoppingBagOpen(true)}>
            <BagIcon />
            {totalItems > 0 && (
              <span className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-[30%] text-[0.5rem] font-semibold text-foreground pointer-events-none">{totalItems}</span>
            )}
          </button>
        </div>
      </div>

      {/* Search overlay */}
      {isSearchOpen && (
        <div className="absolute top-full left-0 right-0 bg-nav border-b border-border z-50">
          <div className="px-6 py-8">
            <div className="max-w-2xl mx-auto">
              <div className="relative mb-6">
                <div className="flex items-center border-b border-border pb-2">
                  <SearchIcon />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => onSearchInput(e.target.value)}
                    placeholder="Search for jewelry..."
                    className="flex-1 bg-transparent text-nav-foreground placeholder:text-nav-foreground/60 outline-none text-lg ml-3"
                    autoFocus
                  />
                  {searchQuery && (
                    <button onClick={() => { setSearchQuery(""); setSearchResults([]); }} className="text-nav-foreground/60 hover:text-nav-foreground text-sm">
                      Clear
                    </button>
                  )}
                </div>
              </div>

              {/* Search Results */}
              {isSearching && (
                <div className="py-8 text-center">
                  <p className="text-muted-foreground text-sm">Searching...</p>
                </div>
              )}

              {!isSearching && searchQuery && searchResults.length === 0 && (
                <div className="py-8 text-center">
                  <p className="text-muted-foreground text-sm">No products found for "{searchQuery}"</p>
                </div>
              )}

              {!isSearching && searchResults.length > 0 && (
                <div className="space-y-3 mb-6">
                  <p className="text-muted-foreground text-xs uppercase tracking-wider">{searchResults.length} result{searchResults.length !== 1 ? 's' : ''}</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {searchResults.map((result) => (
                      <Link
                        key={result.id}
                        to={`/product/${result.slug}`}
                        onClick={closeSearch}
                        className="flex items-center gap-3 p-2 hover:bg-muted/50 transition-colors"
                      >
                        <div className="w-14 h-14 bg-muted flex-shrink-0 overflow-hidden">
                          {result.image_url ? (
                            <img src={result.image_url} alt={result.name} className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full bg-muted" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-foreground truncate">{result.name}</p>
                          {result.category_name && (
                            <p className="text-xs text-muted-foreground">{result.category_name}</p>
                          )}
                          <p className="text-sm text-primary font-medium">₹{result.price.toLocaleString("en-IN")}</p>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {/* Popular Searches - show when no query */}
              {!searchQuery && (
                <div>
                  <h3 className="text-nav-foreground text-sm font-light mb-4">Popular Searches</h3>
                  <div className="flex flex-wrap gap-3">
                    {popularSearches.map((search, index) => (
                      <button
                        key={index}
                        onClick={() => handlePopularSearch(search)}
                        className="text-nav-foreground hover:text-nav-hover text-sm font-light py-2 px-4 border border-border rounded-full transition-colors duration-200 hover:border-nav-hover"
                      >
                        {search}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Mobile navigation */}
      {isMobileMenuOpen && (
        <div className="lg:hidden absolute top-full left-0 right-0 bg-nav border-b border-border z-50">
          <div className="px-6 py-6 space-y-3">
            {navItems.map((item) => (
              <Link key={item.name} to={item.href} className="text-nav-foreground hover:text-nav-hover transition-colors duration-200 text-base font-light block py-2" onClick={() => setIsMobileMenuOpen(false)}>
                {item.name}
              </Link>
            ))}

            <div className="border-t border-border pt-4 mt-4 space-y-3">
              <button
                onClick={() => { setIsMobileMenuOpen(false); setIsSearchOpen(true); }}
                className="flex items-center gap-3 text-nav-foreground hover:text-nav-hover transition-colors duration-200 text-base font-light py-2 w-full"
              >
                <SearchIcon /> Search
              </button>
              <UserAccountDropdown isMobile />
            </div>
          </div>
        </div>
      )}

      {/* Shopping Bag */}
      <ShoppingBag
        isOpen={isShoppingBagOpen}
        onClose={() => setIsShoppingBagOpen(false)}
        cartItems={cartItems.map(item => ({ ...item, id: item.id as any, price: `₹${item.price.toLocaleString()}` }))}
        updateQuantity={(id, qty) => updateQuantity(String(id), qty)}
        onViewFavorites={() => {}}
      />
    </nav>
  );
};

export default Navigation;
