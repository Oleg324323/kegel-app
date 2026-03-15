import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Image,
  Keyboard,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import * as Linking from 'expo-linking';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors } from '../../styles/theme';
import { stripeSubscriptionService } from '../../services/stripeSubscriptionService';
import { useUser, usePlacement } from 'expo-superwall';
import { storageService } from '../../services/storageService';
import { useStripeSubscriptionRestore } from '../../hooks/useStripeSubscriptionRestore';

const { width, height } = Dimensions.get('window');
const isSmallScreen = height < 700; // iPhone SE is 667pt

// Session-only email storage (cleared on app restart)
let sessionEmail = '';

export default function SignInScreen() {
  // Get URL parameters from deep link
  const params = useLocalSearchParams<{ email?: string }>();

  // Superwall hook for managing subscription status
  const { setSubscriptionStatus } = useUser();

  // Initialize email: deep link takes priority, then session storage, then empty
  const [email, setEmail] = useState(
    params.email ? decodeURIComponent(params.email) : sessionEmail
  );

  // Loading state for API call
  const [isLoading, setIsLoading] = useState(false);

  // Error state for validation messages
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Show "Get subscription" button when user has no active subscription
  const [showGetSubscription, setShowGetSubscription] = useState(false);

  // Show success state when email is filled via deep link
  const [deepLinkSuccess, setDeepLinkSuccess] = useState(false);

  // Navigation helper - routes user based on onboarding/tutorial completion
  const navigateAfterSuccess = async () => {
    const isOnboardingComplete = await storageService.getOnboardingCompleted();

    if (!isOnboardingComplete) {
      console.log('Routing to onboarding2 (onboarding not complete)');
      router.replace('/onboarding/onboarding2');
    } else {
      const tutorialStatuses = await storageService.getAllTutorialStatuses();
      const allTutorialsCompleted =
        tutorialStatuses.tutorial1Completed &&
        tutorialStatuses.tutorial2Completed &&
        tutorialStatuses.tutorial3Completed;

      if (allTutorialsCompleted) {
        console.log('Routing to workout (all complete)');
        router.replace('/(tabs)/workout');
      } else {
        console.log('Routing to tutorial (tutorials incomplete)');
        router.replace('/tutorial');
      }
    }
  };

  // Superwall paywall hook for "Get subscription" flow
  const { registerPlacement } = usePlacement({
    onPresent: (info) => console.log("Paywall Presented:", info),
    onDismiss: async (info, result) => {
      console.log("Paywall Dismissed:", result);
      if (result.type === 'purchased') {
        await navigateAfterSuccess();
      }
    },
    onError: (err) => console.error("Paywall Error:", err),
  });

  // Stripe subscription restore hook
  const { restoreStripeSubscription, deactivateIfNoSubscription } = useStripeSubscriptionRestore();

  // Load from session storage on mount (if no deep link)
  useEffect(() => {
    if (!params.email && sessionEmail) {
      setEmail(sessionEmail);
    }
  }, []);

  // Update email when deep link parameters change (initial mount)
  useEffect(() => {
    if (params.email) {
      const decodedEmail = decodeURIComponent(params.email);
      setEmail(decodedEmail);
      sessionEmail = decodedEmail;
      setDeepLinkSuccess(true);
    }
  }, [params.email]);

  // Listen for deep link URL changes while on this screen (handles subsequent deep links)
  useEffect(() => {
    const handleUrlChange = (event: { url: string }) => {
      console.log('🔗 Deep link received while on sign-in');
      const { queryParams } = Linking.parse(event.url);

      if (queryParams?.email) {
        const decodedEmail = decodeURIComponent(queryParams.email as string);
        console.log('📧 Updating email from deep link:', decodedEmail);
        setEmail(decodedEmail);
        sessionEmail = decodedEmail;
        setErrorMessage(null);
        setShowGetSubscription(false);
        setDeepLinkSuccess(true);
        Keyboard.dismiss();
      }
    };

    // Subscribe to URL changes
    const subscription = Linking.addEventListener('url', handleUrlChange);

    return () => {
      subscription.remove();
    };
  }, []);

  const handleBack = () => {
    // Check if there's navigation history (normal flow)
    // If not, user came from deep link - navigate to onboarding
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/onboarding');
    }
  };

  const handleContinue = async () => {
    setIsLoading(true);
    setErrorMessage(null);  // Clear previous error

    try {
      console.log('Email:', email);

      // Check subscription status
      const result = await stripeSubscriptionService.checkSubscription(email);

      // Handle API errors (like invalid email format - 400 error)
      if (!result.success) {
        if (result.error?.includes('400')) {
          setErrorMessage('Invalid email address');
        } else {
          setErrorMessage('Something went wrong. Please try again.');
        }
        return;
      }

      if (result.success && result.data) {
        console.log('Has active subscription:', result.data.hasActiveSubscription);
        if (result.data.subscription) {
          console.log('Subscription ID:', result.data.subscription.id);
          console.log('Customer ID:', result.data.subscription.customerId);
          console.log('Status:', result.data.subscription.status);
        }

        // Check for error cases
        if (!result.data.hasActiveSubscription) {
          if (result.data.reason === 'customer_not_found') {
            setErrorMessage('This email is not registered');
            setShowGetSubscription(false);
          } else {
            setErrorMessage('You have no active subscription');
            setShowGetSubscription(true);  // Show "Get subscription" button
          }
          return;  // Don't proceed
        }

        // Handle successful sign-in (active subscription)
        if (result.data.hasActiveSubscription) {
          // 1. Grant Superwall access
          setSubscriptionStatus({
            status: "ACTIVE",
            entitlements: [{ id: "premium", type: "SERVICE_LEVEL" }]
          });
          console.log('✅ Superwall subscription status set to ACTIVE');

          // 2. Persist Stripe subscription status to AsyncStorage (survives app restarts)
          await storageService.setStripeSubscriptionActive();

          // 3. Save signed-in email to storage
          await storageService.setSignedInEmail(email);

          // TODO: Supabase sync - fetch user data if email exists in Supabase

          // 3. Navigate based on completion status
          await navigateAfterSuccess();
        }
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleGetSubscription = async () => {
    deactivateIfNoSubscription(); // Non-blocking (fire and forget)
    await restoreStripeSubscription();
    await registerPlacement({
      placement: "sign in (no active subscription)",
      feature() {
        // Called if user is already subscribed (shouldn't happen here)
        console.log('User already subscribed');
        navigateAfterSuccess();
      }
    });
  };

  const handleEmailChange = (text: string) => {
    setEmail(text);
    sessionEmail = text; // Save to session storage
    setErrorMessage(null);  // Clear error when typing
    setShowGetSubscription(false);  // Reset subscription button state
    setDeepLinkSuccess(false);  // Reset deep link success state
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.headerLeft} onPress={handleBack}>
          <Ionicons name="chevron-back" size={32} color="#E5E5E5" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Enter your email</Text>
        <View style={styles.headerRight} />
      </View>

      <View style={styles.content}>
        <View>
          {/* Success Icon - shown when email filled via deep link */}
          {deepLinkSuccess && (
            <Image
              source={require('../../assets/icons/SignInTick.png')}
              style={styles.successIcon}
            />
          )}

          {/* Email Input */}
          <View style={[styles.inputContainer, errorMessage && styles.inputContainerError, deepLinkSuccess && styles.inputContainerSuccess]}>
            <Ionicons name="mail-outline" size={32} color="#E5E5E5" style={styles.inputIcon} />
            <TextInput
              style={styles.emailInput}
              placeholder="Enter your email here"
              placeholderTextColor="#3F444D"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              autoFocus={!params.email}
              value={email}
              onChangeText={handleEmailChange}
            />
          </View>

          {/* Success Message - shown when email filled via deep link */}
          {deepLinkSuccess && (
            <Text style={styles.successMessage}>You have been automatically signed in</Text>
          )}

          {/* Error Message */}
          {errorMessage && !deepLinkSuccess && (
            <Text style={styles.errorMessage}>{errorMessage}</Text>
          )}
        </View>

        <View>
          {/* Hint Text - only show for non-subscription errors */}
          {errorMessage && !showGetSubscription && (
            <Text style={styles.hintText}>Make sure you've entered your email correctly</Text>
          )}

          {/* Button: "Get subscription" or "Continue" */}
          {showGetSubscription ? (
            <TouchableOpacity
              style={styles.continueButtonActive}
              onPress={handleGetSubscription}
            >
              <LinearGradient
                colors={['#CC0000', '#840002']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.continueButtonGradient}
              >
                <Text style={styles.continueButtonText}>Get subscription</Text>
              </LinearGradient>
            </TouchableOpacity>
          ) : email.trim().length > 0 ? (
            <TouchableOpacity
              style={styles.continueButtonActive}
              onPress={handleContinue}
              disabled={isLoading}
            >
              <LinearGradient
                colors={['#CC0000', '#840002']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.continueButtonGradient}
              >
                {isLoading ? (
                  <ActivityIndicator size="small" color="#E5E5E5" />
                ) : (
                  <Text style={styles.continueButtonText}>Continue</Text>
                )}
              </LinearGradient>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={styles.continueButtonDisabled}
              disabled={true}
            >
              <Text style={styles.continueButtonText}>Continue</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const safeZonePaddingTop = isSmallScreen ? 40 : 79;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: safeZonePaddingTop,
    paddingBottom: 30,
  },
  headerLeft: {
    opacity: 0.8,
    width: 36,
    left: 20,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '600',
    color: Colors.textPrimary,
    top: -1,
    left: 1,
  },
  headerRight: {
    width: 36,
    right: 35,
  },
  content: {
    flex: 1,
    paddingHorizontal: 30,
    justifyContent: 'space-between',
    paddingBottom: 50,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(40, 43, 50, 0.5)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#282B32',
    paddingHorizontal: 20,
    paddingBottom: 16,
    paddingTop: 16,
    marginTop: 20,
  },
  inputContainerError: {
    borderColor: '#ED0000',
  },
  inputContainerSuccess: {
    borderColor: '#00D14B',
  },
  errorMessage: {
    color: '#ED0000',
    fontSize: 16,
    marginTop: 12,
    marginLeft: 12,
  },
  successIcon: {
    width: 265,
    height: 250,
    alignSelf: 'center',
    marginBottom: 30,
    marginTop: 20,
  },
  successMessage: {
    color: '#00D14B',
    fontSize: 16,
    marginTop: 12,
    marginLeft: 12,
  },
  hintText: {
    color: '#9CA3AF',
    fontSize: 16,
    marginBottom: 16,
    marginLeft: 12,
  },
  inputIcon: {
    marginRight: 20,
  },
  emailInput: {
    flex: 1,
    fontSize: 20,
    color: Colors.textPrimary,
  },
  continueButtonDisabled: {
    backgroundColor: '#282B32',
    width: width - 60,
    height: 60,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    opacity: 0.5,
  },
  continueButtonActive: {
    width: width - 60,
    height: 60,
    borderRadius: 20,
    overflow: 'hidden',
  },
  continueButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 60,
  },
  continueButtonText: {
    fontSize: 20,
    color: '#E5E5E5',
    fontWeight: '600',
  },
});
