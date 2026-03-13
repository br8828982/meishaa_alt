import { useEffect, useState } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { Check, Package, Loader2 } from "lucide-react";
import Header from "@/components/header/Header";
import Footer from "@/components/footer/Footer";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useCart } from "@/contexts/CartContext";

const OrderSuccess = () => {
  const [searchParams] = useSearchParams();
  const sessionId = searchParams.get("session_id");
  const { clearCart } = useCart();
  const [verified, setVerified] = useState(false);
  const [verifying, setVerifying] = useState(true);
  const [orderId, setOrderId] = useState<string | null>(null);

  useEffect(() => {
    const verifyPayment = async () => {
      if (!sessionId) {
        setVerifying(false);
        return;
      }

      try {
        // Get items from sessionStorage
        const storedItems = sessionStorage.getItem("checkout_items");
        const items = storedItems ? JSON.parse(storedItems) : [];

        const { data } = await supabase.functions.invoke("verify-payment", {
          body: { session_id: sessionId, items },
        });

        if (data?.success) {
          setVerified(true);
          setOrderId(data.orderId);
          clearCart();
          sessionStorage.removeItem("checkout_items");

          // Trigger admin notification
          if (data.orderId) {
            await supabase.functions.invoke("notify-order", {
              body: { order_id: data.orderId },
            });
          }
        }
      } catch (err) {
        console.error("Verify error:", err);
      } finally {
        setVerifying(false);
      }
    };

    verifyPayment();
  }, [sessionId]);

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="pt-32 pb-24">
        <div className="max-w-xl mx-auto px-6 text-center">
          {verifying ? (
            <div className="py-16">
              <Loader2 className="h-12 w-12 animate-spin mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground">Verifying your payment...</p>
            </div>
          ) : verified ? (
            <>
              <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-6">
                <Check className="h-8 w-8 text-primary" />
              </div>
              <h1 className="text-3xl font-light text-foreground mb-3">Thank you for your order</h1>
              {orderId && (
                <p className="text-muted-foreground mb-2">
                  Order #{orderId.slice(0, 8).toUpperCase()}
                </p>
              )}
              <p className="text-muted-foreground mb-8">
                We've sent a confirmation to your email. We'll notify you when your order ships.
              </p>
              <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground mb-8">
                <Package className="h-4 w-4" />
                <span>Estimated delivery: 5-7 business days</span>
              </div>
              <Link to="/">
                <Button className="rounded-none">Continue Shopping</Button>
              </Link>
            </>
          ) : (
            <>
              <h1 className="text-2xl font-light text-foreground mb-4">Something went wrong</h1>
              <p className="text-muted-foreground mb-8">
                We couldn't verify your payment. If you were charged, please contact our support team.
              </p>
              <Link to="/">
                <Button className="rounded-none">Go Home</Button>
              </Link>
            </>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default OrderSuccess;
