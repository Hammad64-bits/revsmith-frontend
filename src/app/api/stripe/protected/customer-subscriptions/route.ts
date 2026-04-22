import { NextRequest, NextResponse } from "next/server";
import axios from "axios";

interface StripeProduct {
  id: string;
  name: string;
  description: string;
}

interface StripeSubscription {
  id: string;
  created: number;
  status: string;
  current_period_start: number;
  current_period_end: number;
  cancel_at_period_end: boolean;
  items: {
    data: Array<{
      price: {
        product: string | StripeProduct;
        unit_amount: number;
        currency: string;
        recurring: {
          interval: string;
        };
      };
    }>;
  };
}

interface StripeSubscriptionsResponse {
  data: StripeSubscription[];
  has_more: boolean;
  total_count: number;
  url: string;
}

function isStripeProduct(data: any): data is StripeProduct {
  return data &&
    typeof data === 'object' &&
    typeof data.id === 'string' &&
    typeof data.name === 'string' &&
    typeof data.description === 'string';
}

export async function POST(request: NextRequest) {
  try {
    const { customerId } = await request.json();
    
    if (!customerId) {
      return NextResponse.json(
        { error: 'Customer ID is required' },
        { status: 400 }
      );
    }

    // Fetch all subscriptions with appropriate expansion level
    // Include both active and past subscriptions
    const subscriptionsResponse = await axios.get<StripeSubscriptionsResponse>(
      `https://api.stripe.com/v1/subscriptions?customer=${customerId}&expand[]=data.items.data.price&status=all&limit=100`,
      {
        auth: {
          username: process.env.STRIPE_SECRET_KEY || '',
          password: '',
        },
        headers: {
          'Content-Type': 'application/json',
        },
      }
    );

    // Fetch product details separately for each subscription
    const subscriptions = subscriptionsResponse.data;
    if (subscriptions.data) {
      // Sort subscriptions by created date (newest first)
      subscriptions.data.sort((a, b) => (b.created || 0) - (a.created || 0));

      for (const subscription of subscriptions.data) {
        for (const item of subscription.items.data) {
          if (typeof item.price.product === 'string') {
            const productResponse = await axios.get(
              `https://api.stripe.com/v1/products/${item.price.product}`,
              {
                auth: {
                  username: process.env.STRIPE_SECRET_KEY || '',
                  password: '',
                },
                headers: {
                  'Content-Type': 'application/json',
                },
              }
            );
            const productData = productResponse.data;
            if (isStripeProduct(productData)) {
              item.price.product = productData;
            }
          }
        }
      }
    }

    // Fetch payment methods
    const paymentMethodsResponse = await axios.get(
      `https://api.stripe.com/v1/payment_methods?customer=${customerId}&type=card`,
      {
        auth: {
          username: process.env.STRIPE_SECRET_KEY || '',
          password: '',
        },
        headers: {
          'Content-Type': 'application/json',
        },
      }
    );

    // Fetch recent invoices
    const invoicesResponse = await axios.get(
      `https://api.stripe.com/v1/invoices?customer=${customerId}&limit=5`,
      {
        auth: {
          username: process.env.STRIPE_SECRET_KEY || '',
          password: '',
        },
        headers: {
          'Content-Type': 'application/json',
        },
      }
    );

    return NextResponse.json({
      subscriptions: subscriptionsResponse.data,
      paymentMethods: paymentMethodsResponse.data,
      recentInvoices: invoicesResponse.data,
    });
  } catch (error: any) {
    console.error('Error fetching customer details:', error.response?.data || error.message);
    return NextResponse.json(
      { error: 'Failed to fetch customer details', details: error.response?.data || error.message },
      { status: error.response?.status || 500 }
    );
  }
} 