import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@13.6.0?target=deno";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { getFeatureLimitsForPlan, getDefaultFeatureLimits, getResetConfigForPlan, getResetFeatureConsumption } from './plans.ts';
const stripe = new Stripe(Deno.env.get("STRIPE_SECRET_KEY"), {
  apiVersion: '2023-10-16',
  httpClient: Stripe.createFetchHttpClient()
});
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST,OPTIONS'
};
// Utility functions
async function logAndStoreWebhookEvent(supabaseClient, event, data) {
  const { error } = await supabaseClient.from("webhook_events").insert({
    event_type: event.type,
    type: event.type.split('.')[0],
    stripe_event_id: event.id,
    created_at: new Date(event.created * 1000).toISOString(),
    modified_at: new Date(event.created * 1000).toISOString(),
    data,
    client_reference_id: data?.client_reference_id || null
  });
  if (error) {
    console.error('Error logging webhook event:', error);
    throw error;
  }
}
async function updateFeatureCapacity(supabaseClient, organizationId, subscriptionId, options: {
  isAddOn?: boolean;
  oldProductId?: string | null;
  forceProductId?: string | null;
} = {}) {
  try {
    const { 
      isAddOn = false,           // true for add-ons, false for plan replacements/new subscriptions
      oldProductId = null,       // for plan changes - the previous plan's product ID
      forceProductId = null      // override auto-detection of current product ID
    } = options;

    // Get the subscription details to determine the current plan
    const { data: subscription, error: subError } = await supabaseClient
      .from('subscriptions')
      .select('stripe_id')
      .eq('id', subscriptionId)
      .single();

    if (subError || !subscription) {
      console.error('Subscription not found for ID:', subscriptionId, subError);
      throw new Error('Subscription not found');
    }

    // Get current product ID and metadata
    let currentProductId;
    let currentProductMetadata = {};

    if (forceProductId) {
      currentProductId = forceProductId;
      const product = await stripe.products.retrieve(currentProductId);
      currentProductMetadata = product.metadata || {};
    } else {
      // Get the subscription details from Stripe to access product metadata
      const stripeSubscription = await stripe.subscriptions.retrieve(subscription.stripe_id);
      currentProductId = stripeSubscription.items.data[0]?.price.product;
      
      if (!currentProductId) {
        console.error('No product ID found in subscription');
        throw new Error('No product ID found in subscription');
      }

      const product = await stripe.products.retrieve(currentProductId as string);
      currentProductMetadata = product.metadata || {};
    }

    // Get feature limits and reset configuration for current plan
    const currentPlanLimits = getFeatureLimitsForPlan(currentProductId as string, currentProductMetadata);
    const resetConfig = getResetConfigForPlan(currentProductId as string, currentProductMetadata);

    // Get existing subscription_organization record
    const { data: existingOrg, error: orgError } = await supabaseClient
      .from('subscription_organization')
      .select('feature_capacity, feature_consumption')
      .eq('organization_id', organizationId)
      .single();
    
    // If no existing record, create one with current plan limits
    if (orgError || !existingOrg) {
      console.log("Creating new subscription_organization record");
      const { error: insertError } = await supabaseClient
        .from('subscription_organization')
        .insert({
          organization_id: organizationId,
          subscription_id: subscriptionId,
          feature_capacity: currentPlanLimits,
          feature_consumption: getDefaultFeatureLimits()
        });

      if (insertError) {
        console.error('Error creating subscription_organization:', insertError);
        throw new Error('Failed to create subscription_organization record');
      }

      return {
        oldCapacity: getDefaultFeatureLimits(),
        newCapacity: currentPlanLimits,
        difference: currentPlanLimits
      };
    }

    let updatedCapacity;
    let capacityDifference;

    if (oldProductId) {
      // PLAN CHANGE: Calculate difference between old and new plans
      console.log("Processing plan change from", oldProductId, "to", currentProductId);
      
      const [oldProduct] = await Promise.all([
        stripe.products.retrieve(oldProductId)
      ]);
      
      const oldProductMetadata = oldProduct.metadata || {};
      const oldPlanLimits = getFeatureLimitsForPlan(oldProductId, oldProductMetadata);

      // Calculate the difference (can be positive for upgrade, negative for downgrade)
      capacityDifference = {
        agents: currentPlanLimits.agents - oldPlanLimits.agents,
        conversations: currentPlanLimits.conversations - oldPlanLimits.conversations,
        actions: currentPlanLimits.actions - oldPlanLimits.actions,
        users: currentPlanLimits.users - oldPlanLimits.users
      };

      console.log("Plan change capacity difference:", {
        oldPlan: oldProductId,
        newPlan: currentProductId,
        difference: capacityDifference
      });

      // Apply the capacity difference to existing capacity
      updatedCapacity = {
        ...existingOrg.feature_capacity,
        agents: Math.max(0, (existingOrg.feature_capacity.agents || 0) + capacityDifference.agents),
        conversations: Math.max(0, (existingOrg.feature_capacity.conversations || 0) + capacityDifference.conversations),
        actions: Math.max(0, (existingOrg.feature_capacity.actions || 0) + capacityDifference.actions),
        users: Math.max(0, (existingOrg.feature_capacity.users || 0) + capacityDifference.users)
      };

    } else if (isAddOn) {
      // ADD-ON: Add current plan limits to existing capacity
      console.log("Processing add-on subscription");
      
      capacityDifference = currentPlanLimits;
      updatedCapacity = {
        ...existingOrg.feature_capacity,
        agents: (existingOrg.feature_capacity.agents || 0) + currentPlanLimits.agents,
        conversations: (existingOrg.feature_capacity.conversations || 0) + currentPlanLimits.conversations,
        actions: (existingOrg.feature_capacity.actions || 0) + currentPlanLimits.actions,
        users: (existingOrg.feature_capacity.users || 0) + currentPlanLimits.users
      };

    } else {
      // NEW SUBSCRIPTION: Add current plan limits to existing capacity
      console.log("Processing new subscription");
      
      capacityDifference = currentPlanLimits;
      updatedCapacity = {
        ...existingOrg.feature_capacity,
        agents: (existingOrg.feature_capacity.agents || 0) + currentPlanLimits.agents,
        conversations: (existingOrg.feature_capacity.conversations || 0) + currentPlanLimits.conversations,
        actions: (existingOrg.feature_capacity.actions || 0) + currentPlanLimits.actions,
        users: (existingOrg.feature_capacity.users || 0) + currentPlanLimits.users
      };
    }

    // Reset feature consumption based on reset configuration
    const updatedConsumption = getResetFeatureConsumption(existingOrg.feature_consumption, resetConfig);

    // Update the subscription_organization record
    const { error: updateError } = await supabaseClient
      .from('subscription_organization')
      .update({
        subscription_id: subscriptionId,
        feature_capacity: updatedCapacity,
        feature_consumption: updatedConsumption
      })
      .eq('organization_id', organizationId);

    if (updateError) {
      console.error('Error updating subscription_organization:', updateError);
      throw new Error('Failed to update subscription_organization');
    }

    return {
      oldCapacity: existingOrg.feature_capacity,
      newCapacity: updatedCapacity,
      difference: capacityDifference
    };

  } catch (error) {
    console.error('Error in updateFeatureCapacity:', error);
    throw error;
  }
}
async function decreaseFeatureCapacity(supabaseClient, organizationId, subscriptionId) {
  try {
    // Get the subscription details to determine the plan
    const { data: subscription, error: subError } = await supabaseClient
      .from('subscriptions')
      .select('stripe_id')
      .eq('id', subscriptionId)
      .single();

    if (subError || !subscription) {
      console.error('Error fetching subscription:', subError);
      throw new Error('Subscription not found');
    }

    // Get current subscription_organization record first
    const { data: existingOrg, error: orgError } = await supabaseClient
      .from('subscription_organization')
      .select('feature_capacity, subscription_id')
      .eq('organization_id', organizationId)
      .single();

    if (orgError || !existingOrg) {
      console.error('Error fetching organization:', orgError);
      throw new Error('Organization record not found');
    }

    // Get the subscription details from Stripe
    let featureLimitsToDecrease;
    try {
      const stripeSubscription = await stripe.subscriptions.retrieve(subscription.stripe_id);
      const productId = stripeSubscription.items.data[0]?.price.product;
      
      if (!productId) {
        throw new Error('No product ID found in subscription');
      }

      const product = await stripe.products.retrieve(productId as string);
      const productMetadata = product.metadata || {};
      featureLimitsToDecrease = getFeatureLimitsForPlan(productId as string, productMetadata);
    } catch (stripeError) {
      console.error('Error fetching Stripe subscription:', stripeError);
      // If we can't get Stripe data, use default limits to ensure we still decrease capacity
      featureLimitsToDecrease = getDefaultFeatureLimits();
    }

    // Calculate new capacity by subtracting the deleted subscription's limits
    const updatedCapacity = {
      ...existingOrg.feature_capacity,
      agents: Math.max(0, (existingOrg.feature_capacity.agents || 0) - (featureLimitsToDecrease.agents || 0)),
      conversations: Math.max(0, (existingOrg.feature_capacity.conversations || 0) - (featureLimitsToDecrease.conversations || 0)),
      actions: Math.max(0, (existingOrg.feature_capacity.actions || 0) - (featureLimitsToDecrease.actions || 0)),
      users: Math.max(0, (existingOrg.feature_capacity.users || 0) - (featureLimitsToDecrease.users || 0))
    };

    // Check remaining subscriptions in a single query
    const { data: remainingSubscriptions, error: remainingError } = await supabaseClient
      .from('subscriptions')
      .select('id')
      .eq('organization_id', organizationId)
      .neq('id', subscriptionId)
      .eq('status', 'active');

    if (remainingError) {
      console.error('Error checking remaining subscriptions:', remainingError);
      throw new Error('Failed to check remaining subscriptions');
    }

    const isLastSubscription = !remainingSubscriptions || remainingSubscriptions.length === 0;

    // Update subscription_organization with new capacity only
    const { error: updateError } = await supabaseClient
      .from('subscription_organization')
      .update({
        feature_capacity: updatedCapacity,
        subscription_id: isLastSubscription ? null : existingOrg.subscription_id
      })
      .eq('organization_id', organizationId);

    if (updateError) {
      console.error('Error updating organization:', updateError);
      throw new Error('Failed to update organization');
    }

    // Update status in subscriptions table for the current subscription
    const { error: statusUpdateError } = await supabaseClient
      .from('subscriptions')
      .update({ status: 'canceled' })
      .eq('id', subscriptionId);

    if (statusUpdateError) {
      console.error('Error updating subscription status:', statusUpdateError);
      throw new Error('Failed to update subscription status');
    }

    // If this was the last subscription, update all remaining subscriptions to canceled
    if (isLastSubscription && remainingSubscriptions?.length > 0) {
      const { error: bulkStatusError } = await supabaseClient
        .from('subscriptions')
        .update({ status: 'canceled' })
        .in('id', remainingSubscriptions.map(sub => sub.id));

      if (bulkStatusError) {
        console.error('Error updating remaining subscription statuses:', bulkStatusError);
        throw new Error('Failed to update remaining subscription statuses');
      }
    }

    return true;
  } catch (error) {
    console.error('Error in decreaseFeatureCapacity:', error);
    throw error;
  }
}



