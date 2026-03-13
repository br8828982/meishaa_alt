import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { code, subtotal } = await req.json();

    if (!code || typeof code !== 'string' || code.length > 50) {
      return new Response(JSON.stringify({ valid: false, error: "Invalid coupon code" }), {
        status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { data: coupon, error } = await supabase
      .from("coupons")
      .select("*")
      .eq("code", code.toUpperCase().trim())
      .eq("is_active", true)
      .maybeSingle();

    if (error || !coupon) {
      return new Response(JSON.stringify({ valid: false, error: "Invalid coupon code" }), {
        status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Check expiry
    if (coupon.expires_at && new Date(coupon.expires_at) < new Date()) {
      return new Response(JSON.stringify({ valid: false, error: "This coupon has expired" }), {
        status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Check max uses
    if (coupon.max_uses !== null && coupon.used_count >= coupon.max_uses) {
      return new Response(JSON.stringify({ valid: false, error: "This coupon has reached its usage limit" }), {
        status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Check minimum order
    if (subtotal < (coupon.min_order_amount || 0)) {
      return new Response(JSON.stringify({ 
        valid: false,
        error: `Minimum order of ₹${coupon.min_order_amount} required for this coupon` 
      }), {
        status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Calculate discount
    let discount = 0;
    if (coupon.discount_type === "percentage") {
      discount = Math.round(subtotal * (coupon.discount_value / 100));
    } else {
      discount = Math.min(coupon.discount_value, subtotal);
    }

    return new Response(JSON.stringify({
      valid: true,
      discount,
      discount_type: coupon.discount_type,
      discount_value: coupon.discount_value,
      coupon_id: coupon.id,
      message: coupon.discount_type === "percentage" 
        ? `${coupon.discount_value}% off applied!` 
        : `₹${coupon.discount_value} off applied!`,
    }), {
      status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ valid: false, error: "Server error" }), {
      status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
