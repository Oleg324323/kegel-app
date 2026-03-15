import React, { useEffect, useRef, useState } from 'react';
import { 
  View, 
  Text, 
  TouchableOpacity, 
  StyleSheet, 
  Dimensions,
  AppState,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { usePlacement, useSuperwall, useSuperwallEvents } from 'expo-superwall';
import LottieView from 'lottie-react-native';
import { Colors } from '../../styles/theme';
import { storageService } from '../../services/storageService';
import { trackEvent } from '../../services/mixpanelService';
import { useStripeSubscriptionRestore } from '../../hooks/useStripeSubscriptionRestore';

const { width, height } = Dimensions.get('window');
const isSmallScreen = height < 700; // iPhone SE is 667pt
const isMediumScreen = height < 830; // iPhone 13 mini is 812pt
const isMaxScreen = height > 900; // iPhone 15 Pro Max is 932pt

// Content sets that will be shown for 2 seconds each
const contentSets = [
  {
    title: "Building Your\nPersonal Workout Plan",
    description: "This will only take a moment"
  },
  {
    title: "Fine-tuning Your Program", 
    description: "Almost there, under 10 seconds"
  },
  {
    title: "Completing Your Setup",
    description: "Just 5 more seconds!"
  }
];


export default function Onboarding8Screen() {
  const router = useRouter();
  const [currentContentIndex, setCurrentContentIndex] = useState(0);
  const isPaywallPresented = useRef(false);
  const isInPurchaseFlow = useRef(false);
  const timerRef = useRef<number | null>(null);
  const animationRef = useRef<LottieView>(null);
  const { dismiss } = useSuperwall();

  useEffect(() => {
    trackEvent('Onboarding 8');
  }, []);

  // Track Superwall purchase flow events
  useSuperwallEvents({
    onSuperwallEvent: async (eventInfo) => {
      switch (eventInfo.event.event) {
        case 'transactionStart':
          console.log('🔐 Transaction started - setting purchase flow protection');
          isInPurchaseFlow.current = true;
          break;
        
        case 'transactionComplete':
          console.log('✅ Transaction completed - clearing purchase flow protection');
          isInPurchaseFlow.current = false;
          break;
        
        case 'transactionAbandon':
          console.log('❌ Transaction abandoned - dismissing paywall and redirecting to tutorial');
          isInPurchaseFlow.current = false;
          isPaywallPresented.current = false;
          try {
            router.replace('/tutorial'); // Then redirect
            await dismiss(); // Wait for paywall to close
          } catch (error) {
            console.error('Error dismissing paywall:', error);
            router.replace('/tutorial'); // Fallback redirect
          }
          break;
        
        case 'transactionTimeout':
        case 'transactionFail':
          console.log('⚠️ Transaction failed/timed out - clearing purchase flow protection');
          isInPurchaseFlow.current = false;
          break;
      }
    }
  });

  const { registerPlacement } = usePlacement({
    onError: (err) => {
      console.error("Paywall Error:", err);
      isPaywallPresented.current = false;
      // Fallback: proceed to tutorial on error
      router.replace('/tutorial');
    },
    onPresent: (info) => {
      console.log("Paywall Presented:", info);
      isPaywallPresented.current = true;
    },
    onDismiss: (info, result) => {
      console.log("Paywall Dismissed:", info, "Result:", result);
      isPaywallPresented.current = false;
      if (result.type === 'purchased') {
        trackEvent('Purchase', { placement: 'onboarding_finished' });
      }
      // Always proceed to tutorial after paywall interaction
      router.replace('/tutorial');
    },
  });

  // Stripe subscription restore hook
  const { restoreStripeSubscription, deactivateIfNoSubscription } = useStripeSubscriptionRestore();

  const handleBack = () => {
    // Clear timer when going back
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }
    router.back();
  };

  const showPaywall = async () => {
    // Stop the animation before showing paywall
    animationRef.current?.pause();
    
    // Mark onboarding as completed before showing paywall
    try {
      await storageService.setOnboardingCompleted(true);
      console.log('✅ Onboarding marked as completed');
    } catch (error) {
      console.error('Error marking onboarding as completed:', error);
    }
    
    try {
      deactivateIfNoSubscription(); // Non-blocking (fire and forget)
      await restoreStripeSubscription();
      await registerPlacement({
        placement: "onboarding finished",
        feature() {
          // Called immediately for already-subscribed users (no paywall shown)
          console.log('User already subscribed - proceeding to tutorial');
          router.replace('/tutorial');
        }
      });
    } catch (error) {
      console.error("Failed to register placement:", error);
      // Fallback: proceed to tutorial if placement registration fails
      router.replace('/tutorial');
    }
  };


  // Timer effect for content changes and paywall trigger
  useEffect(() => {
    const startTimer = () => {
      timerRef.current = setTimeout(() => {
        if (currentContentIndex < contentSets.length - 1) {
          // Move to next content
          setCurrentContentIndex(currentContentIndex + 1);
        } else {
          // After 6 seconds (3 content sets x 2 seconds), show paywall
          showPaywall();
        }
      }, 5000); // 5 seconds
    };

    startTimer();

    // Cleanup timer
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, [currentContentIndex]);

  // Set up AppState listener to detect when app becomes inactive
  useEffect(() => {
    const subscription = AppState.addEventListener('change', async (nextAppState) => {
      // When app becomes inactive (user swipes up/minimizes) and paywall is shown
      if (nextAppState === 'inactive' && isPaywallPresented.current) {
        // Only redirect to tutorial if user is NOT in an active purchase flow
        if (!isInPurchaseFlow.current) {
          console.log("App became inactive while paywall was presented (not in purchase flow), dismissing paywall...");
          isPaywallPresented.current = false;
          router.replace('/tutorial');
          await dismiss(); // Programmatically close the paywall
        } else {
          console.log("App became inactive but user is in purchase flow - keeping paywall open");
        }
      }
    });

    // Cleanup listener on unmount
    return () => {
      subscription.remove();
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, [router, dismiss]);

  const currentContent = contentSets[currentContentIndex];

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerCenter} />
        <View style={styles.headerRight} />
      </View>

      

      <View style={styles.content}>
        {/* Title */}
        <Text style={styles.title}>
          {currentContent.title}
        </Text>

        {/* Description */}
        <Text style={styles.description}>
          {currentContent.description}
        </Text>
      {/* Lottie Animation */}
      <LottieView
        autoPlay
        ref={animationRef}
        style={[styles.lottieAnimation, { transform: [{ rotate: '90deg' }] }]}
        source={require('../../assets/animations/charge.json')}
      />
      </View>
    </View>
  );
}

const descriptionMarginBottom = isSmallScreen ? 200 : 300;
const contentPaddingTop = isSmallScreen ? 120 : isMaxScreen ? 350 : 350;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#030915',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 20,
    paddingBottom: 30,
  },
  headerLeft: {
    opacity: 0.8,
    width: 36,
    left: 20,
  },
  headerCenter: {
    flex: 1,
  },
  headerRight: {
    width: 36,
    right: 35,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 30,
    paddingTop: contentPaddingTop,
  },
  title: {
    fontSize: 21,
    fontWeight: '600',
    color: Colors.textPrimary,
    textAlign: 'center',
    lineHeight: 32,
    marginBottom: 30,
  },
  description: {
    fontSize: 19,
    fontWeight: '400',
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 25,
    marginBottom: descriptionMarginBottom,
    zIndex: 10,
  },
  lottieAnimation: {
    width: 650,
    height: 650,
    alignSelf: 'center',
    position: 'absolute',
    bottom: -150,

  },
});