async function handleSubscriptionUpdated(supabaseClient, event) {
  try {
    const subscription = event.data.object;
    const previousAttributes = event.data.previous_attributes;
    const stripeSubscriptionId = subscription.id;

    // Find the subscription record in our database
    const { data: subscriptionRecord, error: findError } = await supabaseClient
      .from('subscriptions')
      .select('id, organization_id, price_id')
      .eq('stripe_id', stripeSubscriptionId)
      .single();

    if (findError || !subscriptionRecord) {
      console.error('Error finding subscription record:', findError);
      return new Response(JSON.stringify({
        error: "Subscription record not found",
        details: findError
      }), {
        status: 404,
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json'
        }
      });
    }

    console.log("Processing subscription update for:", {
      subscriptionId: subscriptionRecord.id,
      organizationId: subscriptionRecord.organization_id,
      stripeSubscriptionId
    });

    // Check if the plan actually changed (items array or individual price changed)
    const planChanged = previousAttributes?.items || 
                       (previousAttributes?.price && subscription.price !== previousAttributes.price);

    if (!planChanged) {
      console.log("No plan change detected, updating subscription status only");
      
      // Just update the subscription status and other non-plan attributes
      const { error: statusError } = await supabaseClient
        .from('subscriptions')
        .update({ 
          status: subscription.status,
          price_id: subscription.items.data[0]?.price.id 
        })
        .eq('id', subscriptionRecord.id);

      if (statusError) {
        console.error('Error updating subscription status:', statusError);
        throw new Error('Failed to update subscription status');
      }

      return new Response(JSON.stringify({
        message: "Subscription updated successfully (no plan change)",
        subscriptionId: subscriptionRecord.id
      }), {
        status: 200,
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json'
        }
      });
    }

    // Plan changed - get old and new product IDs
    let oldProductId, newProductId;

    if (previousAttributes?.items) {
      // Items array changed - get product from previous items
      oldProductId = previousAttributes.items.data[0]?.price.product;
      newProductId = subscription.items.data[0]?.price.product;
    } else {
      // Individual price changed - we need to get the product from the stored price_id
      // For this case, we'll need to fetch the old product from Stripe using stored price_id
      if (subscriptionRecord.price_id) {
        const oldPrice = await stripe.prices.retrieve(subscriptionRecord.price_id);
        oldProductId = oldPrice.product;
      }
      newProductId = subscription.items.data[0]?.price.product;
    }

    if (!oldProductId || !newProductId) {
      console.error('Could not determine old or new product ID', { oldProductId, newProductId });
      return new Response(JSON.stringify({
        error: "Could not determine plan change details"
      }), {
        status: 400,
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json'
        }
      });
    }

    if (oldProductId === newProductId) {
      console.log("Product ID unchanged, updating subscription record only");
      
      // Update subscription record with new details
      const { error: updateError } = await supabaseClient
        .from('subscriptions')
        .update({
          price_id: subscription.items.data[0]?.price.id,
          status: subscription.status
        })
        .eq('id', subscriptionRecord.id);

      if (updateError) {
        console.error('Error updating subscription:', updateError);
        throw new Error('Failed to update subscription');
      }

      return new Response(JSON.stringify({
        message: "Subscription updated successfully (same product)",
        subscriptionId: subscriptionRecord.id
      }), {
        status: 200,
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json'
        }
      });
    }

    // Different products - update feature capacity using plan change logic
    const capacityUpdate = await updateFeatureCapacity(
      supabaseClient,
      subscriptionRecord.organization_id,
      subscriptionRecord.id,
      { 
        oldProductId: oldProductId,
        forceProductId: newProductId
      }
    );

    // Update subscription record with new details
    const { error: updateError } = await supabaseClient
      .from('subscriptions')
      .update({
        price_id: subscription.items.data[0]?.price.id,
        status: subscription.status
      })
      .eq('id', subscriptionRecord.id);

    if (updateError) {
      console.error('Error updating subscription:', updateError);
      throw new Error('Failed to update subscription');
    }

    return new Response(JSON.stringify({
      message: "Subscription plan updated successfully",
      subscriptionId: subscriptionRecord.id,
      organizationId: subscriptionRecord.organization_id,
      planChange: {
        oldProduct: oldProductId,
        newProduct: newProductId,
        capacityChange: capacityUpdate.difference
      }
    }), {
      status: 200,
      headers: {
        ...corsHeaders,
        'Content-Type': 'application/json'
      }
    });
  } catch (error) {
    console.error('Error in handleSubscriptionUpdated:', error);
    return new Response(JSON.stringify({
      error: "Failed to process subscription update",
      details: error.message
    }), {
      status: 500,
      headers: {
        ...corsHeaders,
        'Content-Type': 'application/json'
      }
    });
  }
}

