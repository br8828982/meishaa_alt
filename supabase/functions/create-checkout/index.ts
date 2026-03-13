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

    const { items, customerDetails, shippingAddress, shippingOption } = await req.json();

    // Try to get authenticated user (optional - guest checkout allowed)
    let userId = null;
    const authHeader = req.headers.get("Authorization");
    if (authHeader) {
      const token = authHeader.replace("Bearer ", "");
      const { data } = await supabaseClient.auth.getUser(token);
      userId = data.user?.id || null;
    }

    // Calculate shipping
    let shippingCost = 0;
    if (shippingOption === "express") shippingCost = 150000; // ₹1,500 in paise
    else if (shippingOption === "overnight") shippingCost = 350000; // ₹3,500 in paise

    // Build line items for Stripe
    const lineItems = items.map((item: any) => ({
      price_data: {
        currency: "inr",
        product_data: {
          name: item.name,
          images: item.image ? [item.image] : [],
        },
        unit_amount: Math.round(item.price * 100), // Convert to paise
      },
      quantity: item.quantity,
    }));

    // Add shipping as a line item if not free
    if (shippingCost > 0) {
      lineItems.push({
        price_data: {
          currency: "inr",
          product_data: {
            name: shippingOption === "express" ? "Express Shipping" : "Overnight Shipping",
            images: [],
          },
          unit_amount: shippingCost,
        },
        quantity: 1,
      });
    }

    // Calculate totals
    const subtotal = items.reduce((sum: number, item: any) => sum + item.price * item.quantity, 0);
    const total = subtotal + shippingCost / 100;

    // Create Stripe checkout session FIRST (don't create order until we have a valid session)
    const session = await stripe.checkout.sessions.create({
      customer_email: customerDetails.email,
      line_items: lineItems,
      mode: "payment",
      success_url: `${req.headers.get("origin")}/order-success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${req.headers.get("origin")}/checkout`,
      metadata: {
        user_id: userId || "",
        customer_email: customerDetails.email,
        customer_first_name: customerDetails.firstName,
        customer_last_name: customerDetails.lastName,
        customer_phone: customerDetails.phone || "",
        shipping_address: shippingAddress.address,
        shipping_city: shippingAddress.city,
        shipping_postal_code: shippingAddress.postalCode,
        shipping_country: shippingAddress.country,
        shipping_option: shippingOption,
        subtotal: subtotal.toString(),
        shipping_cost: (shippingCost / 100).toString(),
        total: total.toString(),
      },
    });

    // Store items in metadata by encoding as JSON string
    // We'll create the order only after payment succeeds (in verify-payment)

    // Save address for logged-in users
    if (userId && shippingAddress.address) {
      const { data: existing } = await supabaseClient
        .from("addresses")
        .select("id")
        .eq("user_id", userId)
        .eq("address_line1", shippingAddress.address)
        .eq("city", shippingAddress.city)
        .eq("postal_code", shippingAddress.postalCode)
        .maybeSingle();

      if (!existing) {
        const { count } = await supabaseClient
          .from("addresses")
          .select("id", { count: "exact", head: true })
          .eq("user_id", userId);

        await supabaseClient.from("addresses").insert({
          user_id: userId,
          full_name: `${customerDetails.firstName} ${customerDetails.lastName}`.trim(),
          phone: customerDetails.phone || null,
          address_line1: shippingAddress.address,
          city: shippingAddress.city,
          postal_code: shippingAddress.postalCode,
          country: shippingAddress.country || "India",
          is_default: (count || 0) === 0,
          label: "Home",
        });
      }
    }

    return new Response(JSON.stringify({ 
      url: session.url, 
      sessionId: session.id,
      // Pass items as a separate storage mechanism - encode in the session
      items: items.map((item: any) => ({
        id: item.id,
        name: item.name,
        price: item.price,
        quantity: item.quantity,
        image: item.image || null,
      })),
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200,
    });
  } catch (error) {
    console.error("Checkout error:", error);
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 500,
    });
  }
});
