import { useUser, useSuperwall } from 'expo-superwall';
import { storageService } from '../services/storageService';

export function useStripeSubscriptionRestore() {
  const { setSubscriptionStatus } = useUser();
  const { subscriptionStatus } = useSuperwall();

  // ONLY activates - no deactivation
  const restoreStripeSubscription = async () => {
    try {
      const stripeStatus = await storageService.getStripeSubscriptionStatus();
      if (stripeStatus === 'active') {
        setSubscriptionStatus({
          status: "ACTIVE",
          entitlements: [{ id: "premium", type: "SERVICE_LEVEL" }]
        });
        console.log('✅ Stripe subscription restored before placement');
      }
      // No else block - don't deactivate here
    } catch (error) {
      console.error('⚠️ Stripe restore error:', error);
    }
  };

  // Separate function for deactivation - checks BOTH sources
  const deactivateIfNoSubscription = async () => {
    try {
      const stripeStatus = await storageService.getStripeSubscriptionStatus();
      const stripeActive = stripeStatus === 'active';
      const superwallActive = subscriptionStatus?.status === 'ACTIVE';

      // Only deactivate if NEITHER source shows active subscription
      if (!stripeActive && !superwallActive) {
        setSubscriptionStatus({ status: "INACTIVE" });
        console.log('⚠️ No subscription from any source - deactivated');
      } else {
        console.log('ℹ️ Subscription active from:', stripeActive ? 'Stripe' : 'Superwall in-app');
      }
    } catch (error) {
      console.error('⚠️ Deactivation check error:', error);
    }
  };

  return { restoreStripeSubscription, deactivateIfNoSubscription };
}
