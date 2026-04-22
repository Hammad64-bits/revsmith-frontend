import { NextRequest, NextResponse } from "next/server";
import axios from "axios";

export async function POST(request: NextRequest) {
  try {
    const { customerId } = await request.json();
    
    if (!customerId) {
      return NextResponse.json(
        { error: 'Customer ID is required' },
        { status: 400 }
      );
    }

    console.log('customerId in the route.ts:----------->', customerId);
    
    const response = await axios.get(`https://api.stripe.com/v1/customers/${customerId}`, {
      auth: {
        username: process.env.STRIPE_SECRET_KEY || '',
        password: '', // Stripe API only uses the username for auth
      },
      headers: {
        'Content-Type': 'application/json',
      },
    });

    console.log('Customer details in the route.ts:----------->', response.data);
    return NextResponse.json(response.data);
  } catch (error: any) {
    console.error('Error fetching customer details:', error.response?.data || error.message);
    return NextResponse.json(
      { error: 'Failed to fetch customer details', details: error.response?.data || error.message },
      { status: error.response?.status || 500 }
    );
  }
}



