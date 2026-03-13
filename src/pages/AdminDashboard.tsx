import { useState, useEffect, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { Plus, Pencil, Trash2, LogOut, Package, Tags, Upload, X, ShoppingBag, Image, Settings, Star, Ticket, BarChart3, Check, Menu } from "lucide-react";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { useIsMobile } from "@/hooks/use-mobile";

interface Product {
  id: string; name: string; slug: string; description: string | null; price: number;
  compare_at_price: number | null; category_id: string | null; material: string | null;
  dimensions: string | null; weight: string | null; is_new: boolean; is_featured: boolean;
  is_published: boolean; stock_quantity: number; categories?: { name: string } | null;
}
interface Category { id: string; name: string; slug: string; description: string | null; }
interface ProductImage { id: string; product_id: string; url: string; alt_text: string | null; sort_order: number | null; is_primary: boolean | null; }
interface Order {
  id: string; status: string; customer_email: string; customer_first_name: string | null;
  customer_last_name: string | null; total: number; created_at: string;
  tracking_number: string | null; shipping_address: string | null;
  shipping_city: string | null; shipping_country: string | null; subtotal: number;
  order_items?: { product_name: string; quantity: number; price: number }[];
}
interface Banner { id: string; title: string; subtitle: string | null; description: string | null; button_text: string | null; button_link: string | null; image_url: string | null; is_active: boolean; sort_order: number; }
interface SiteSetting { id: string; setting_key: string; setting_value: string | null; }
interface Review { id: string; product_id: string; user_id: string; reviewer_name: string; rating: number; review_text: string; is_approved: boolean; created_at: string; products?: { name: string } | null; }
interface Coupon { id: string; code: string; discount_type: string; discount_value: number; min_order_amount: number; max_uses: number | null; used_count: number; is_active: boolean; expires_at: string | null; created_at: string; }

type TabKey = "dashboard" | "orders" | "products" | "categories" | "reviews" | "coupons" | "banners" | "settings";

const AdminDashboard = () => {
  const { user, isAdmin, loading, signOut } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const isMobile = useIsMobile();
  const [activeTab, setActiveTab] = useState<TabKey>("dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [banners, setBanners] = useState<Banner[]>([]);
  const [siteSettings, setSiteSettings] = useState<SiteSetting[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [productImages, setProductImages] = useState<ProductImage[]>([]);
  const [uploadingImage, setUploadingImage] = useState(false);

  const [showProductForm, setShowProductForm] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [productForm, setProductForm] = useState({
    name: "", slug: "", description: "", price: "", compare_at_price: "",
    category_id: "", material: "", dimensions: "", weight: "",
    is_new: false, is_featured: false, is_published: false, stock_quantity: "0",
  });

  const [showCategoryForm, setShowCategoryForm] = useState(false);
  const [categoryForm, setCategoryForm] = useState({ name: "", slug: "", description: "" });
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);

  const [showBannerForm, setShowBannerForm] = useState(false);
  const [editingBanner, setEditingBanner] = useState<Banner | null>(null);
  const [bannerForm, setBannerForm] = useState({
    title: "", subtitle: "", description: "", button_text: "Shop Collection",
    button_link: "/category/shop", image_url: "", is_active: true, sort_order: "0",
  });
  const [uploadingBannerImage, setUploadingBannerImage] = useState(false);

  const [settingsForm, setSettingsForm] = useState<Record<string, string>>({});

  const [showCouponForm, setShowCouponForm] = useState(false);
  const [editingCoupon, setEditingCoupon] = useState<Coupon | null>(null);
  const [couponForm, setCouponForm] = useState({
    code: "", discount_type: "percentage", discount_value: "", min_order_amount: "0",
    max_uses: "", is_active: true, expires_at: "",
  });

  useEffect(() => {
    if (!loading && (!user || !isAdmin)) navigate("/auth");
  }, [user, isAdmin, loading, navigate]);

  useEffect(() => {
    if (isAdmin) {
      fetchProducts(); fetchCategories(); fetchOrders();
      fetchBanners(); fetchSiteSettings(); fetchReviews(); fetchCoupons();
    }
  }, [isAdmin]);

  const fetchOrders = async () => {
    const { data } = await supabase.from("orders").select("*, order_items(product_name, quantity, price)").order("created_at", { ascending: false });
    if (data) setOrders(data as any);
  };
  const fetchProducts = async () => {
    const { data } = await supabase.from("products").select("*, categories(name)").order("created_at", { ascending: false });
    if (data) setProducts(data as any);
  };
  const fetchCategories = async () => {
    const { data } = await supabase.from("categories").select("*").order("sort_order");
    if (data) setCategories(data);
  };
  const fetchProductImages = async (productId: string) => {
    const { data } = await supabase.from("product_images").select("*").eq("product_id", productId).order("sort_order");
    if (data) setProductImages(data);
  };
  const fetchBanners = async () => {
    const { data } = await supabase.from("site_banners").select("*").order("sort_order");
    if (data) setBanners(data as any);
  };
  const fetchSiteSettings = async () => {
    const { data } = await supabase.from("site_settings").select("*");
    if (data) {
      setSiteSettings(data as any);
      const form: Record<string, string> = {};
      (data as any).forEach((s: SiteSetting) => { form[s.setting_key] = s.setting_value || ""; });
      setSettingsForm(form);
    }
  };
  const fetchReviews = async () => {
    const { data } = await supabase.from("reviews").select("*, products(name)").order("created_at", { ascending: false });
    if (data) setReviews(data as any);
  };
  const fetchCoupons = async () => {
    const { data } = await supabase.from("coupons").select("*").order("created_at", { ascending: false });
    if (data) setCoupons(data as any);
  };

  const revenueStats = useMemo(() => {
    const completed = orders.filter(o => ["confirmed", "processing", "shipped", "delivered"].includes(o.status));
    const totalRevenue = completed.reduce((sum, o) => sum + Number(o.total), 0);
    const totalOrders = orders.length;
    const avgOrderValue = completed.length > 0 ? totalRevenue / completed.length : 0;
    const lowStock = products.filter(p => p.stock_quantity <= 5 && p.is_published);
    const pendingReviews = reviews.filter(r => !r.is_approved).length;
    return { totalRevenue, totalOrders, avgOrderValue, lowStock, pendingReviews };
  }, [orders, products, reviews]);

  const slugify = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

  const updateOrderStatus = async (orderId: string, status: string) => {
    await supabase.from("orders").update({ status }).eq("id", orderId);
    toast({ title: "Order updated", description: `Status changed to ${status}` });
    fetchOrders();
  };
  const updateTrackingNumber = async (orderId: string, tracking: string) => {
    await supabase.from("orders").update({ tracking_number: tracking }).eq("id", orderId);
    toast({ title: "Tracking number saved" });
    fetchOrders();
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>, productId: string) => {
    const file = e.target.files?.[0]; if (!file) return;
    setUploadingImage(true);
    try {
      const filePath = `${productId}/${Date.now()}.${file.name.split(".").pop()}`;
      const { error: uploadError } = await supabase.storage.from("product-images").upload(filePath, file);
      if (uploadError) throw uploadError;
      const { data: { publicUrl } } = supabase.storage.from("product-images").getPublicUrl(filePath);
      await supabase.from("product_images").insert({ product_id: productId, url: publicUrl, alt_text: file.name, is_primary: productImages.length === 0, sort_order: productImages.length });
      fetchProductImages(productId);
      toast({ title: "Image uploaded!" });
    } catch (error: any) { toast({ title: "Upload failed", description: error.message, variant: "destructive" }); }
    finally { setUploadingImage(false); }
  };
  const deleteImage = async (imageId: string) => {
    await supabase.from("product_images").delete().eq("id", imageId);
    setProductImages(prev => prev.filter(img => img.id !== imageId));
  };

  const handleBannerImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file) return;
    setUploadingBannerImage(true);
    try {
      const filePath = `banners/${Date.now()}.${file.name.split(".").pop()}`;
      const { error } = await supabase.storage.from("product-images").upload(filePath, file);
      if (error) throw error;
      const { data: { publicUrl } } = supabase.storage.from("product-images").getPublicUrl(filePath);
      setBannerForm(f => ({ ...f, image_url: publicUrl }));
    } catch (error: any) { toast({ title: "Upload failed", description: error.message, variant: "destructive" }); }
    finally { setUploadingBannerImage(false); }
  };
  const resetBannerForm = () => { setBannerForm({ title: "", subtitle: "", description: "", button_text: "Shop Collection", button_link: "/category/shop", image_url: "", is_active: true, sort_order: "0" }); setEditingBanner(null); setShowBannerForm(false); };
  const handleBannerSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = { title: bannerForm.title, subtitle: bannerForm.subtitle || null, description: bannerForm.description || null, button_text: bannerForm.button_text || null, button_link: bannerForm.button_link || null, image_url: bannerForm.image_url || null, is_active: bannerForm.is_active, sort_order: parseInt(bannerForm.sort_order) || 0 };
    try {
      if (editingBanner) { const { error } = await supabase.from("site_banners").update(payload).eq("id", editingBanner.id); if (error) throw error; }
      else { const { error } = await supabase.from("site_banners").insert(payload); if (error) throw error; }
      resetBannerForm(); fetchBanners();
      toast({ title: editingBanner ? "Banner updated!" : "Banner created!" });
    } catch (error: any) { toast({ title: "Error", description: error.message, variant: "destructive" }); }
  };
  const editBanner = (b: Banner) => { setEditingBanner(b); setBannerForm({ title: b.title, subtitle: b.subtitle || "", description: b.description || "", button_text: b.button_text || "Shop Collection", button_link: b.button_link || "/category/shop", image_url: b.image_url || "", is_active: b.is_active, sort_order: b.sort_order?.toString() || "0" }); setShowBannerForm(true); };
  const deleteBanner = async (id: string) => { if (!confirm("Delete this banner?")) return; await supabase.from("site_banners").delete().eq("id", id); fetchBanners(); };

  const resetProductForm = () => { setProductForm({ name: "", slug: "", description: "", price: "", compare_at_price: "", category_id: "", material: "", dimensions: "", weight: "", is_new: false, is_featured: false, is_published: false, stock_quantity: "0" }); setEditingProduct(null); setProductImages([]); setShowProductForm(false); };
  const handleProductSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = { name: productForm.name, slug: productForm.slug || slugify(productForm.name), description: productForm.description || null, price: parseFloat(productForm.price), compare_at_price: productForm.compare_at_price ? parseFloat(productForm.compare_at_price) : null, category_id: productForm.category_id || null, material: productForm.material || null, dimensions: productForm.dimensions || null, weight: productForm.weight || null, is_new: productForm.is_new, is_featured: productForm.is_featured, is_published: productForm.is_published, stock_quantity: parseInt(productForm.stock_quantity) };
    try {
      if (editingProduct) { const { error } = await supabase.from("products").update(payload).eq("id", editingProduct.id); if (error) throw error; }
      else { const { error } = await supabase.from("products").insert(payload); if (error) throw error; }
      resetProductForm(); fetchProducts();
      toast({ title: editingProduct ? "Product updated!" : "Product created!" });
    } catch (error: any) { toast({ title: "Error", description: error.message, variant: "destructive" }); }
  };
  const editProduct = (p: Product) => { setEditingProduct(p); setProductForm({ name: p.name, slug: p.slug, description: p.description || "", price: p.price.toString(), compare_at_price: p.compare_at_price?.toString() || "", category_id: p.category_id || "", material: p.material || "", dimensions: p.dimensions || "", weight: p.weight || "", is_new: p.is_new, is_featured: p.is_featured, is_published: p.is_published, stock_quantity: p.stock_quantity.toString() }); fetchProductImages(p.id); setShowProductForm(true); };
  const deleteProduct = async (id: string) => { if (!confirm("Delete this product?")) return; await supabase.from("products").delete().eq("id", id); fetchProducts(); };

  const handleCategorySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = { name: categoryForm.name, slug: categoryForm.slug || slugify(categoryForm.name), description: categoryForm.description || null };
    try {
      if (editingCategory) { const { error } = await supabase.from("categories").update(payload).eq("id", editingCategory.id); if (error) throw error; }
      else { const { error } = await supabase.from("categories").insert(payload); if (error) throw error; }
      setCategoryForm({ name: "", slug: "", description: "" }); setEditingCategory(null); setShowCategoryForm(false); fetchCategories();
      toast({ title: editingCategory ? "Category updated!" : "Category created!" });
    } catch (error: any) { toast({ title: "Error", description: error.message, variant: "destructive" }); }
  };
  const deleteCategory = async (id: string) => { if (!confirm("Delete?")) return; await supabase.from("categories").delete().eq("id", id); fetchCategories(); };

  const saveSiteSettings = async () => {
    try {
      for (const setting of siteSettings) {
        const newValue = settingsForm[setting.setting_key];
        if (newValue !== setting.setting_value) await supabase.from("site_settings").update({ setting_value: newValue }).eq("id", setting.id);
      }
      toast({ title: "Settings saved!" }); fetchSiteSettings();
    } catch (error: any) { toast({ title: "Error", description: error.message, variant: "destructive" }); }
  };

  const approveReview = async (id: string) => {
    await supabase.from("reviews").update({ is_approved: true }).eq("id", id);
    toast({ title: "Review approved" }); fetchReviews();
  };
  const rejectReview = async (id: string) => {
    if (!confirm("Delete this review?")) return;
    await supabase.from("reviews").delete().eq("id", id);
    toast({ title: "Review deleted" }); fetchReviews();
  };

  const resetCouponForm = () => { setCouponForm({ code: "", discount_type: "percentage", discount_value: "", min_order_amount: "0", max_uses: "", is_active: true, expires_at: "" }); setEditingCoupon(null); setShowCouponForm(false); };
  const handleCouponSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      code: couponForm.code.toUpperCase().trim(),
      discount_type: couponForm.discount_type,
      discount_value: parseFloat(couponForm.discount_value),
      min_order_amount: parseFloat(couponForm.min_order_amount) || 0,
      max_uses: couponForm.max_uses ? parseInt(couponForm.max_uses) : null,
      is_active: couponForm.is_active,
      expires_at: couponForm.expires_at || null,
    };
    try {
      if (editingCoupon) { const { error } = await supabase.from("coupons").update(payload).eq("id", editingCoupon.id); if (error) throw error; }
      else { const { error } = await supabase.from("coupons").insert(payload); if (error) throw error; }
      resetCouponForm(); fetchCoupons();
      toast({ title: editingCoupon ? "Coupon updated!" : "Coupon created!" });
    } catch (error: any) { toast({ title: "Error", description: error.message, variant: "destructive" }); }
  };
  const editCoupon = (c: Coupon) => {
    setEditingCoupon(c);
    setCouponForm({ code: c.code, discount_type: c.discount_type, discount_value: c.discount_value.toString(), min_order_amount: c.min_order_amount.toString(), max_uses: c.max_uses?.toString() || "", is_active: c.is_active, expires_at: c.expires_at?.split("T")[0] || "" });
    setShowCouponForm(true);
  };
  const deleteCoupon = async (id: string) => { if (!confirm("Delete?")) return; await supabase.from("coupons").delete().eq("id", id); fetchCoupons(); };

  const settingLabels: Record<string, string> = {
    footer_brand_description: "Brand Description", footer_address_line1: "Address Line 1",
    footer_address_line2: "Address Line 2", footer_phone: "Phone Number",
    footer_email: "Email Address", footer_copyright: "Copyright Text",
  };

  if (loading) return <div className="min-h-screen bg-background flex items-center justify-center"><p className="text-muted-foreground">Loading...</p></div>;
  if (!user || !isAdmin) return null;

  const tabs: { key: TabKey; icon: any; label: string; badge?: number }[] = [
    { key: "dashboard", icon: BarChart3, label: "Dashboard" },
    { key: "orders", icon: ShoppingBag, label: "Orders", badge: orders.filter(o => o.status === "pending").length || undefined },
    { key: "products", icon: Package, label: "Products" },
    { key: "categories", icon: Tags, label: "Categories" },
    { key: "reviews", icon: Star, label: "Reviews", badge: revenueStats.pendingReviews || undefined },
    { key: "coupons", icon: Ticket, label: "Coupons" },
    { key: "banners", icon: Image, label: "Banners" },
    { key: "settings", icon: Settings, label: "Settings" },
  ];

  const handleTabChange = (key: TabKey) => {
    setActiveTab(key);
    setSidebarOpen(false);
  };

  const SidebarNav = () => (
    <nav className="space-y-1">
      {tabs.map(tab => (
        <button key={tab.key} onClick={() => handleTabChange(tab.key)}
          className={`w-full flex items-center gap-2 px-3 py-2.5 text-sm rounded transition-colors ${activeTab === tab.key ? "bg-primary/10 text-primary" : "text-muted-foreground hover:text-foreground"}`}>
          <tab.icon size={16} /> {tab.label}
          {tab.badge && tab.badge > 0 && (
            <span className="ml-auto bg-destructive text-destructive-foreground text-[10px] w-5 h-5 rounded-full flex items-center justify-center">{tab.badge}</span>
          )}
        </button>
      ))}
    </nav>
  );

  // Mobile card renderer for tables
  const renderOrderCard = (order: Order) => (
    <div key={order.id} className="bg-card border border-border p-4 space-y-3">
      <div className="flex items-center justify-between">
        <span className="font-mono text-xs text-foreground">#{order.id.slice(0, 8).toUpperCase()}</span>
        <span className="text-xs text-muted-foreground">{new Date(order.created_at).toLocaleDateString()}</span>
      </div>
      <div>
        <div className="text-sm text-foreground">{order.customer_first_name} {order.customer_last_name}</div>
        <div className="text-xs text-muted-foreground">{order.customer_email}</div>
      </div>
      {order.order_items && order.order_items.length > 0 && (
        <div className="text-xs text-muted-foreground space-y-0.5">
          {order.order_items.map((item, i) => <div key={i}>{item.quantity}× {item.product_name}</div>)}
        </div>
      )}
      <div className="flex items-center justify-between">
        <span className="font-medium text-foreground">₹{Number(order.total).toFixed(0)}</span>
        <select value={order.status} onChange={e => updateOrderStatus(order.id, e.target.value)} className="text-xs border border-border rounded px-2 py-1 bg-background text-foreground">
          <option value="pending">Pending</option><option value="confirmed">Confirmed</option>
          <option value="processing">Processing</option><option value="shipped">Shipped</option>
          <option value="delivered">Delivered</option><option value="cancelled">Cancelled</option>
        </select>
      </div>
      {order.status !== "pending" && order.status !== "cancelled" && order.status !== "delivered" && (
        <div className="flex items-center gap-2">
          <Input id={`tracking-m-${order.id}`} placeholder="Tracking #" className="h-8 text-xs rounded-none flex-1" defaultValue={order.tracking_number || ""} />
          <Button size="sm" variant="outline" className="h-8 text-xs rounded-none px-3" onClick={() => { const input = document.getElementById(`tracking-m-${order.id}`) as HTMLInputElement; if (input?.value) updateTrackingNumber(order.id, input.value); }}>Save</Button>
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-card border-b border-border px-4 md:px-6 py-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            {isMobile && (
              <Sheet open={sidebarOpen} onOpenChange={setSidebarOpen}>
                <SheetTrigger asChild>
                  <Button variant="ghost" size="sm" className="p-1.5">
                    <Menu size={20} />
                  </Button>
                </SheetTrigger>
                <SheetContent side="left" className="w-64 p-4 pt-12">
                  <SidebarNav />
                </SheetContent>
              </Sheet>
            )}
            <span className="font-display text-base md:text-lg tracking-[0.15em] text-foreground uppercase">Meishaa</span>
            <span className="text-xs text-muted-foreground bg-primary/10 text-primary px-2 py-0.5 rounded">Admin</span>
          </div>
          <div className="flex items-center gap-2 md:gap-4">
            <span className="text-xs md:text-sm text-muted-foreground hidden sm:inline truncate max-w-[150px]">{user.email}</span>
            <Button variant="outline" size="sm" onClick={signOut} className="rounded-none text-xs">
              <LogOut size={14} className="mr-1" /> <span className="hidden sm:inline">Sign Out</span>
            </Button>
          </div>
        </div>
      </header>

      <div className="flex">
        {/* Desktop sidebar */}
        {!isMobile && (
          <aside className="w-52 min-h-[calc(100vh-57px)] bg-card border-r border-border p-3 shrink-0">
            <SidebarNav />
          </aside>
        )}

        <main className="flex-1 p-4 md:p-8 min-w-0 overflow-x-hidden">

          {/* ===== DASHBOARD ===== */}
          {activeTab === "dashboard" && (
            <div>
              <h2 className="font-display text-xl md:text-2xl text-foreground mb-4 md:mb-6">Dashboard</h2>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4 mb-6 md:mb-8">
                <div className="bg-card border border-border p-4 md:p-6">
                  <p className="text-[10px] md:text-xs text-muted-foreground uppercase tracking-wider">Revenue</p>
                  <p className="text-lg md:text-2xl font-medium text-foreground mt-1 md:mt-2">₹{revenueStats.totalRevenue.toLocaleString("en-IN")}</p>
                </div>
                <div className="bg-card border border-border p-4 md:p-6">
                  <p className="text-[10px] md:text-xs text-muted-foreground uppercase tracking-wider">Orders</p>
                  <p className="text-lg md:text-2xl font-medium text-foreground mt-1 md:mt-2">{revenueStats.totalOrders}</p>
                </div>
                <div className="bg-card border border-border p-4 md:p-6">
                  <p className="text-[10px] md:text-xs text-muted-foreground uppercase tracking-wider">AOV</p>
                  <p className="text-lg md:text-2xl font-medium text-foreground mt-1 md:mt-2">₹{revenueStats.avgOrderValue.toLocaleString("en-IN", { maximumFractionDigits: 0 })}</p>
                </div>
                <div className="bg-card border border-border p-4 md:p-6">
                  <p className="text-[10px] md:text-xs text-muted-foreground uppercase tracking-wider">Pending Reviews</p>
                  <p className="text-lg md:text-2xl font-medium text-foreground mt-1 md:mt-2">{revenueStats.pendingReviews}</p>
                </div>
              </div>

              {revenueStats.lowStock.length > 0 && (
                <div className="bg-card border border-border p-4 md:p-6 mb-4 md:mb-6">
                  <h3 className="text-sm font-medium text-foreground mb-3">⚠️ Low Stock Alerts</h3>
                  <div className="space-y-2">
                    {revenueStats.lowStock.map(p => (
                      <div key={p.id} className="flex items-center justify-between text-sm">
                        <span className="text-foreground truncate mr-2">{p.name}</span>
                        <span className={`font-medium shrink-0 ${p.stock_quantity === 0 ? "text-destructive" : "text-orange-600"}`}>
                          {p.stock_quantity === 0 ? "Out of stock" : `${p.stock_quantity} left`}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="bg-card border border-border p-4 md:p-6">
                <h3 className="text-sm font-medium text-foreground mb-3">Recent Orders</h3>
                {orders.slice(0, 5).map(order => (
                  <div key={order.id} className="flex items-center justify-between text-sm py-2 border-b border-border last:border-0 gap-2">
                    <div className="min-w-0">
                      <span className="font-mono text-xs text-foreground">#{order.id.slice(0, 8).toUpperCase()}</span>
                      <span className="text-muted-foreground ml-2 hidden sm:inline">{order.customer_first_name} {order.customer_last_name}</span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className={`text-xs px-2 py-0.5 rounded ${order.status === "delivered" ? "bg-green-100 text-green-700" : order.status === "cancelled" ? "bg-red-100 text-red-700" : "bg-muted text-muted-foreground"}`}>{order.status}</span>
                      <span className="font-medium text-foreground">₹{Number(order.total).toLocaleString("en-IN")}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ===== REVIEWS ===== */}
          {activeTab === "reviews" && (
            <div>
              <h2 className="font-display text-xl md:text-2xl text-foreground mb-4 md:mb-6">Reviews</h2>
              {isMobile ? (
                <div className="space-y-3">
                  {reviews.map(review => (
                    <div key={review.id} className="bg-card border border-border p-4 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-foreground">{review.products?.name || "—"}</span>
                        <span className={`text-xs px-2 py-0.5 rounded ${review.is_approved ? "bg-green-100 text-green-700" : "bg-yellow-100 text-yellow-700"}`}>
                          {review.is_approved ? "Approved" : "Pending"}
                        </span>
                      </div>
                      <div className="text-xs text-muted-foreground">by {review.reviewer_name}</div>
                      <div className="flex">
                        {[1,2,3,4,5].map(s => (
                          <svg key={s} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className={`w-3 h-3 ${s <= review.rating ? 'text-foreground' : 'text-muted-foreground/30'}`}>
                            <path fillRule="evenodd" d="M10.868 2.884c-.321-.772-1.415-.772-1.736 0l-1.83 4.401-4.753.381c-.833.067-1.171 1.107-.536 1.651l3.62 3.102-1.106 4.637c-.194.813.691 1.456 1.405 1.02L10 15.591l4.069 2.485c.713.436 1.598-.207 1.404-1.02l-1.106-4.637 3.62-3.102c.635-.544.297-1.584-.536-1.65l-4.752-.382-1.831-4.401Z" clipRule="evenodd" />
                          </svg>
                        ))}
                      </div>
                      <p className="text-xs text-muted-foreground">{review.review_text}</p>
                      <div className="flex gap-2 pt-1">
                        {!review.is_approved && (
                          <Button size="sm" variant="outline" className="h-7 text-xs rounded-none" onClick={() => approveReview(review.id)}>
                            <Check size={12} className="mr-1" /> Approve
                          </Button>
                        )}
                        <Button size="sm" variant="outline" className="h-7 text-xs rounded-none text-destructive" onClick={() => rejectReview(review.id)}>
                          <Trash2 size={12} className="mr-1" /> Delete
                        </Button>
                      </div>
                    </div>
                  ))}
                  {reviews.length === 0 && <div className="bg-card border border-border p-12 text-center text-muted-foreground">No reviews yet.</div>}
                </div>
              ) : (
                <div className="bg-card border border-border overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border bg-muted/50">
                        <th className="text-left px-4 py-3 font-medium text-muted-foreground">Product</th>
                        <th className="text-left px-4 py-3 font-medium text-muted-foreground">Reviewer</th>
                        <th className="text-left px-4 py-3 font-medium text-muted-foreground">Rating</th>
                        <th className="text-left px-4 py-3 font-medium text-muted-foreground">Review</th>
                        <th className="text-left px-4 py-3 font-medium text-muted-foreground">Status</th>
                        <th className="text-right px-4 py-3 font-medium text-muted-foreground">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {reviews.map(review => (
                        <tr key={review.id} className="border-b border-border last:border-0">
                          <td className="px-4 py-3 font-medium text-foreground">{review.products?.name || "—"}</td>
                          <td className="px-4 py-3 text-muted-foreground">{review.reviewer_name}</td>
                          <td className="px-4 py-3">
                            <div className="flex">
                              {[1,2,3,4,5].map(s => (
                                <svg key={s} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className={`w-3 h-3 ${s <= review.rating ? 'text-foreground' : 'text-muted-foreground/30'}`}>
                                  <path fillRule="evenodd" d="M10.868 2.884c-.321-.772-1.415-.772-1.736 0l-1.83 4.401-4.753.381c-.833.067-1.171 1.107-.536 1.651l3.62 3.102-1.106 4.637c-.194.813.691 1.456 1.405 1.02L10 15.591l4.069 2.485c.713.436 1.598-.207 1.404-1.02l-1.106-4.637 3.62-3.102c.635-.544.297-1.584-.536-1.65l-4.752-.382-1.831-4.401Z" clipRule="evenodd" />
                                </svg>
                              ))}
                            </div>
                          </td>
                          <td className="px-4 py-3 text-muted-foreground max-w-xs truncate">{review.review_text}</td>
                          <td className="px-4 py-3">
                            <span className={`text-xs px-2 py-0.5 rounded ${review.is_approved ? "bg-green-100 text-green-700" : "bg-yellow-100 text-yellow-700"}`}>
                              {review.is_approved ? "Approved" : "Pending"}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right">
                            {!review.is_approved && (
                              <button onClick={() => approveReview(review.id)} className="p-1.5 text-green-600 hover:text-green-800 transition-colors" title="Approve">
                                <Check size={14} />
                              </button>
                            )}
                            <button onClick={() => rejectReview(review.id)} className="p-1.5 text-muted-foreground hover:text-destructive transition-colors ml-1" title="Delete">
                              <Trash2 size={14} />
                            </button>
                          </td>
                        </tr>
                      ))}
                      {reviews.length === 0 && <tr><td colSpan={6} className="px-4 py-12 text-center text-muted-foreground">No reviews yet.</td></tr>}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* ===== COUPONS ===== */}
          {activeTab === "coupons" && (
            <div>
              <div className="flex items-center justify-between mb-4 md:mb-6">
                <h2 className="font-display text-xl md:text-2xl text-foreground">Coupons</h2>
                <Button onClick={() => { resetCouponForm(); setShowCouponForm(true); }} className="rounded-none text-xs md:text-sm" size={isMobile ? "sm" : "default"}>
                  <Plus size={14} className="mr-1" /> Add Coupon
                </Button>
              </div>

              {showCouponForm && (
                <div className="bg-card border border-border p-4 md:p-6 mb-4 md:mb-6">
                  <h3 className="text-base md:text-lg font-medium mb-4">{editingCoupon ? "Edit Coupon" : "New Coupon"}</h3>
                  <form onSubmit={handleCouponSubmit} className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <Label className="text-sm font-light">Code</Label>
                        <Input value={couponForm.code} onChange={e => setCouponForm(f => ({ ...f, code: e.target.value.toUpperCase() }))} className="mt-1 rounded-none font-mono" required placeholder="e.g. SAVE20" maxLength={20} />
                      </div>
                      <div>
                        <Label className="text-sm font-light">Discount Type</Label>
                        <select value={couponForm.discount_type} onChange={e => setCouponForm(f => ({ ...f, discount_type: e.target.value }))} className="mt-1 w-full h-10 px-3 border border-input bg-background text-sm rounded-none">
                          <option value="percentage">Percentage (%)</option>
                          <option value="fixed">Fixed Amount (₹)</option>
                        </select>
                      </div>
                      <div>
                        <Label className="text-sm font-light">Discount Value</Label>
                        <Input type="number" step="0.01" value={couponForm.discount_value} onChange={e => setCouponForm(f => ({ ...f, discount_value: e.target.value }))} className="mt-1 rounded-none" required />
                      </div>
                      <div>
                        <Label className="text-sm font-light">Min Order (₹)</Label>
                        <Input type="number" value={couponForm.min_order_amount} onChange={e => setCouponForm(f => ({ ...f, min_order_amount: e.target.value }))} className="mt-1 rounded-none" />
                      </div>
                      <div>
                        <Label className="text-sm font-light">Max Uses</Label>
                        <Input type="number" value={couponForm.max_uses} onChange={e => setCouponForm(f => ({ ...f, max_uses: e.target.value }))} className="mt-1 rounded-none" placeholder="Unlimited" />
                      </div>
                      <div>
                        <Label className="text-sm font-light">Expires At</Label>
                        <Input type="date" value={couponForm.expires_at} onChange={e => setCouponForm(f => ({ ...f, expires_at: e.target.value }))} className="mt-1 rounded-none" />
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Switch checked={couponForm.is_active} onCheckedChange={v => setCouponForm(f => ({ ...f, is_active: v }))} />
                      <Label className="text-sm font-light">Active</Label>
                    </div>
                    <div className="flex gap-3">
                      <Button type="submit" className="rounded-none">{editingCoupon ? "Update" : "Create"}</Button>
                      <Button type="button" variant="outline" className="rounded-none" onClick={resetCouponForm}>Cancel</Button>
                    </div>
                  </form>
                </div>
              )}

              {isMobile ? (
                <div className="space-y-3">
                  {coupons.map(coupon => (
                    <div key={coupon.id} className="bg-card border border-border p-4 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-mono font-medium text-foreground">{coupon.code}</span>
                        <span className={`text-xs px-2 py-0.5 rounded ${coupon.is_active ? "bg-green-100 text-green-700" : "bg-muted text-muted-foreground"}`}>
                          {coupon.is_active ? "Active" : "Inactive"}
                        </span>
                      </div>
                      <div className="text-sm text-foreground">{coupon.discount_type === "percentage" ? `${coupon.discount_value}% off` : `₹${coupon.discount_value} off`}</div>
                      <div className="text-xs text-muted-foreground">Min: ₹{coupon.min_order_amount} · Used: {coupon.used_count}{coupon.max_uses ? `/${coupon.max_uses}` : ""}</div>
                      {coupon.expires_at && <div className="text-xs text-muted-foreground">Expires: {new Date(coupon.expires_at).toLocaleDateString()}</div>}
                      <div className="flex gap-2 pt-1">
                        <Button size="sm" variant="outline" className="h-7 text-xs rounded-none" onClick={() => editCoupon(coupon)}>
                          <Pencil size={12} className="mr-1" /> Edit
                        </Button>
                        <Button size="sm" variant="outline" className="h-7 text-xs rounded-none text-destructive" onClick={() => deleteCoupon(coupon.id)}>
                          <Trash2 size={12} className="mr-1" /> Delete
                        </Button>
                      </div>
                    </div>
                  ))}
                  {coupons.length === 0 && <div className="bg-card border border-border p-12 text-center text-muted-foreground">No coupons yet.</div>}
                </div>
              ) : (
                <div className="bg-card border border-border overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border bg-muted/50">
                        <th className="text-left px-4 py-3 font-medium text-muted-foreground">Code</th>
                        <th className="text-left px-4 py-3 font-medium text-muted-foreground">Discount</th>
                        <th className="text-left px-4 py-3 font-medium text-muted-foreground">Min Order</th>
                        <th className="text-left px-4 py-3 font-medium text-muted-foreground">Usage</th>
                        <th className="text-left px-4 py-3 font-medium text-muted-foreground">Expires</th>
                        <th className="text-left px-4 py-3 font-medium text-muted-foreground">Status</th>
                        <th className="text-right px-4 py-3 font-medium text-muted-foreground">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {coupons.map(coupon => (
                        <tr key={coupon.id} className="border-b border-border last:border-0">
                          <td className="px-4 py-3 font-mono font-medium text-foreground">{coupon.code}</td>
                          <td className="px-4 py-3 text-foreground">{coupon.discount_type === "percentage" ? `${coupon.discount_value}%` : `₹${coupon.discount_value}`}</td>
                          <td className="px-4 py-3 text-muted-foreground">₹{coupon.min_order_amount}</td>
                          <td className="px-4 py-3 text-muted-foreground">{coupon.used_count}{coupon.max_uses ? ` / ${coupon.max_uses}` : " / ∞"}</td>
                          <td className="px-4 py-3 text-muted-foreground text-xs">{coupon.expires_at ? new Date(coupon.expires_at).toLocaleDateString() : "Never"}</td>
                          <td className="px-4 py-3">
                            <span className={`text-xs px-2 py-0.5 rounded ${coupon.is_active ? "bg-green-100 text-green-700" : "bg-muted text-muted-foreground"}`}>
                              {coupon.is_active ? "Active" : "Inactive"}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <button onClick={() => editCoupon(coupon)} className="p-1.5 text-muted-foreground hover:text-foreground"><Pencil size={14} /></button>
                            <button onClick={() => deleteCoupon(coupon.id)} className="p-1.5 text-muted-foreground hover:text-destructive ml-1"><Trash2 size={14} /></button>
                          </td>
                        </tr>
                      ))}
                      {coupons.length === 0 && <tr><td colSpan={7} className="px-4 py-12 text-center text-muted-foreground">No coupons yet.</td></tr>}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* ===== BANNERS TAB ===== */}
          {activeTab === "banners" && (
            <div>
              <div className="flex items-center justify-between mb-4 md:mb-6">
                <h2 className="font-display text-xl md:text-2xl text-foreground">Hero Banners</h2>
                <Button onClick={() => { resetBannerForm(); setShowBannerForm(true); }} className="rounded-none text-xs md:text-sm" size={isMobile ? "sm" : "default"}><Plus size={14} className="mr-1" /> Add Banner</Button>
              </div>
              {showBannerForm && (
                <div className="bg-card border border-border p-4 md:p-6 mb-4 md:mb-6">
                  <h3 className="text-base md:text-lg font-medium mb-4">{editingBanner ? "Edit Banner" : "New Banner"}</h3>
                  <form onSubmit={handleBannerSubmit} className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div><Label className="text-sm font-light">Title</Label><Input value={bannerForm.title} onChange={e => setBannerForm(f => ({ ...f, title: e.target.value }))} className="mt-1 rounded-none" required /></div>
                      <div><Label className="text-sm font-light">Subtitle</Label><Input value={bannerForm.subtitle} onChange={e => setBannerForm(f => ({ ...f, subtitle: e.target.value }))} className="mt-1 rounded-none" /></div>
                      <div><Label className="text-sm font-light">Button Text</Label><Input value={bannerForm.button_text} onChange={e => setBannerForm(f => ({ ...f, button_text: e.target.value }))} className="mt-1 rounded-none" /></div>
                      <div><Label className="text-sm font-light">Button Link</Label><Input value={bannerForm.button_link} onChange={e => setBannerForm(f => ({ ...f, button_link: e.target.value }))} className="mt-1 rounded-none" /></div>
                      <div><Label className="text-sm font-light">Sort Order</Label><Input type="number" value={bannerForm.sort_order} onChange={e => setBannerForm(f => ({ ...f, sort_order: e.target.value }))} className="mt-1 rounded-none" /></div>
                      <div className="flex items-end pb-1"><div className="flex items-center gap-2"><Switch checked={bannerForm.is_active} onCheckedChange={v => setBannerForm(f => ({ ...f, is_active: v }))} /><Label className="text-sm font-light">Active</Label></div></div>
                    </div>
                    <div><Label className="text-sm font-light">Description</Label><Textarea value={bannerForm.description} onChange={e => setBannerForm(f => ({ ...f, description: e.target.value }))} className="mt-1 rounded-none" rows={2} /></div>
                    <div>
                      <Label className="text-sm font-light mb-2 block">Banner Image</Label>
                      <div className="flex items-center gap-4 flex-wrap">
                        {bannerForm.image_url && <div className="relative w-32 h-20 bg-muted overflow-hidden"><img src={bannerForm.image_url} alt="Preview" className="w-full h-full object-cover" /><button type="button" onClick={() => setBannerForm(f => ({ ...f, image_url: "" }))} className="absolute top-1 right-1 bg-destructive text-destructive-foreground rounded-full p-0.5"><X size={12} /></button></div>}
                        <label className="h-20 px-6 border-2 border-dashed border-border flex items-center justify-center cursor-pointer hover:border-primary transition-colors gap-2 text-sm text-muted-foreground"><Upload size={16} /> Upload<input type="file" accept="image/*" className="hidden" onChange={handleBannerImageUpload} disabled={uploadingBannerImage} /></label>
                      </div>
                      <Input value={bannerForm.image_url} onChange={e => setBannerForm(f => ({ ...f, image_url: e.target.value }))} className="mt-2 rounded-none" placeholder="Or paste URL..." />
                    </div>
                    <div className="flex gap-3">
                      <Button type="submit" className="rounded-none">{editingBanner ? "Update" : "Create"}</Button>
                      <Button type="button" variant="outline" className="rounded-none" onClick={resetBannerForm}>Cancel</Button>
                    </div>
                  </form>
                </div>
              )}
              <div className="space-y-3">
                {banners.map(b => (
                  <div key={b.id} className="bg-card border border-border p-3 md:p-4 flex items-center gap-3 md:gap-4">
                    {b.image_url ? <img src={b.image_url} alt={b.title} className="w-16 h-12 md:w-24 md:h-16 object-cover shrink-0" /> : <div className="w-16 h-12 md:w-24 md:h-16 bg-muted flex items-center justify-center shrink-0"><Image size={16} className="text-muted-foreground" /></div>}
                    <div className="flex-1 min-w-0">
                      <h4 className="text-sm md:text-base font-medium text-foreground truncate">{b.title}</h4>
                      <p className="text-xs text-muted-foreground truncate">{b.subtitle || "No subtitle"}</p>
                      <span className={`text-[10px] px-1.5 py-0.5 rounded ${b.is_active ? "bg-green-100 text-green-700" : "bg-muted text-muted-foreground"}`}>{b.is_active ? "Active" : "Inactive"}</span>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button onClick={() => editBanner(b)} className="p-1.5 text-muted-foreground hover:text-foreground"><Pencil size={14} /></button>
                      <button onClick={() => deleteBanner(b.id)} className="p-1.5 text-muted-foreground hover:text-destructive"><Trash2 size={14} /></button>
                    </div>
                  </div>
                ))}
                {banners.length === 0 && <div className="bg-card border border-border p-12 text-center text-muted-foreground">No banners yet.</div>}
              </div>
            </div>
          )}

          {/* ===== SITE SETTINGS ===== */}
          {activeTab === "settings" && (
            <div>
              <h2 className="font-display text-xl md:text-2xl text-foreground mb-4 md:mb-6">Site Settings</h2>
              <div className="bg-card border border-border p-4 md:p-6 space-y-6">
                <h3 className="text-base md:text-lg font-medium text-foreground">Footer Content</h3>
                <div className="space-y-4">
                  {siteSettings.map(setting => (
                    <div key={setting.id}>
                      <Label className="text-sm font-light">{settingLabels[setting.setting_key] || setting.setting_key}</Label>
                      {setting.setting_key === "footer_brand_description" ? (
                        <Textarea value={settingsForm[setting.setting_key] || ""} onChange={e => setSettingsForm(f => ({ ...f, [setting.setting_key]: e.target.value }))} className="mt-1 rounded-none" rows={2} />
                      ) : (
                        <Input value={settingsForm[setting.setting_key] || ""} onChange={e => setSettingsForm(f => ({ ...f, [setting.setting_key]: e.target.value }))} className="mt-1 rounded-none" />
                      )}
                    </div>
                  ))}
                </div>
                <Button onClick={saveSiteSettings} className="rounded-none">Save Settings</Button>
              </div>
            </div>
          )}

          {/* ===== PRODUCTS ===== */}
          {activeTab === "products" && (
            <div>
              <div className="flex items-center justify-between mb-4 md:mb-6">
                <h2 className="font-display text-xl md:text-2xl text-foreground">Products</h2>
                <Button onClick={() => { resetProductForm(); setShowProductForm(true); }} className="rounded-none text-xs md:text-sm" size={isMobile ? "sm" : "default"}><Plus size={14} className="mr-1" /> Add Product</Button>
              </div>
              {showProductForm && (
                <div className="bg-card border border-border p-4 md:p-6 mb-4 md:mb-6">
                  <h3 className="text-base md:text-lg font-medium mb-4">{editingProduct ? "Edit Product" : "New Product"}</h3>
                  <form onSubmit={handleProductSubmit} className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div><Label className="text-sm font-light">Name</Label><Input value={productForm.name} onChange={e => setProductForm(p => ({ ...p, name: e.target.value, slug: slugify(e.target.value) }))} className="mt-1 rounded-none" required /></div>
                      <div><Label className="text-sm font-light">Slug</Label><Input value={productForm.slug} onChange={e => setProductForm(p => ({ ...p, slug: e.target.value }))} className="mt-1 rounded-none" /></div>
                      <div><Label className="text-sm font-light">Price (₹)</Label><Input type="number" step="0.01" value={productForm.price} onChange={e => setProductForm(p => ({ ...p, price: e.target.value }))} className="mt-1 rounded-none" required /></div>
                      <div><Label className="text-sm font-light">Compare at Price (₹)</Label><Input type="number" step="0.01" value={productForm.compare_at_price} onChange={e => setProductForm(p => ({ ...p, compare_at_price: e.target.value }))} className="mt-1 rounded-none" /></div>
                      <div>
                        <Label className="text-sm font-light">Category</Label>
                        <select value={productForm.category_id} onChange={e => setProductForm(p => ({ ...p, category_id: e.target.value }))} className="mt-1 w-full h-10 px-3 border border-input bg-background text-sm rounded-none">
                          <option value="">No category</option>
                          {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                        </select>
                      </div>
                      <div><Label className="text-sm font-light">Stock Quantity</Label><Input type="number" value={productForm.stock_quantity} onChange={e => setProductForm(p => ({ ...p, stock_quantity: e.target.value }))} className="mt-1 rounded-none" /></div>
                      <div><Label className="text-sm font-light">Material</Label><Input value={productForm.material} onChange={e => setProductForm(p => ({ ...p, material: e.target.value }))} className="mt-1 rounded-none" placeholder="e.g. 18k Gold" /></div>
                      <div><Label className="text-sm font-light">Weight</Label><Input value={productForm.weight} onChange={e => setProductForm(p => ({ ...p, weight: e.target.value }))} className="mt-1 rounded-none" /></div>
                      <div><Label className="text-sm font-light">Dimensions</Label><Input value={productForm.dimensions} onChange={e => setProductForm(p => ({ ...p, dimensions: e.target.value }))} className="mt-1 rounded-none" /></div>
                    </div>
                    <div><Label className="text-sm font-light">Description</Label><Textarea value={productForm.description} onChange={e => setProductForm(p => ({ ...p, description: e.target.value }))} className="mt-1 rounded-none" rows={3} /></div>
                    <div className="flex flex-wrap gap-4 md:gap-6">
                      <div className="flex items-center gap-2"><Switch checked={productForm.is_published} onCheckedChange={v => setProductForm(p => ({ ...p, is_published: v }))} /><Label className="text-sm font-light">Published</Label></div>
                      <div className="flex items-center gap-2"><Switch checked={productForm.is_new} onCheckedChange={v => setProductForm(p => ({ ...p, is_new: v }))} /><Label className="text-sm font-light">New</Label></div>
                      <div className="flex items-center gap-2"><Switch checked={productForm.is_featured} onCheckedChange={v => setProductForm(p => ({ ...p, is_featured: v }))} /><Label className="text-sm font-light">Featured</Label></div>
                    </div>
                    {editingProduct && (
                      <div>
                        <Label className="text-sm font-light mb-2 block">Product Images</Label>
                        <div className="flex flex-wrap gap-3 mb-3">
                          {productImages.map(img => (
                            <div key={img.id} className="relative w-20 h-20 md:w-24 md:h-24 bg-muted overflow-hidden group">
                              <img src={img.url} alt={img.alt_text || ""} className="w-full h-full object-cover" />
                              <button type="button" onClick={() => deleteImage(img.id)} className="absolute top-1 right-1 bg-destructive text-destructive-foreground rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity"><X size={12} /></button>
                              {img.is_primary && <span className="absolute bottom-0 left-0 right-0 bg-primary/80 text-primary-foreground text-[10px] text-center py-0.5">Primary</span>}
                            </div>
                          ))}
                          <label className="w-20 h-20 md:w-24 md:h-24 border-2 border-dashed border-border flex items-center justify-center cursor-pointer hover:border-primary"><Upload size={18} className="text-muted-foreground" /><input type="file" accept="image/*" className="hidden" onChange={e => handleImageUpload(e, editingProduct.id)} disabled={uploadingImage} /></label>
                        </div>
                        {uploadingImage && <p className="text-xs text-muted-foreground">Uploading...</p>}
                      </div>
                    )}
                    <div className="flex gap-3">
                      <Button type="submit" className="rounded-none">{editingProduct ? "Update" : "Create"}</Button>
                      <Button type="button" variant="outline" className="rounded-none" onClick={resetProductForm}>Cancel</Button>
                    </div>
                  </form>
                </div>
              )}
              {isMobile ? (
                <div className="space-y-3">
                  {products.map(p => (
                    <div key={p.id} className="bg-card border border-border p-4 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-medium text-foreground text-sm">{p.name}</span>
                        <span className={`text-xs px-2 py-0.5 rounded ${p.is_published ? "bg-green-100 text-green-700" : "bg-muted text-muted-foreground"}`}>{p.is_published ? "Published" : "Draft"}</span>
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">{p.categories?.name || "—"}</span>
                        <span className="text-foreground font-medium">₹{p.price.toFixed(0)}</span>
                      </div>
                      <div className="flex items-center justify-between text-xs">
                        <span className={p.stock_quantity <= 5 ? (p.stock_quantity === 0 ? "text-destructive font-medium" : "text-orange-600 font-medium") : "text-muted-foreground"}>
                          Stock: {p.stock_quantity}
                        </span>
                        <div className="flex gap-1">
                          <button onClick={() => editProduct(p)} className="p-1.5 text-muted-foreground hover:text-foreground"><Pencil size={14} /></button>
                          <button onClick={() => deleteProduct(p.id)} className="p-1.5 text-muted-foreground hover:text-destructive"><Trash2 size={14} /></button>
                        </div>
                      </div>
                    </div>
                  ))}
                  {products.length === 0 && <div className="bg-card border border-border p-12 text-center text-muted-foreground">No products yet.</div>}
                </div>
              ) : (
                <div className="bg-card border border-border overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border bg-muted/50">
                        <th className="text-left px-4 py-3 font-medium text-muted-foreground">Name</th>
                        <th className="text-left px-4 py-3 font-medium text-muted-foreground">Category</th>
                        <th className="text-left px-4 py-3 font-medium text-muted-foreground">Price</th>
                        <th className="text-left px-4 py-3 font-medium text-muted-foreground">Stock</th>
                        <th className="text-left px-4 py-3 font-medium text-muted-foreground">Status</th>
                        <th className="text-right px-4 py-3 font-medium text-muted-foreground">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {products.map(p => (
                        <tr key={p.id} className="border-b border-border last:border-0">
                          <td className="px-4 py-3 font-medium text-foreground">{p.name}</td>
                          <td className="px-4 py-3 text-muted-foreground">{p.categories?.name || "—"}</td>
                          <td className="px-4 py-3 text-foreground">₹{p.price.toFixed(0)}</td>
                          <td className="px-4 py-3">
                            <span className={p.stock_quantity <= 5 ? (p.stock_quantity === 0 ? "text-destructive font-medium" : "text-orange-600 font-medium") : "text-foreground"}>
                              {p.stock_quantity}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <span className={`text-xs px-2 py-0.5 rounded ${p.is_published ? "bg-green-100 text-green-700" : "bg-muted text-muted-foreground"}`}>{p.is_published ? "Published" : "Draft"}</span>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <button onClick={() => editProduct(p)} className="p-1.5 text-muted-foreground hover:text-foreground"><Pencil size={14} /></button>
                            <button onClick={() => deleteProduct(p.id)} className="p-1.5 text-muted-foreground hover:text-destructive ml-1"><Trash2 size={14} /></button>
                          </td>
                        </tr>
                      ))}
                      {products.length === 0 && <tr><td colSpan={6} className="px-4 py-12 text-center text-muted-foreground">No products yet.</td></tr>}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* ===== CATEGORIES ===== */}
          {activeTab === "categories" && (
            <div>
              <div className="flex items-center justify-between mb-4 md:mb-6">
                <h2 className="font-display text-xl md:text-2xl text-foreground">Categories</h2>
                <Button onClick={() => { setCategoryForm({ name: "", slug: "", description: "" }); setEditingCategory(null); setShowCategoryForm(true); }} className="rounded-none text-xs md:text-sm" size={isMobile ? "sm" : "default"}><Plus size={14} className="mr-1" /> Add Category</Button>
              </div>
              {showCategoryForm && (
                <div className="bg-card border border-border p-4 md:p-6 mb-4 md:mb-6">
                  <form onSubmit={handleCategorySubmit} className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div><Label className="text-sm font-light">Name</Label><Input value={categoryForm.name} onChange={e => setCategoryForm(c => ({ ...c, name: e.target.value, slug: slugify(e.target.value) }))} className="mt-1 rounded-none" required /></div>
                      <div><Label className="text-sm font-light">Slug</Label><Input value={categoryForm.slug} onChange={e => setCategoryForm(c => ({ ...c, slug: e.target.value }))} className="mt-1 rounded-none" /></div>
                    </div>
                    <div><Label className="text-sm font-light">Description</Label><Textarea value={categoryForm.description} onChange={e => setCategoryForm(c => ({ ...c, description: e.target.value }))} className="mt-1 rounded-none" rows={2} /></div>
                    <div className="flex gap-3">
                      <Button type="submit" className="rounded-none">{editingCategory ? "Update" : "Create"}</Button>
                      <Button type="button" variant="outline" className="rounded-none" onClick={() => setShowCategoryForm(false)}>Cancel</Button>
                    </div>
                  </form>
                </div>
              )}
              {isMobile ? (
                <div className="space-y-3">
                  {categories.map(cat => (
                    <div key={cat.id} className="bg-card border border-border p-4 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-medium text-foreground text-sm">{cat.name}</span>
                        <div className="flex gap-1">
                          <button onClick={() => { setEditingCategory(cat); setCategoryForm({ name: cat.name, slug: cat.slug, description: cat.description || "" }); setShowCategoryForm(true); }} className="p-1.5 text-muted-foreground hover:text-foreground"><Pencil size={14} /></button>
                          <button onClick={() => deleteCategory(cat.id)} className="p-1.5 text-muted-foreground hover:text-destructive"><Trash2 size={14} /></button>
                        </div>
                      </div>
                      <div className="text-xs text-muted-foreground">{cat.slug}</div>
                      {cat.description && <div className="text-xs text-muted-foreground">{cat.description}</div>}
                    </div>
                  ))}
                  {categories.length === 0 && <div className="bg-card border border-border p-12 text-center text-muted-foreground">No categories yet.</div>}
                </div>
              ) : (
                <div className="bg-card border border-border overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead><tr className="border-b border-border bg-muted/50"><th className="text-left px-4 py-3 font-medium text-muted-foreground">Name</th><th className="text-left px-4 py-3 font-medium text-muted-foreground">Slug</th><th className="text-left px-4 py-3 font-medium text-muted-foreground">Description</th><th className="text-right px-4 py-3 font-medium text-muted-foreground">Actions</th></tr></thead>
                    <tbody>
                      {categories.map(cat => (
                        <tr key={cat.id} className="border-b border-border last:border-0">
                          <td className="px-4 py-3 font-medium text-foreground">{cat.name}</td>
                          <td className="px-4 py-3 text-muted-foreground">{cat.slug}</td>
                          <td className="px-4 py-3 text-muted-foreground">{cat.description || "—"}</td>
                          <td className="px-4 py-3 text-right">
                            <button onClick={() => { setEditingCategory(cat); setCategoryForm({ name: cat.name, slug: cat.slug, description: cat.description || "" }); setShowCategoryForm(true); }} className="p-1.5 text-muted-foreground hover:text-foreground"><Pencil size={14} /></button>
                            <button onClick={() => deleteCategory(cat.id)} className="p-1.5 text-muted-foreground hover:text-destructive ml-1"><Trash2 size={14} /></button>
                          </td>
                        </tr>
                      ))}
                      {categories.length === 0 && <tr><td colSpan={4} className="px-4 py-12 text-center text-muted-foreground">No categories yet.</td></tr>}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* ===== ORDERS ===== */}
          {activeTab === "orders" && (
            <div>
              <div className="flex items-center justify-between mb-4 md:mb-6">
                <h2 className="font-display text-xl md:text-2xl text-foreground">Orders</h2>
                <Button variant="outline" onClick={fetchOrders} className="rounded-none" size="sm">Refresh</Button>
              </div>
              {isMobile ? (
                <div className="space-y-3">
                  {orders.map(renderOrderCard)}
                  {orders.length === 0 && <div className="bg-card border border-border p-12 text-center text-muted-foreground">No orders yet.</div>}
                </div>
              ) : (
                <div className="bg-card border border-border overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border bg-muted/50">
                        <th className="text-left px-4 py-3 font-medium text-muted-foreground">Order</th>
                        <th className="text-left px-4 py-3 font-medium text-muted-foreground">Customer</th>
                        <th className="text-left px-4 py-3 font-medium text-muted-foreground">Items</th>
                        <th className="text-left px-4 py-3 font-medium text-muted-foreground">Total</th>
                        <th className="text-left px-4 py-3 font-medium text-muted-foreground">Status</th>
                        <th className="text-left px-4 py-3 font-medium text-muted-foreground">Date</th>
                        <th className="text-right px-4 py-3 font-medium text-muted-foreground">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {orders.map(order => (
                        <tr key={order.id} className="border-b border-border last:border-0">
                          <td className="px-4 py-3 font-mono text-xs text-foreground">#{order.id.slice(0, 8).toUpperCase()}</td>
                          <td className="px-4 py-3">
                            <div className="text-foreground">{order.customer_first_name} {order.customer_last_name}</div>
                            <div className="text-xs text-muted-foreground">{order.customer_email}</div>
                          </td>
                          <td className="px-4 py-3 text-muted-foreground">
                            {order.order_items?.map((item, i) => <div key={i} className="text-xs">{item.quantity}× {item.product_name}</div>)}
                          </td>
                          <td className="px-4 py-3 font-medium text-foreground">₹{Number(order.total).toFixed(0)}</td>
                          <td className="px-4 py-3">
                            <select value={order.status} onChange={e => updateOrderStatus(order.id, e.target.value)} className="text-xs border border-border rounded px-2 py-1 bg-background text-foreground">
                              <option value="pending">Pending</option><option value="confirmed">Confirmed</option>
                              <option value="processing">Processing</option><option value="shipped">Shipped</option>
                              <option value="delivered">Delivered</option><option value="cancelled">Cancelled</option>
                            </select>
                          </td>
                          <td className="px-4 py-3 text-muted-foreground text-xs">{new Date(order.created_at).toLocaleDateString()}</td>
                          <td className="px-4 py-3 text-right">
                            {order.status !== "pending" && order.status !== "cancelled" && order.status !== "delivered" ? (
                              <div className="flex items-center gap-1 justify-end">
                                <Input id={`tracking-${order.id}`} placeholder="Tracking #" className="h-7 w-28 text-xs rounded-none" defaultValue={order.tracking_number || ""} onKeyDown={e => { if (e.key === "Enter") updateTrackingNumber(order.id, (e.target as HTMLInputElement).value); }} />
                                <Button size="sm" variant="outline" className="h-7 text-xs rounded-none px-2" onClick={() => { const input = document.getElementById(`tracking-${order.id}`) as HTMLInputElement; if (input?.value) updateTrackingNumber(order.id, input.value); }}>Save</Button>
                              </div>
                            ) : order.tracking_number ? <span className="text-xs text-muted-foreground">{order.tracking_number}</span> : null}
                          </td>
                        </tr>
                      ))}
                      {orders.length === 0 && <tr><td colSpan={7} className="px-4 py-12 text-center text-muted-foreground">No orders yet.</td></tr>}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

        </main>
      </div>
    </div>
  );
};

export default AdminDashboard;
