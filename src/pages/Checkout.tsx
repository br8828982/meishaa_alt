import { useState, useEffect } from "react";
import { Minus, Plus, Loader2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import CheckoutHeader from "../components/header/CheckoutHeader";
import Footer from "../components/footer/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useCart } from "@/contexts/CartContext";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";

interface SavedAddress {
  id: string;
  label: string | null;
  full_name: string | null;
  phone: string | null;
  address_line1: string;
  address_line2: string | null;
  city: string;
  state: string | null;
  postal_code: string;
  country: string;
}

const Checkout = () => {
  const navigate = useNavigate();
  const { cartItems, updateQuantity, subtotal } = useCart();
  const { toast } = useToast();
  const { user } = useAuth();
  const [showDiscountInput, setShowDiscountInput] = useState(false);
  const [discountCode, setDiscountCode] = useState("");
  const [discountAmount, setDiscountAmount] = useState(0);
  const [discountMessage, setDiscountMessage] = useState("");
  const [couponId, setCouponId] = useState<string | null>(null);
  const [applyingCoupon, setApplyingCoupon] = useState(false);
  const [customerDetails, setCustomerDetails] = useState({
    email: "", firstName: "", lastName: "", phone: ""
  });
  const [shippingAddress, setShippingAddress] = useState({
    address: "", city: "", postalCode: "", country: ""
  });
  const [shippingOption, setShippingOption] = useState("standard");
  const [isProcessing, setIsProcessing] = useState(false);
  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(null);

  // Fetch saved addresses and pre-fill user info
  useEffect(() => {
    if (!user) return;

    // Pre-fill email
    setCustomerDetails(prev => ({ ...prev, email: user.email || "" }));

    const fetchAddresses = async () => {
      const { data } = await supabase
        .from("addresses")
        .select("*")
        .eq("user_id", user.id)
        .order("is_default", { ascending: false });
      
      if (data && data.length > 0) {
        setSavedAddresses(data);
        // Auto-select default address
        const defaultAddr = data.find(a => a.is_default) || data[0];
        selectAddress(defaultAddr);
      }
    };

    const fetchProfile = async () => {
      const { data } = await supabase
        .from("profiles")
        .select("display_name, phone")
        .eq("user_id", user.id)
        .maybeSingle();
      
      if (data) {
        const names = (data.display_name || "").split(" ");
        setCustomerDetails(prev => ({
          ...prev,
          firstName: prev.firstName || names[0] || "",
          lastName: prev.lastName || names.slice(1).join(" ") || "",
          phone: prev.phone || data.phone || "",
        }));
      }
    };

    fetchAddresses();
    fetchProfile();
  }, [user]);

  const selectAddress = (addr: SavedAddress) => {
    setSelectedAddressId(addr.id);
    setShippingAddress({
      address: addr.address_line1,
      city: addr.city,
      postalCode: addr.postal_code,
      country: addr.country,
    });
    if (addr.full_name) {
      const names = addr.full_name.split(" ");
      setCustomerDetails(prev => ({
        ...prev,
        firstName: names[0] || prev.firstName,
        lastName: names.slice(1).join(" ") || prev.lastName,
        phone: addr.phone || prev.phone,
      }));
    }
  };

  const handleNewAddress = () => {
    setSelectedAddressId(null);
    setShippingAddress({ address: "", city: "", postalCode: "", country: "" });
  };

  const getShippingCost = () => {
    if (shippingOption === "express") return 1500;
    if (shippingOption === "overnight") return 3500;
    return 0;
  };

  const shipping = getShippingCost();
  const total = subtotal - discountAmount + shipping;

  const applyCoupon = async () => {
    if (!discountCode.trim()) return;
    setApplyingCoupon(true);
    try {
      const { data, error } = await supabase.functions.invoke("validate-coupon", {
        body: { code: discountCode, subtotal },
      });
      if (error) throw error;
      if (data?.error) {
        toast({ title: "Invalid coupon", description: data.error, variant: "destructive" });
        setDiscountAmount(0);
        setCouponId(null);
        setDiscountMessage("");
      } else if (data?.valid) {
        setDiscountAmount(data.discount);
        setCouponId(data.coupon_id);
        setDiscountMessage(data.message);
        toast({ title: "Coupon applied!", description: data.message });
      }
    } catch (err: any) {
      toast({ title: "Error", description: "Could not validate coupon", variant: "destructive" });
    } finally {
      setApplyingCoupon(false);
    }
  };

  const removeCoupon = () => {
    setDiscountCode("");
    setDiscountAmount(0);
    setCouponId(null);
    setDiscountMessage("");
  };

  const handleCompleteOrder = async () => {
    if (!customerDetails.email || !customerDetails.firstName || !customerDetails.lastName) {
      toast({ title: "Missing info", description: "Please fill in all required fields.", variant: "destructive" });
      return;
    }
    if (!shippingAddress.address || !shippingAddress.city || !shippingAddress.postalCode || !shippingAddress.country) {
      toast({ title: "Missing address", description: "Please fill in your shipping address.", variant: "destructive" });
      return;
    }
    if (cartItems.length === 0) {
      toast({ title: "Cart empty", description: "Add items to your bag first.", variant: "destructive" });
      return;
    }

    setIsProcessing(true);
    try {
      const checkoutItems = cartItems.map(item => ({
        id: item.id,
        name: item.name,
        price: item.price,
        quantity: item.quantity,
        image: item.image,
      }));

      const { data, error } = await supabase.functions.invoke("create-checkout", {
        body: {
          items: checkoutItems,
          customerDetails,
          shippingAddress,
          shippingOption,
        },
      });

      if (error) throw error;
      if (data?.url) {
        // Store items in sessionStorage so verify-payment can use them
        sessionStorage.setItem("checkout_items", JSON.stringify(checkoutItems));
        window.location.href = data.url;
      } else {
        throw new Error("No checkout URL returned");
      }
    } catch (err: any) {
      console.error("Checkout error:", err);
      toast({ title: "Checkout failed", description: err.message || "Please try again.", variant: "destructive" });
    } finally {
      setIsProcessing(false);
    }
  };

  if (cartItems.length === 0) {
    return (
      <div className="min-h-screen bg-background">
        <CheckoutHeader />
        <main className="pt-6 pb-12">
          <div className="max-w-2xl mx-auto px-6 text-center py-24">
            <h1 className="text-2xl font-light text-foreground mb-4">Your bag is empty</h1>
            <p className="text-muted-foreground mb-8">Add some items to your bag to proceed.</p>
            <Button onClick={() => navigate("/")} className="rounded-none">Continue Shopping</Button>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <CheckoutHeader />
      <main className="pt-6 pb-12">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

            {/* Order Summary */}
            <div className="lg:col-span-1 lg:order-2">
              <div className="bg-muted/20 p-8 rounded-none sticky top-6">
                <h2 className="text-lg font-light text-foreground mb-6">Order Summary</h2>
                <div className="space-y-6">
                  {cartItems.map((item) => (
                    <div key={item.id} className="flex gap-4">
                      <div className="w-20 h-20 bg-muted rounded-none overflow-hidden">
                        <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                      </div>
                      <div className="flex-1">
                        <h3 className="font-light text-foreground">{item.name}</h3>
                        <div className="flex items-center gap-2 mt-2">
                          <Button variant="outline" size="sm" onClick={() => updateQuantity(item.id, item.quantity - 1)} className="h-8 w-8 p-0 rounded-none border-muted-foreground/20">
                            <Minus className="h-3 w-3" />
                          </Button>
                          <span className="text-sm font-medium text-foreground min-w-[2ch] text-center">{item.quantity}</span>
                          <Button variant="outline" size="sm" onClick={() => updateQuantity(item.id, item.quantity + 1)} className="h-8 w-8 p-0 rounded-none border-muted-foreground/20">
                            <Plus className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                      <div className="text-foreground font-medium">₹{(item.price * item.quantity).toFixed(0)}</div>
                    </div>
                  ))}
                </div>

                {/* Discount */}
                <div className="mt-8 pt-6 border-t border-muted-foreground/20">
                  {!showDiscountInput ? (
                    <button onClick={() => setShowDiscountInput(true)} className="text-sm text-foreground underline hover:no-underline">Discount code</button>
                  ) : discountAmount > 0 ? (
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="text-sm font-medium text-green-700 bg-green-50 px-2 py-1">{discountCode.toUpperCase()}</span>
                        <p className="text-xs text-muted-foreground mt-1">{discountMessage}</p>
                      </div>
                      <button onClick={removeCoupon} className="text-xs text-destructive underline">Remove</button>
                    </div>
                  ) : (
                    <div className="flex gap-2">
                      <Input value={discountCode} onChange={(e) => setDiscountCode(e.target.value)} placeholder="Enter code" className="flex-1 rounded-none" onKeyDown={e => e.key === "Enter" && applyCoupon()} />
                      <button onClick={applyCoupon} disabled={applyingCoupon} className="text-sm text-foreground underline hover:no-underline px-2">
                        {applyingCoupon ? "..." : "Apply"}
                      </button>
                    </div>
                  )}
                </div>

                <div className="border-t border-muted-foreground/20 mt-4 pt-6 space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Subtotal</span>
                    <span className="text-foreground">₹{subtotal.toFixed(0)}</span>
                  </div>
                  {discountAmount > 0 && (
                    <div className="flex justify-between text-sm">
                      <span className="text-green-700">Discount</span>
                      <span className="text-green-700">-₹{discountAmount.toFixed(0)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Shipping</span>
                    <span className="text-foreground">{shipping === 0 ? "Free" : `₹${shipping}`}</span>
                  </div>
                  <div className="flex justify-between text-base font-medium pt-2 border-t border-muted-foreground/20">
                    <span className="text-foreground">Total</span>
                    <span className="text-foreground">₹{total.toFixed(0)}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Forms */}
            <div className="lg:col-span-2 lg:order-1 space-y-8">
              {/* Customer Details */}
              <div className="bg-muted/20 p-8 rounded-none">
                <h2 className="text-lg font-light text-foreground mb-6">Customer Details</h2>
                <div className="space-y-6">
                  <div>
                    <Label htmlFor="email" className="text-sm font-light text-foreground">Email Address *</Label>
                    <Input id="email" type="email" value={customerDetails.email} onChange={(e) => setCustomerDetails(p => ({ ...p, email: e.target.value }))} className="mt-2 rounded-none" placeholder="Enter your email" />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label className="text-sm font-light text-foreground">First Name *</Label>
                      <Input value={customerDetails.firstName} onChange={(e) => setCustomerDetails(p => ({ ...p, firstName: e.target.value }))} className="mt-2 rounded-none" placeholder="First name" />
                    </div>
                    <div>
                      <Label className="text-sm font-light text-foreground">Last Name *</Label>
                      <Input value={customerDetails.lastName} onChange={(e) => setCustomerDetails(p => ({ ...p, lastName: e.target.value }))} className="mt-2 rounded-none" placeholder="Last name" />
                    </div>
                  </div>
                  <div>
                    <Label className="text-sm font-light text-foreground">Phone Number</Label>
                    <Input type="tel" value={customerDetails.phone} onChange={(e) => setCustomerDetails(p => ({ ...p, phone: e.target.value }))} className="mt-2 rounded-none" placeholder="Phone number" />
                  </div>

                  {/* Shipping Address */}
                  <div className="border-t border-muted-foreground/20 pt-6 mt-8">
                    <h3 className="text-base font-light text-foreground mb-4">Shipping Address</h3>

                    {/* Saved Address Selector */}
                    {savedAddresses.length > 0 && (
                      <div className="mb-6">
                        <Label className="text-sm font-light text-muted-foreground mb-3 block">Saved Addresses</Label>
                        <div className="space-y-2">
                          {savedAddresses.map((addr) => (
                            <button
                              key={addr.id}
                              type="button"
                              onClick={() => selectAddress(addr)}
                              className={`w-full text-left p-4 border transition-colors ${
                                selectedAddressId === addr.id
                                  ? "border-foreground bg-muted/40"
                                  : "border-muted-foreground/20 hover:border-muted-foreground/40"
                              }`}
                            >
                              <div className="flex items-center justify-between">
                                <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                                  {addr.label || "Address"}
                                </span>
                                {selectedAddressId === addr.id && (
                                  <span className="text-xs text-foreground">Selected</span>
                                )}
                              </div>
                              <p className="text-sm text-foreground mt-1">
                                {addr.full_name && `${addr.full_name}, `}
                                {addr.address_line1}, {addr.city}, {addr.postal_code}, {addr.country}
                              </p>
                            </button>
                          ))}
                          <button
                            type="button"
                            onClick={handleNewAddress}
                            className={`w-full text-left p-4 border border-dashed transition-colors ${
                              selectedAddressId === null
                                ? "border-foreground bg-muted/40"
                                : "border-muted-foreground/20 hover:border-muted-foreground/40"
                            }`}
                          >
                            <span className="text-sm text-foreground">+ Use a new address</span>
                          </button>
                        </div>
                      </div>
                    )}

                    <div className="space-y-4">
                      <div>
                        <Label className="text-sm font-light text-foreground">Address *</Label>
                        <Input value={shippingAddress.address} onChange={(e) => { setSelectedAddressId(null); setShippingAddress(p => ({ ...p, address: e.target.value })); }} className="mt-2 rounded-none" placeholder="Street address" />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <Label className="text-sm font-light text-foreground">City *</Label>
                          <Input value={shippingAddress.city} onChange={(e) => { setSelectedAddressId(null); setShippingAddress(p => ({ ...p, city: e.target.value })); }} className="mt-2 rounded-none" placeholder="City" />
                        </div>
                        <div>
                          <Label className="text-sm font-light text-foreground">Postal Code *</Label>
                          <Input value={shippingAddress.postalCode} onChange={(e) => { setSelectedAddressId(null); setShippingAddress(p => ({ ...p, postalCode: e.target.value })); }} className="mt-2 rounded-none" placeholder="Postal code" />
                        </div>
                      </div>
                      <div>
                        <Label className="text-sm font-light text-foreground">Country *</Label>
                        <Input value={shippingAddress.country} onChange={(e) => { setSelectedAddressId(null); setShippingAddress(p => ({ ...p, country: e.target.value })); }} className="mt-2 rounded-none" placeholder="Country" />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Shipping Options */}
              <div className="bg-muted/20 p-8 rounded-none">
                <h2 className="text-lg font-light text-foreground mb-6">Shipping Method</h2>
                <RadioGroup value={shippingOption} onValueChange={setShippingOption} className="space-y-3">
                  <div className="flex items-center justify-between p-4 border border-muted-foreground/20">
                    <div className="flex items-center space-x-3">
                      <RadioGroupItem value="standard" id="standard" />
                      <Label htmlFor="standard" className="font-light cursor-pointer">
                        <span className="block text-foreground">Standard Shipping</span>
                        <span className="text-xs text-muted-foreground">5-7 business days</span>
                      </Label>
                    </div>
                    <span className="text-sm text-foreground">Free</span>
                  </div>
                  <div className="flex items-center justify-between p-4 border border-muted-foreground/20">
                    <div className="flex items-center space-x-3">
                      <RadioGroupItem value="express" id="express" />
                      <Label htmlFor="express" className="font-light cursor-pointer">
                        <span className="block text-foreground">Express Shipping</span>
                        <span className="text-xs text-muted-foreground">2-3 business days</span>
                      </Label>
                    </div>
                    <span className="text-sm text-foreground">₹1,500</span>
                  </div>
                  <div className="flex items-center justify-between p-4 border border-muted-foreground/20">
                    <div className="flex items-center space-x-3">
                      <RadioGroupItem value="overnight" id="overnight" />
                      <Label htmlFor="overnight" className="font-light cursor-pointer">
                        <span className="block text-foreground">Overnight Shipping</span>
                        <span className="text-xs text-muted-foreground">Next business day</span>
                      </Label>
                    </div>
                    <span className="text-sm text-foreground">₹3,500</span>
                  </div>
                </RadioGroup>
              </div>

              {/* Pay Button */}
              <Button
                onClick={handleCompleteOrder}
                disabled={isProcessing}
                className="w-full py-6 rounded-none text-base font-light"
              >
                {isProcessing ? (
                  <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Processing...</>
                ) : (
                  `Pay ₹${total.toFixed(0)}`
                )}
              </Button>

              <p className="text-xs text-muted-foreground text-center">
                You will be redirected to Stripe for secure payment processing.
              </p>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default Checkout;
