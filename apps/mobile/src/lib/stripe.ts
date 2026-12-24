import type * as StripeReactNative from '@stripe/stripe-react-native';
import { Platform } from 'react-native';

type StripeModule = typeof StripeReactNative;

let stripeModule: StripeModule | null = null;

if (Platform.OS !== 'web') {
  try {
    // Loaded lazily so Expo Go / web can still render the app without the native Stripe module.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    stripeModule = require('@stripe/stripe-react-native') as StripeModule;
  } catch {
    stripeModule = null;
  }
}

export function getStripeModule(): StripeModule | null {
  return stripeModule;
}

export function useStripeActions() {
  const stripe = getStripeModule();
  // Module availability is constant for the lifetime of the app.
  return stripe ? stripe.useStripe() : null;
}
