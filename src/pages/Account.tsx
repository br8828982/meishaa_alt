import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import Header from "@/components/header/Header";
import Footer from "@/components/footer/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { User, MapPin, Lock, Package, Plus, Trash2, Edit2 } from "lucide-react";

interface Address {
  id: string;
  label: string;
  full_name: string | null;
  phone: string | null;
  address_line1: string;
  address_line2: string | null;
  city: string;
  state: string | null;
  postal_code: string;
  country: string;
  is_default: boolean;
}

interface Order {
  id: string;
  status: string;
  total: number;
  created_at: string;
  tracking_number: string | null;
  customer_email: string;
}

const Account = () => {
  const { user, loading, signOut } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [searchParams] = useSearchParams();
  const tabFromUrl = searchParams.get("tab");
  const [activeTab, setActiveTab] = useState(tabFromUrl || "profile");

  useEffect(() => {
    if (tabFromUrl) setActiveTab(tabFromUrl);
  }, [tabFromUrl]);

  // Profile state
  const [displayName, setDisplayName] = useState("");
  const [phone, setPhone] = useState("");
  const [saving, setSaving] = useState(false);

  // Password state
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [changingPassword, setChangingPassword] = useState(false);

  // Addresses state
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [editingAddress, setEditingAddress] = useState<Address | null>(null);
  const [addressForm, setAddressForm] = useState({
    label: "Home", full_name: "", phone: "", address_line1: "",
    address_line2: "", city: "", state: "", postal_code: "", country: "India",
  });

  // Orders state
  const [orders, setOrders] = useState<Order[]>([]);

  useEffect(() => {
    if (!loading && !user) {
      navigate("/auth");
    }
  }, [user, loading, navigate]);

  useEffect(() => {
    if (user) {
      fetchProfile();
      fetchAddresses();
      fetchOrders();
    }
  }, [user]);

  const fetchProfile = async () => {
    const { data } = await supabase
      .from("profiles")
      .select("display_name, phone")
      .eq("user_id", user!.id)
      .maybeSingle();
    if (data) {
      setDisplayName(data.display_name || "");
      setPhone(data.phone || "");
    }
  };

  const fetchAddresses = async () => {
    const { data } = await supabase
      .from("addresses")
      .select("*")
      .eq("user_id", user!.id)
      .order("is_default", { ascending: false });
    if (data) setAddresses(data as Address[]);
  };

  const fetchOrders = async () => {
    const { data } = await supabase
      .from("orders")
      .select("id, status, total, created_at, tracking_number, customer_email")
      .eq("user_id", user!.id)
      .order("created_at", { ascending: false });
    if (data) setOrders(data);
  };

  const handleSaveProfile = async () => {
    setSaving(true);
    const { error } = await supabase
      .from("profiles")
      .update({ display_name: displayName, phone })
      .eq("user_id", user!.id);
    setSaving(false);
    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Profile updated!" });
    }
  };

  const handleChangePassword = async () => {
    if (newPassword !== confirmPassword) {
      toast({ title: "Passwords don't match", variant: "destructive" });
      return;
    }
    if (newPassword.length < 6) {
      toast({ title: "Password must be at least 6 characters", variant: "destructive" });
      return;
    }
    setChangingPassword(true);
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    setChangingPassword(false);
    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Password updated!" });
      setNewPassword("");
      setConfirmPassword("");
    }
  };

  const resetAddressForm = () => {
    setAddressForm({ label: "Home", full_name: "", phone: "", address_line1: "", address_line2: "", city: "", state: "", postal_code: "", country: "India" });
    setEditingAddress(null);
    setShowAddressForm(false);
  };

  const handleSaveAddress = async () => {
    if (!addressForm.address_line1 || !addressForm.city || !addressForm.postal_code) {
      toast({ title: "Please fill required fields", variant: "destructive" });
      return;
    }
    if (editingAddress) {
      const { error } = await supabase
        .from("addresses")
        .update(addressForm)
        .eq("id", editingAddress.id);
      if (error) toast({ title: "Error", description: error.message, variant: "destructive" });
      else toast({ title: "Address updated!" });
    } else {
      const { error } = await supabase
        .from("addresses")
        .insert({ ...addressForm, user_id: user!.id });
      if (error) toast({ title: "Error", description: error.message, variant: "destructive" });
      else toast({ title: "Address added!" });
    }
    resetAddressForm();
    fetchAddresses();
  };

  const handleDeleteAddress = async (id: string) => {
    await supabase.from("addresses").delete().eq("id", id);
    fetchAddresses();
    toast({ title: "Address removed" });
  };

  const editAddress = (addr: Address) => {
    setAddressForm({
      label: addr.label || "Home",
      full_name: addr.full_name || "",
      phone: addr.phone || "",
      address_line1: addr.address_line1,
      address_line2: addr.address_line2 || "",
      city: addr.city,
      state: addr.state || "",
      postal_code: addr.postal_code,
      country: addr.country,
    });
    setEditingAddress(addr);
    setShowAddressForm(true);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "paid": return "text-green-600 bg-green-50";
      case "shipped": return "text-blue-600 bg-blue-50";
      case "delivered": return "text-emerald-600 bg-emerald-50";
      case "cancelled": return "text-red-600 bg-red-50";
      default: return "text-amber-600 bg-amber-50";
    }
  };

  const handleSignOut = async () => {
    await signOut();
    navigate("/");
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="flex items-center justify-center py-32">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="max-w-4xl mx-auto px-6 py-12">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="font-display text-2xl tracking-wide text-foreground">My Account</h1>
            <p className="text-sm text-muted-foreground mt-1">{user?.email}</p>
          </div>
          <Button variant="outline" size="sm" className="rounded-none" onClick={handleSignOut}>
            Sign Out
          </Button>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="w-full justify-start rounded-none border-b bg-transparent p-0 h-auto overflow-x-auto flex-nowrap">
            <TabsTrigger value="profile" className="rounded-none border-b-2 border-transparent data-[state=active]:border-foreground data-[state=active]:bg-transparent px-3 sm:px-4 pb-3 text-xs sm:text-sm whitespace-nowrap">
              <User className="w-4 h-4 mr-1 sm:mr-2 shrink-0" /> Profile
            </TabsTrigger>
            <TabsTrigger value="orders" className="rounded-none border-b-2 border-transparent data-[state=active]:border-foreground data-[state=active]:bg-transparent px-3 sm:px-4 pb-3 text-xs sm:text-sm whitespace-nowrap">
              <Package className="w-4 h-4 mr-1 sm:mr-2 shrink-0" /> Orders
            </TabsTrigger>
            <TabsTrigger value="addresses" className="rounded-none border-b-2 border-transparent data-[state=active]:border-foreground data-[state=active]:bg-transparent px-3 sm:px-4 pb-3 text-xs sm:text-sm whitespace-nowrap">
              <MapPin className="w-4 h-4 mr-1 sm:mr-2 shrink-0" /> Addresses
            </TabsTrigger>
            <TabsTrigger value="security" className="rounded-none border-b-2 border-transparent data-[state=active]:border-foreground data-[state=active]:bg-transparent px-3 sm:px-4 pb-3 text-xs sm:text-sm whitespace-nowrap">
              <Lock className="w-4 h-4 mr-1 sm:mr-2 shrink-0" /> Security
            </TabsTrigger>
          </TabsList>

          {/* Profile Tab */}
          <TabsContent value="profile">
            <Card className="rounded-none border-border">
              <CardHeader><CardTitle className="text-lg font-light">Personal Information</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label className="text-sm font-light">Full Name</Label>
                  <Input value={displayName} onChange={e => setDisplayName(e.target.value)} className="mt-1 rounded-none" />
                </div>
                <div>
                  <Label className="text-sm font-light">Email</Label>
                  <Input value={user?.email || ""} disabled className="mt-1 rounded-none bg-muted" />
                  <p className="text-xs text-muted-foreground mt-1">Contact support to change your email</p>
                </div>
                <div>
                  <Label className="text-sm font-light">Phone</Label>
                  <Input value={phone} onChange={e => setPhone(e.target.value)} placeholder="+91 98765 43210" className="mt-1 rounded-none" />
                </div>
                <Button onClick={handleSaveProfile} disabled={saving} className="rounded-none">
                  {saving ? "Saving..." : "Save Changes"}
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Orders Tab */}
          <TabsContent value="orders">
            <Card className="rounded-none border-border">
              <CardHeader><CardTitle className="text-lg font-light">Order History</CardTitle></CardHeader>
              <CardContent>
                {orders.length === 0 ? (
                  <div className="text-center py-12">
                    <Package className="w-12 h-12 mx-auto text-muted-foreground/40 mb-4" />
                    <p className="text-muted-foreground">No orders yet</p>
                    <Button variant="outline" className="mt-4 rounded-none" onClick={() => navigate("/category/shop")}>
                      Start Shopping
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {orders.map(order => (
                      <div key={order.id} className="border border-border p-4 space-y-2">
                        <div className="flex items-center justify-between">
                          <p className="text-sm font-mono text-muted-foreground">#{order.id.slice(0, 8)}</p>
                          <span className={`text-xs px-2 py-1 rounded-full capitalize ${getStatusColor(order.status)}`}>
                            {order.status}
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-muted-foreground">
                            {new Date(order.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                          </span>
                          <span className="font-medium">₹{order.total.toLocaleString()}</span>
                        </div>
                        {order.tracking_number && (order.status === "shipped" || order.status === "delivered") && (
                          <div className="mt-2 p-3 bg-muted/50 border border-border">
                            <p className="text-xs text-muted-foreground mb-1">Tracking Number</p>
                            <div className="flex items-center justify-between gap-2">
                              <code className="text-sm font-mono font-medium text-foreground">{order.tracking_number}</code>
                              <Button
                                variant="outline"
                                size="sm"
                                className="rounded-none text-xs h-7 px-3"
                                onClick={() => {
                                  navigator.clipboard.writeText(order.tracking_number!);
                                  toast({ title: "Tracking number copied!" });
                                }}
                              >
                                Copy
                              </Button>
                            </div>
                            <p className="text-[0.65rem] text-muted-foreground mt-2">
                              Use this tracking number on your courier's website to track your shipment.
                            </p>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Addresses Tab */}
          <TabsContent value="addresses">
            <Card className="rounded-none border-border">
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="text-lg font-light">Saved Addresses</CardTitle>
                {!showAddressForm && (
                  <Button variant="outline" size="sm" className="rounded-none" onClick={() => setShowAddressForm(true)}>
                    <Plus className="w-4 h-4 mr-1" /> Add Address
                  </Button>
                )}
              </CardHeader>
              <CardContent>
                {showAddressForm && (
                  <div className="border border-border p-4 mb-6 space-y-3">
                    <h3 className="text-sm font-medium">{editingAddress ? "Edit Address" : "New Address"}</h3>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <Label className="text-xs">Label</Label>
                        <Input value={addressForm.label} onChange={e => setAddressForm(f => ({ ...f, label: e.target.value }))} className="mt-1 rounded-none text-sm" placeholder="Home / Office" />
                      </div>
                      <div>
                        <Label className="text-xs">Full Name</Label>
                        <Input value={addressForm.full_name} onChange={e => setAddressForm(f => ({ ...f, full_name: e.target.value }))} className="mt-1 rounded-none text-sm" />
                      </div>
                    </div>
                    <div>
                      <Label className="text-xs">Address Line 1 *</Label>
                      <Input value={addressForm.address_line1} onChange={e => setAddressForm(f => ({ ...f, address_line1: e.target.value }))} className="mt-1 rounded-none text-sm" />
                    </div>
                    <div>
                      <Label className="text-xs">Address Line 2</Label>
                      <Input value={addressForm.address_line2} onChange={e => setAddressForm(f => ({ ...f, address_line2: e.target.value }))} className="mt-1 rounded-none text-sm" />
                    </div>
                    <div className="grid grid-cols-3 gap-3">
                      <div>
                        <Label className="text-xs">City *</Label>
                        <Input value={addressForm.city} onChange={e => setAddressForm(f => ({ ...f, city: e.target.value }))} className="mt-1 rounded-none text-sm" />
                      </div>
                      <div>
                        <Label className="text-xs">State</Label>
                        <Input value={addressForm.state} onChange={e => setAddressForm(f => ({ ...f, state: e.target.value }))} className="mt-1 rounded-none text-sm" />
                      </div>
                      <div>
                        <Label className="text-xs">Postal Code *</Label>
                        <Input value={addressForm.postal_code} onChange={e => setAddressForm(f => ({ ...f, postal_code: e.target.value }))} className="mt-1 rounded-none text-sm" />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <Label className="text-xs">Phone</Label>
                        <Input value={addressForm.phone} onChange={e => setAddressForm(f => ({ ...f, phone: e.target.value }))} className="mt-1 rounded-none text-sm" />
                      </div>
                      <div>
                        <Label className="text-xs">Country</Label>
                        <Input value={addressForm.country} onChange={e => setAddressForm(f => ({ ...f, country: e.target.value }))} className="mt-1 rounded-none text-sm" />
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button size="sm" className="rounded-none" onClick={handleSaveAddress}>Save</Button>
                      <Button size="sm" variant="outline" className="rounded-none" onClick={resetAddressForm}>Cancel</Button>
                    </div>
                  </div>
                )}

                {addresses.length === 0 && !showAddressForm ? (
                  <div className="text-center py-12">
                    <MapPin className="w-12 h-12 mx-auto text-muted-foreground/40 mb-4" />
                    <p className="text-muted-foreground">No saved addresses</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {addresses.map(addr => (
                      <div key={addr.id} className="border border-border p-4 flex justify-between items-start">
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-sm font-medium">{addr.label}</span>
                            {addr.is_default && <span className="text-[0.65rem] px-1.5 py-0.5 bg-primary/10 text-primary">Default</span>}
                          </div>
                          <p className="text-sm text-muted-foreground">
                            {addr.full_name && `${addr.full_name}, `}
                            {addr.address_line1}
                            {addr.address_line2 && `, ${addr.address_line2}`}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            {addr.city}{addr.state && `, ${addr.state}`} - {addr.postal_code}
                          </p>
                          {addr.phone && <p className="text-xs text-muted-foreground mt-1">{addr.phone}</p>}
                        </div>
                        <div className="flex gap-1">
                          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => editAddress(addr)}>
                            <Edit2 className="w-3.5 h-3.5" />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleDeleteAddress(addr.id)}>
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Security Tab */}
          <TabsContent value="security">
            <Card className="rounded-none border-border">
              <CardHeader><CardTitle className="text-lg font-light">Change Password</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label className="text-sm font-light">New Password</Label>
                  <Input type="password" value={newPassword} onChange={e => setNewPassword(e.target.value)} className="mt-1 rounded-none" minLength={6} />
                </div>
                <div>
                  <Label className="text-sm font-light">Confirm New Password</Label>
                  <Input type="password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} className="mt-1 rounded-none" minLength={6} />
                </div>
                <Button onClick={handleChangePassword} disabled={changingPassword || !newPassword} className="rounded-none">
                  {changingPassword ? "Updating..." : "Update Password"}
                </Button>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
      <Footer />
    </div>
  );
};

export default Account;
