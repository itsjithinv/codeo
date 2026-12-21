// Sample code for previewing Codeo's @secret marker.
// Every value here is made up.
import Stripe from "stripe";

// @secret
const STRIPE_KEY = "sk_test_not_a_real_key";

/**
 * Signs outgoing webhook payloads.
 * @secret
 */
export const WEBHOOK_SECRET = "whsec_not_a_real_secret";

const region = "eu-west-1";
const retryToken = "retry-not-a-real-token"; // @secret

export const stripe = new Stripe(STRIPE_KEY, { apiVersion: "2024-06-20" });
