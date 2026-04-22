// This file configures the initialization of Sentry on the server.
// The config you add here will be used whenever the server handles a request.
// https://docs.sentry.io/platforms/javascript/guides/nextjs/

import * as Sentry from "@sentry/nextjs";

// Infer environment from URL
function getEnvironment(): string {
  const url = process.env.NEXT_PUBLIC_SITE_URL || '';
  
  if (url.includes('localhost') || url.includes('127.0.0.1')) {
    return 'development';
  } else if (url.includes('dev.chat')) {
    return 'development';
  } else if (url.includes('stage.chat')) {
    return 'stage';
  } else if (url.includes('https://revsmith.ai')) {
    return 'production';
  }
  
  // Fallback to NODE_ENV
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
