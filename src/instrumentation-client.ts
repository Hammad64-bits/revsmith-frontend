// This file configures the initialization of Sentry on the client.
// The added config here will be used whenever a users loads a page in their browser.
// https://docs.sentry.io/platforms/javascript/guides/nextjs/

import * as Sentry from "@sentry/nextjs";

// Infer environment from URL (client-side)
function getEnvironment(): string {
  if (typeof window !== 'undefined') {
    const hostname = window.location.hostname;
    
    if (hostname === 'localhost' || hostname === '127.0.0.1') {
      return 'development';
    } else if (hostname.includes('dev.chat')) {
      return 'development';
    } else if (hostname.includes('stage.chat')) {
      return 'stage';
    } else if (hostname.includes('revsmith.ai')) {
      return 'production';
    }
  }
  
  // Fallback during SSR or unknown hostname
  return process.env.NODE_ENV || 'development';
}

const environment = getEnvironment();

// Adjust trace sampling based on environment
// Production: 10% (reduces volume and cost)
// Development/Stage: 100% (full visibility)
const tracesSampleRate = environment === 'production' ? 0.1 : 1.0;

Sentry.init({
  dsn: "https://39bd8494bf6dc665d4a4eb79e92c2611@o4507956766507008.ingest.us.sentry.io/4510271403261952",

  // Set environment label (prod, dev, stage)
  environment,

  // Define how likely traces are sampled. Adjust this value in production, or use tracesSampler for greater control.
  tracesSampleRate,

  // Enable logs to be sent to Sentry
  enableLogs: true,

  // Enable sending user PII (Personally Identifiable Information)
  // https://docs.sentry.io/platforms/javascript/guides/nextjs/configuration/options/#sendDefaultPii
  sendDefaultPii: true,
});

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;