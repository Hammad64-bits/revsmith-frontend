// get-stripe-products.ts
import Stripe from "https://esm.sh/stripe@13.6.0?target=deno";
// Initialize Stripe
const stripe = new Stripe(Deno.env.get("STRIPE_SECRET_KEY"), {
  apiVersion: "2023-10-16",
  httpClient: Stripe.createFetchHttpClient()
});
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS"
};

Deno.serve(async (req) => {
  console.log("get stripe products was called");
  
  // Handle CORS preflight request
  if (req.method === "OPTIONS") {
    return new Response("ok", {
      headers: corsHeaders
    });
  }

  try {
    // Get products with prices
    const products = await stripe.products.list({
      expand: ["data.default_price"],
      active: true
    });

    console.log("Raw products from Stripe:", JSON.stringify(products, null, 2));

    // Format the products data
    const formattedProducts = products.data.map((product) => {
      const price = product.default_price;
      if (!price || typeof price === 'string') {
        console.error(`Invalid price for product ${product.id}:`, price);
        return null;
      }

      return {
        id: product.id,
        name: product.name,
        description: product.description || "",
        image: product.images?.[0] || null,
        metadata: product.metadata,
        features: product.features?.map((feature) => feature.name) || [],
        price: {
          id: price.id,
          currency: price.currency,
          unit_amount: price.unit_amount,
          interval: price.type === "recurring" ? price.recurring?.interval : null,
          interval_count: price.type === "recurring" ? price.recurring?.interval_count : null
        }
      };
    }).filter(Boolean); // Remove any null entries

    console.log("Formatted products:", JSON.stringify(formattedProducts, null, 2));

    // Add free plan
    const allProducts = [
      {
        id: "free",
        name: "Free Plan",
        description: "Basic features for small projects",
        image: null,
        metadata: {},
        features: [
          "1 Chatbot",
          "100 Messages/month",
          "Basic customization"
        ],
        price: {
          id: "free",
          currency: "usd",
          unit_amount: 0,
          interval: "month",
          interval_count: 1
        }
      },
      ...formattedProducts
    ];

    return new Response(JSON.stringify({
      products: allProducts
    }), {
      headers: {
        ...corsHeaders,
        "Content-Type": "application/json"
      },
      status: 200
    });
  } catch (error) {
    console.error("Error fetching products:", error);
    return new Response(JSON.stringify({
      error: error instanceof Error ? error.message : "Unknown error occurred"
    }), {
      headers: {
        ...corsHeaders,
        "Content-Type": "application/json"
      },
      status: 400
    });
  }
});
