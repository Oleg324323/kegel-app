import axios from 'axios';

const STRIPE_API_BASE_URL = 'https://stripesub.numbopen.workers.dev';

interface SubscriptionDetails {
  id: string;
  status: string;
  created: number;
  customerId: string;
}

interface SubscriptionCheckResponse {
  email: string;
  hasActiveSubscription: boolean;
  subscription?: SubscriptionDetails;
  reason?: string;  // "customer_not_found" when email not registered
}

interface SubscriptionCheckResult {
  success: boolean;
  data?: SubscriptionCheckResponse;
  error?: string;
}

interface BillingPortalResult {
  success: boolean;
  url?: string;
  error?: string;
}

class StripeSubscriptionService {
  /**
   * Check if a user has an active subscription
   * @param email - User's email address
   * @returns Subscription status or error
   */
  async checkSubscription(email: string): Promise<SubscriptionCheckResult> {
    try {
      const response = await axios.get<SubscriptionCheckResponse>(
        `${STRIPE_API_BASE_URL}/check-subscription`,
        { params: { mail: email } }
      );

      console.log('✅ Subscription check result:', response.data);

      return {
        success: true,
        data: response.data,
      };
    } catch (error) {
      console.log('❌ Subscription check failed:', error);

      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Get billing portal link for a user
   * @param email - User's email address
   * @returns Billing portal URL or error
   */
  async getBillingPortalLink(email: string): Promise<BillingPortalResult> {
    try {
      const response = await axios.get<{ url?: string }>(
        `${STRIPE_API_BASE_URL}/billing-portal-link`,
        { params: { email } }
      );

      console.log('✅ Billing portal link result:', response.data);

      if (response.data.url) {
        return { success: true, url: response.data.url };
      }

      return { success: false, error: 'No billing portal link available' };
    } catch (error) {
      console.log('❌ Billing portal link failed:', error);

      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }
}

export const stripeSubscriptionService = new StripeSubscriptionService();