async function handleSubscriptionDeleted(supabaseClient, event) {
  try {
    const subscription = event.data.object;
    const stripeSubscriptionId = subscription.id;
    
    // Find the subscription record in our database
    const { data: subscriptionRecord, error: findError } = await supabaseClient
      .from('subscriptions')
      .select('id, organization_id')
      .eq('stripe_id', stripeSubscriptionId)
      .single();

    if (findError || !subscriptionRecord) {
      console.error('Error finding subscription record:', findError);
      return new Response(JSON.stringify({
        error: "Subscription record not found",
        details: findError
      }), {
        status: 404,
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json'
        }
      });
    }

    console.log("Processing subscription deletion for:", {
      subscriptionId: subscriptionRecord.id,
      organizationId: subscriptionRecord.organization_id
    });

    // Decrease feature capacity
    await decreaseFeatureCapacity(
      supabaseClient,
      subscriptionRecord.organization_id,
      subscriptionRecord.id
    );

    return new Response(JSON.stringify({
      message: "Subscription deleted and feature capacity updated successfully",
      subscriptionId: subscriptionRecord.id,
      organizationId: subscriptionRecord.organization_id
    }), {
      status: 200,
      headers: {
        ...corsHeaders,
        'Content-Type': 'application/json'
      }
    });
  } catch (error) {
    console.error('Error in handleSubscriptionDeleted:', error);
    return new Response(JSON.stringify({
      error: "Failed to process subscription deletion",
      details: error.message
    }), {
      status: 500,
      headers: {
        ...corsHeaders,
        'Content-Type': 'application/json'
      }
    });
  }
}

