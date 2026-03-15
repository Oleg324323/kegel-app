import { Stack, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { AppState, AppStateStatus, View } from "react-native";
import { SafeAreaView } from 'react-native-safe-area-context';
import { SuperwallProvider, useUser, useSuperwall } from "expo-superwall"
import { useEffect, useRef } from "react";
import * as SplashScreen from "expo-splash-screen";
import * as Notifications from 'expo-notifications';
import * as Linking from 'expo-linking';
import { Colors } from "../styles/theme";
import { storageService } from "../services/storageService";
import { emitDataRefreshNeeded } from "../utils/workoutEvents";
import { notificationService } from "../services/notificationService";
import { initializeMixpanel } from "../services/mixpanelService";
import { stripeSubscriptionService } from "../services/stripeSubscriptionService";

// Configure splash screen with fade animation
SplashScreen.setOptions({
  duration: 700,
  fade: true,
});

// Prevent splash screen from auto-hiding
SplashScreen.preventAutoHideAsync();

// Module-level storage for pending deep link email
let pendingDeepLinkEmail: string | null = null;

export default function RootLayout() {
  const router = useRouter();

  const onboardingScreenOptions = {
    headerShown: false,
    gestureEnabled: false,
  };

  // Refs for AppState management
  const appStateRef = useRef<AppStateStatus>(AppState.currentState);
  const isRefreshing = useRef(false);
  const refreshTimeoutRef = useRef<number | null>(null);

  // Handle app activation to refresh date-sensitive data
  const handleAppActivation = async () => {
    // Prevent concurrent refreshes
    if (isRefreshing.current) {
      console.log('🔄 Refresh already in progress, skipping...');
      return;
    }

    isRefreshing.current = true;
    console.log('🔄 App became active, checking for data updates...');

    try {
      const today = storageService.getTodayDateString();
      const lastCheckedDate = await storageService.getLastCheckedDate();
      const firstWorkoutDate = await storageService.getFirstWorkoutDate();

      // First time setup if needed
      if (!lastCheckedDate || !firstWorkoutDate) {
        console.log('🚀 First-time app activation setup...');
        await storageService.setFirstWorkoutDate(today);
        await storageService.setLastCheckedDate(today);
      }
      // Check if date changed
      else if (today !== lastCheckedDate) {
        console.log(`📅 Date changed from ${lastCheckedDate} to ${today}`);

        // Calculate days passed for Phase 5 penalty
        const daysPassed = storageService.calculateDaysDifference(today, lastCheckedDate);

        if (daysPassed > 0) {
          // Add point deduction for Phase 5
          const currentPhase = await storageService.getCurrentPhase();
          if (currentPhase === 5 && daysPassed > 0) {
            const pointsToDeduct = 0.5 * daysPassed;
            const result = await storageService.subtractPhasePoints(pointsToDeduct);
            console.log(`📉 Phase 5 penalty: Deducted ${pointsToDeduct} points for ${daysPassed} skipped days`);
          }
        }

        // Update last checked date
        await storageService.setLastCheckedDate(today);

        // Invalidate weeks cache and trigger immediate refresh
        await storageService.invalidateWeeksCache();
        console.log('✅ Weeks cache invalidated for fresh data');

        // Emit data refresh event to trigger useWorkoutData regeneration
        emitDataRefreshNeeded('dateChange');
        console.log('🔄 Data refresh event emitted');
      } else {
        console.log('✅ Date unchanged, no refresh needed');
      }
    } catch (error) {
      console.error('❌ Error refreshing app data on activation:', error);
    } finally {
      isRefreshing.current = false;
    }
  };

  // Handle splash screen and initial routing
  useEffect(() => {
    const checkOnboardingAndRoute = async () => {
      try {
        // INITIALIZE MIXPANEL DURING SPLASH SCREEN
        try {
          await initializeMixpanel();
          console.log('🔥 Mixpanel initialized during splash screen');
        } catch (error) {
          console.error('⚠️ Mixpanel init error:', error);
        }

        // CHECK STRIPE SUBSCRIPTION STATUS IF USER IS SIGNED IN (non-blocking)
        // Fire and forget - don't block splash screen
        const checkStripeSubscription = async () => {
          try {
            const signedInEmail = await storageService.getSignedInEmail();
            if (signedInEmail) {
              console.log('🔍 Checking Stripe subscription for:', signedInEmail);
              const result = await stripeSubscriptionService.checkSubscription(signedInEmail);

              if (result.success && result.data) {
                if (result.data.hasActiveSubscription) {
                  await storageService.setStripeSubscriptionActive();
                  console.log('✅ Stripe subscription confirmed active with API');
                } else {
                  await storageService.clearStripeSubscriptionStatus();
                  console.log('⚠️ Stripe subscription is no longer active with API');
                }
              }
            } else {
              console.log('📧 No signed-in email, skipping Stripe check');
            }
          } catch (error) {
            console.error('⚠️ Stripe subscription check failed with API:', error);
            // Keep existing status on error (don't lock out users due to network issues)
          }
        };
        checkStripeSubscription(); // Don't await - runs in background

        // CHECK FOR DEEP LINK AND STORE EMAIL
        const initialUrl = await Linking.getInitialURL();
        if (initialUrl) {
          console.log('🔗 App opened with deep link:', initialUrl);

          // Parse the URL to check if it's pointing to sign-in with email
          const { path, queryParams } = Linking.parse(initialUrl);

          if ((path === 'onboarding/sign-in' || path?.includes('sign-in')) && queryParams?.email) {
            pendingDeepLinkEmail = queryParams.email as string;
            console.log('📧 Deep link email stored, will redirect after normal routing:', pendingDeepLinkEmail);
            // Continue with normal routing - don't return early
          }
        }

        // NORMAL ROUTING
        // Check if user has completed onboarding
        const isOnboardingComplete = await storageService.getOnboardingCompleted();

        console.log(`🚀 App startup: Onboarding complete: ${isOnboardingComplete}`);

        if (!isOnboardingComplete) {
          // First-time user - show onboarding
          console.log('🎯 Routing to onboarding (first-time user)');
          router.replace("/onboarding");
        } else {
          // Check if all tutorials are completed
          const tutorialStatuses = await storageService.getAllTutorialStatuses();
          const allTutorialsCompleted =
            tutorialStatuses.tutorial1Completed &&
            tutorialStatuses.tutorial2Completed &&
            tutorialStatuses.tutorial3Completed;

          if (allTutorialsCompleted) {
            // Completed all tutorials - go to workout
            console.log('🎯 Routing to workout (tutorials complete)');
            router.replace("/(tabs)/workout");
          } else {
            // Haven't completed tutorials - go to tutorial
            console.log('🎯 Routing to tutorial (tutorials incomplete)');
            router.replace("/tutorial");
          }
        }

        // Hide splash screen after navigation decision AND Mixpanel initialization
        await SplashScreen.hideAsync();
        console.log('✨ Splash screen hidden');

        // If deep link email was stored, navigate to sign-in after a brief delay
        if (pendingDeepLinkEmail) {
          const email = pendingDeepLinkEmail;
          pendingDeepLinkEmail = null; // Clear it immediately
          console.log('🔗 Redirecting to sign-in with deep link email:', email);

          // Small delay to ensure screen has mounted
          setTimeout(() => {
            router.push(`/onboarding/sign-in?email=${encodeURIComponent(email)}`);
          }, 100);
        }

      } catch (error) {
        console.error("Error checking onboarding status:", error);
        // Fallback to onboarding on error
        router.replace("/onboarding");
        await SplashScreen.hideAsync();

        // Still check for pending deep link even on error
        if (pendingDeepLinkEmail) {
          const email = pendingDeepLinkEmail;
          pendingDeepLinkEmail = null;
          console.log('🔗 Redirecting to sign-in with deep link email (error recovery):', email);
          setTimeout(() => {
            router.push(`/onboarding/sign-in?email=${encodeURIComponent(email)}`);
          }, 100);
        }
      }
    };

    // Execute splash screen routing logic immediately
    checkOnboardingAndRoute();
  }, [router]);

  // Set up AppState listener
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextAppState) => {
      // Detect transition from non-active to active
      if (appStateRef.current !== 'active' && nextAppState === 'active') {
        // Clear any pending refresh
        if (refreshTimeoutRef.current) {
          clearTimeout(refreshTimeoutRef.current);
        }

        // Debounce with small timeout to batch rapid state changes
        refreshTimeoutRef.current = setTimeout(() => {
          handleAppActivation();
        }, 200);
      }

      // Update the ref with current state
      appStateRef.current = nextAppState;
    });

    // Cleanup
    return () => {
      subscription.remove();
      if (refreshTimeoutRef.current) {
        clearTimeout(refreshTimeoutRef.current);
      }
    };
  }, []);

  // Set up notification response listener for snooze actions
  useEffect(() => {
    const subscription = Notifications.addNotificationResponseReceivedListener(async (response) => {
      const { actionIdentifier, notification } = response;

      console.log('🔔 Notification response received:', {
        actionIdentifier,
        notificationId: notification.request.identifier,
      });

      // Check if this is a snooze action
      if (notificationService.isSnoozeAction(actionIdentifier)) {
        const snoozeDuration = notificationService.getSnoozeDuration(actionIdentifier);

        if (snoozeDuration) {
          console.log(`⏰ Snoozing notification for ${snoozeDuration} minutes`);

          // Cancel the current notification
          if (notification.request.identifier) {
            try {
              await Notifications.dismissNotificationAsync(notification.request.identifier);
            } catch (error) {
              console.error('Error dismissing notification:', error);
            }
          }

          // Schedule a new snooze notification
          await notificationService.scheduleSnoozeNotification(
            snoozeDuration,
            notification.request.identifier
          );
        }
      } else if (actionIdentifier === Notifications.DEFAULT_ACTION_IDENTIFIER) {
        // User tapped on the notification itself (not an action)
        console.log('👆 User tapped on notification');
        // Could navigate to workout screen here if desired
        // router.push('/(tabs)/workout');
      }
    });

    return () => {
      subscription.remove();
    };
  }, []);

  return (
    <SuperwallProvider apiKeys={{ ios: "pk_YJdfgZyJcUnRYCw6oLc-N" }}>
      <SafeAreaView edges={['right', 'bottom', 'left']} style={{ flex: 1, backgroundColor: Colors.background }}>
          <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="onboarding/index" options={{ headerShown: false, gestureEnabled: false, animation: 'none' }} />
          <Stack.Screen name="onboarding/onboarding2" options={onboardingScreenOptions} />
          <Stack.Screen name="onboarding/onboarding3" options={onboardingScreenOptions} />
          <Stack.Screen name="onboarding/onboarding4" options={onboardingScreenOptions} />
          <Stack.Screen name="onboarding/onboarding5" options={onboardingScreenOptions} />
          <Stack.Screen name="onboarding/onboarding6" options={onboardingScreenOptions} />
          <Stack.Screen name="onboarding/onboarding7" options={onboardingScreenOptions} />
          <Stack.Screen name="onboarding/onboarding8" options={onboardingScreenOptions} />
          <Stack.Screen name="onboarding/clinical_studies" options={{
              presentation: 'modal',
              animation: 'default',
              gestureEnabled: true,
              headerShown: false,
            }} />
          <Stack.Screen name="billing_terms" options={{
              presentation: 'modal',
              animation: 'default',
              gestureEnabled: true,
              headerShown: false,
            }} />
          <Stack.Screen name="contact_us" options={{
              presentation: 'modal',
              animation: 'default',
              gestureEnabled: true,
              headerShown: false,
            }} />
          <Stack.Screen name="tutorial/index" options={{ headerShown: false, gestureEnabled: false, animation: 'none' }} />
          <Stack.Screen name="tutorial/tutorial2" options={{ headerShown: false, gestureEnabled: false }} />
          <Stack.Screen name="tutorial/tutorial3" options={{ headerShown: false, gestureEnabled: false }} />
          <Stack.Screen name="(tabs)" options={{ headerShown: false, gestureEnabled: false, animation: 'none' }} />
          <Stack.Screen
            name="exercise"
            options={{
              presentation: 'fullScreenModal',
              animation: 'slide_from_bottom',
              gestureEnabled: false,
            }}
          />
          <Stack.Screen
            name="setMainGoal"
            options={{
              presentation: 'card',
              animation: 'default',
              gestureEnabled: true,
            }}
          />
          <Stack.Screen
            name="setDifficulty"
            options={{
              presentation: 'card',
              animation: 'default',
              gestureEnabled: true,
            }}
          />
          <Stack.Screen
            name="settings"
            options={{
              presentation: 'card',
              animation: 'default',
              gestureEnabled: true,
            }}
          />
        </Stack>
        <StatusBar style="light" />
        </SafeAreaView>
    </SuperwallProvider>
  );
}
