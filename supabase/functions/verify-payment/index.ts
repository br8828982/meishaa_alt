import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@18.5.0";
import { createClient } from "npm:@supabase/supabase-js@2.57.2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const stripe = new Stripe(Deno.env.get("STRIPE_SECRET_KEY") || "", {
      apiVersion: "2025-08-27.basil",
    });

    const supabaseClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
      { auth: { persistSession: false } }
    );

    const { session_id, items } = await req.json();

    // Verify payment with Stripe
    const session = await stripe.checkout.sessions.retrieve(session_id);

    if (session.payment_status === "paid") {
      const meta = session.metadata || {};
      
      // Check if order already exists for this session (idempotency)
      const { data: existingOrder } = await supabaseClient
        .from("orders")
        .select("id")
        .eq("stripe_session_id", session_id)
        .maybeSingle();

      if (existingOrder) {
        return new Response(JSON.stringify({ 
          success: true, 
          status: "confirmed", 
          orderId: existingOrder.id 
        }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
          status: 200,
        });
      }

      // Create the order NOW (after payment confirmed)
      const { data: order, error: orderError } = await supabaseClient
        .from("orders")
        .insert({
          user_id: meta.user_id || null,
          status: "confirmed",
          customer_email: meta.customer_email || session.customer_email || "",
          customer_first_name: meta.customer_first_name || null,
          customer_last_name: meta.customer_last_name || null,
          customer_phone: meta.customer_phone || null,
          shipping_address: meta.shipping_address || null,
          shipping_city: meta.shipping_city || null,
          shipping_postal_code: meta.shipping_postal_code || null,
          shipping_country: meta.shipping_country || null,
          subtotal: parseFloat(meta.subtotal || "0"),
          shipping_cost: parseFloat(meta.shipping_cost || "0"),
          total: parseFloat(meta.total || "0"),
          stripe_session_id: session_id,
        })
        .select()
        .single();

      if (orderError) {
        console.error("Order creation error:", orderError);
        throw new Error(`Failed to create order: ${orderError.message}`);
      }

      // Insert order items
      if (items && items.length > 0) {
        const orderItems = items.map((item: any) => ({
          order_id: order.id,
          product_id: item.id,
          product_name: item.name,
          product_image: item.image || null,
          price: item.price,
          quantity: item.quantity,
        }));

        await supabaseClient.from("order_items").insert(orderItems);
      }

      // Deduct stock quantities
      if (items && items.length > 0) {
        for (const item of items) {
          if (item.id) {
            const { data: product } = await supabaseClient
              .from("products")
              .select("stock_quantity")
              .eq("id", item.id)
              .maybeSingle();
            
            if (product) {
              const newQty = Math.max(0, (product.stock_quantity || 0) - item.quantity);
              await supabaseClient
                .from("products")
                .update({ stock_quantity: newQty })
                .eq("id", item.id);
            }
          }
        }
      }

      return new Response(JSON.stringify({ 
        success: true, 
        status: "confirmed", 
        orderId: order.id 
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      });
    }

    return new Response(JSON.stringify({ success: false, status: session.payment_status }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200,
    });
  } catch (error) {
    console.error("Verify payment error:", error);
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 500,
    });
  }
});