async function handleInvoicePaymentSucceeded(supabaseClient, event) {
  try {
    const invoice = event.data.object;
    const stripeSubscriptionId = invoice.subscription;
    
    // Skip processing for initial subscription payments
    if (invoice.billing_reason === 'subscription_create') {
      console.log('Skipping invoice.payment_succeeded for initial subscription payment');
      return new Response(JSON.stringify({
        message: "Skipped processing initial subscription payment as it's handled by checkout.session.completed"
      }), {
        status: 200,
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json'
        }
      });
    }
    
    if (!stripeSubscriptionId) {
      console.error('No subscription ID found in invoice');
      return new Response(JSON.stringify({
        error: "No subscription ID found in invoice"
      }), {
        status: 400,
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json'
        }
      });
    }

    // Find the subscription record in our database using stripe_id
    const { data: subscriptionRecord, error: findError } = await supabaseClient
      .from('subscriptions')
      .select('id, organization_id')
      .eq('stripe_id', stripeSubscriptionId)
      .single();

    if (findError || !subscriptionRecord) {
      console.error('Error finding subscription record:', findError);
      return new Response(JSON.stringify({
        error: "Subscription record not found",
        details: findError
      }), {
        status: 404,
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json'
        }
      });
    }

    console.log("Processing invoice payment for subscription:", {
      subscriptionId: subscriptionRecord.id,
      organizationId: subscriptionRecord.organization_id,
      stripeSubscriptionId
    });

    // Update feature capacity for recurring payment (add-on style)
    await updateFeatureCapacity(
      supabaseClient,
      subscriptionRecord.organization_id,
      subscriptionRecord.id,
      { isAddOn: true }
    );

    // Update subscription status to active
    const { error: statusError } = await supabaseClient
      .from('subscriptions')
      .update({ status: 'active' })
      .eq('id', subscriptionRecord.id);

    if (statusError) {
      console.error('Error updating subscription status:', statusError);
      throw new Error('Failed to update subscription status');
    }

    return new Response(JSON.stringify({
      message: "Invoice payment processed successfully",
      subscriptionId: subscriptionRecord.id,
      organizationId: subscriptionRecord.organization_id
    }), {
      status: 200,
      headers: {
        ...corsHeaders,
        'Content-Type': 'application/json'
      }
    });
  } catch (error) {
    console.error('Error in handleInvoicePaymentSucceeded:', error);
    return new Response(JSON.stringify({
      error: "Failed to process invoice payment",
      details: error.message
    }), {
      status: 500,
      headers: {
        ...corsHeaders,
        'Content-Type': 'application/json'
      }
    });
  }
}
async function handleCheckoutSessionCompleted(supabaseClient, event) {
  const session = event.data.object;
  // Get the subscription ID from the checkout session
  const subscriptionId = session.subscription;
  if (!subscriptionId) {
    console.error('No subscription ID found in checkout session');
    return new Response(JSON.stringify({
      error: "No subscription ID found"
    }), {
      status: 400,
      headers: {
        ...corsHeaders,
        'Content-Type': 'application/json'
      }
    });
  }
  // Get the subscription details from Stripe
  const subscription = await stripe.subscriptions.retrieve(subscriptionId);
  // Get organization ID from client_reference_id
  const organizationId = session.client_reference_id;
  if (!organizationId) {
    console.error('Missing organization ID in client_reference_id');
    return new Response(JSON.stringify({
      error: "Missing required organization ID"
    }), {
      status: 400,
      headers: {
        ...corsHeaders,
        'Content-Type': 'application/json'
      }
    });
  }
  // Prepare subscription data - we don't need user_id anymore
  const subscriptionData = {
    stripe_id: subscription.id,
    price_id: subscription.items.data[0]?.price.id,
    status: subscription.status,
    organization_id: organizationId,
    customer_id: subscription.customer
  };
  // Update or create subscription record
  const { data: subscriptionRecord, error } = await supabaseClient.from('subscriptions').upsert(subscriptionData).select().single();
  if (error) {
    console.error('Error updating subscription:', error);
    return new Response(JSON.stringify({
      error: "Failed to update subscription",
      details: error
    }), {
      status: 500,
      headers: {
        ...corsHeaders,
        'Content-Type': 'application/json'
      }
    });
  }
  // Update feature capacity if subscription is active (new subscription)
  console.log("subscription status->", subscription.status);
  if ([
    'active',
    'trialing'
  ].includes(subscription.status) && subscriptionRecord) {
    await updateFeatureCapacity(supabaseClient, organizationId, subscriptionRecord.id);
  }
  return new Response(JSON.stringify({
    message: `Checkout session completed and subscription processed successfully`,
    subscription: subscriptionRecord
  }), {
    status: 200,
    headers: {
      ...corsHeaders,
      'Content-Type': 'application/json'
    }
  });
}
// Main webhook handler
serve(async (req)=>{
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      headers: corsHeaders
    });
  }
  try {
    const signature = req.headers.get('stripe-signature');
    if (!signature) {
      return new Response(JSON.stringify({
        error: "No signature found"
      }), {
        status: 400,
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json'
        }
      });
    }
    // Get the raw body as a buffer
    const rawBody = await req.arrayBuffer();
    const rawBodyText = new TextDecoder().decode(rawBody);
    const webhookSecret = Deno.env.get("STRIPE_WEBHOOK_SECRET");
    let event;
    try {
      // Use the raw body for signature verification
      event = await stripe.webhooks.constructEventAsync(rawBodyText, signature, webhookSecret);
    } catch (err) {
      console.error('Error verifying webhook signature:', err);
      console.error('Signature:', signature);
      console.error('Raw body:', rawBodyText);
      return new Response(JSON.stringify({
        error: "Invalid signature",
        details: err.message,
        signature: signature,
        bodyLength: rawBodyText.length,
        bodyPreview: rawBodyText.substring(0, 100) // First 100 chars for debugging
      }), {
        status: 400,
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json'
        }
      });
    }
    // Create Supabase client with service role key to bypass RLS
    const supabaseClient = createClient(Deno.env.get("SUPABASE_URL"), Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"));
    // Log all webhook events
    await logAndStoreWebhookEvent(supabaseClient, event, event.data.object);
    // Handle checkout session completed event
    if (event.type === 'checkout.session.completed') {
      return await handleCheckoutSessionCompleted(supabaseClient, event);
    }
    // Handle subscription events
    // For all other events, just return success

    if (event.type === 'invoice.payment_succeeded') {
      return await handleInvoicePaymentSucceeded(supabaseClient, event);
    }

    if (event.type === 'customer.subscription.updated') {
      return await handleSubscriptionUpdated(supabaseClient, event);
    }
  
    if ( event.type === 'customer.subscription.deleted') {
      return await handleSubscriptionDeleted(supabaseClient, event);
    }

    return new Response(JSON.stringify({
      message: `Event ${event.type} processed successfully`
    }), {
      status: 200,
      headers: {
        ...corsHeaders,
        'Content-Type': 'application/json'
      }
    });
  } catch (err) {
    console.error('Error processing webhook:', err);
    return new Response(JSON.stringify({
      error: err.message
    }), {
      status: 500,
      headers: {
        ...corsHeaders,
        'Content-Type': 'application/json'
      }
    });
  }
});