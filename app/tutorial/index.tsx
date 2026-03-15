import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useSuperwall, usePlacement } from 'expo-superwall';
import LockIcon from '../../assets/icons/LockIcon';
import CountdownBackground from '../../assets/icons/CountdownBackground';
import { Colors } from '../../styles/theme';
import { storageService } from '../../services/storageService';
import { trackEvent } from '../../services/mixpanelService';
import { useStripeSubscriptionRestore } from '../../hooks/useStripeSubscriptionRestore';

const { width, height } = Dimensions.get('window');
const isSmallScreen = height < 700; // iPhone SE is 667pt

export default function TutorialScreen() {
  const [tutorial1Completed, setTutorial1Completed] = useState(false);
  const [tutorial2Completed, setTutorial2Completed] = useState(false);
  const [tutorial3Completed, setTutorial3Completed] = useState(false);
  const [countdownTime, setCountdownTime] = useState(300); // 5 minutes in seconds
  const [showPromoButton, setShowPromoButton] = useState(false);
  const [stripeSubscriptionActive, setStripeSubscriptionActive] = useState(false);
  const countdownInterval = useRef<number | null>(null);

  const { subscriptionStatus } = useSuperwall();
  const { registerPlacement } = usePlacement({
    onPresent: (info) => {
      console.log("Paywall Presented:", info);
    },
    onDismiss: (info, result) => {
      console.log("Paywall Dismissed:", info, "Result:", result);
      if (result.type === 'purchased') {
        trackEvent('Purchase', { placement: 'tutorial_index' });
      }
    },
    onError: (err) => {
      console.error("Paywall Error:", err);
    },
  });

  // Stripe subscription restore hook
  const { restoreStripeSubscription, deactivateIfNoSubscription } = useStripeSubscriptionRestore();

  useEffect(() => {
    const loadCompletionStatus = async () => {
      try {
        // Only proceed if subscription status is determined (not UNKNOWN or undefined)
        if (!subscriptionStatus?.status || subscriptionStatus.status === 'UNKNOWN') {
          console.log('⏳ Tutorial waiting for subscription status...', subscriptionStatus?.status);
          return; // Exit early, wait for next status update
        }

        console.log('✅ Tutorial subscription status ready:', subscriptionStatus.status);

        // Load tutorial completion statuses using centralized storage service
        const statuses = await storageService.getAllTutorialStatuses();
        
        setTutorial1Completed(statuses.tutorial1Completed);
        setTutorial2Completed(statuses.tutorial2Completed);
        setTutorial3Completed(statuses.tutorial3Completed);

        // Check Stripe subscription from storage (hybrid check)
        const stripeStatus = await storageService.getStripeSubscriptionStatus();
        const isStripeActive = stripeStatus === 'active';
        setStripeSubscriptionActive(isStripeActive);

        // Check if user should see the promo button (hybrid: Superwall OR Stripe storage)
        const isSubscribed = subscriptionStatus.status === 'ACTIVE' || isStripeActive;
        console.log('Tutorial subscription check - Superwall:', subscriptionStatus.status, 'Stripe storage:', stripeStatus, 'isSubscribed:', isSubscribed);
        setShowPromoButton(!isSubscribed);
        
        // Always start timer at 5 minutes for non-subscribed users
        if (!isSubscribed) {
          setCountdownTime(300); // Always start at 5 minutes
        }
      } catch (error) {
        console.error('Error loading tutorial completion status:', error);
      }
    };

    loadCompletionStatus();
  }, [subscriptionStatus]);

  // Re-check completion status and Stripe subscription when component becomes focused
  useFocusEffect(
    React.useCallback(() => {
      const checkStatusOnFocus = async () => {
        try {
          // Load tutorial completion statuses using centralized storage service
          const statuses = await storageService.getAllTutorialStatuses();

          setTutorial1Completed(statuses.tutorial1Completed);
          setTutorial2Completed(statuses.tutorial2Completed);
          setTutorial3Completed(statuses.tutorial3Completed);

          // Re-check Stripe subscription from storage
          const stripeStatus = await storageService.getStripeSubscriptionStatus();
          const isStripeActive = stripeStatus === 'active';
          setStripeSubscriptionActive(isStripeActive);

          // Update promo button visibility (hybrid check)
          const isSubscribed = subscriptionStatus?.status === 'ACTIVE' || isStripeActive;
          setShowPromoButton(!isSubscribed);
        } catch (error) {
          console.error('Error checking status on focus:', error);
        }
      };

      checkStatusOnFocus();
    }, [subscriptionStatus])
  );

  const handleFirstCardPress = () => {
    router.push('/tutorial/tutorial1');
    //router.push('/workout');
  };

  const handleSecondCardPress = async () => {
    if (tutorial1Completed) {
      // Hybrid subscription check: Superwall OR Stripe storage
      const isSubscribed = subscriptionStatus?.status === 'ACTIVE' || stripeSubscriptionActive;
      console.log('Second card press - Superwall:', subscriptionStatus?.status, 'Stripe storage active:', stripeSubscriptionActive, 'isSubscribed:', isSubscribed);

      if (!isSubscribed) {
        // Show paywall for non-subscribed users
        try {
          deactivateIfNoSubscription(); // Non-blocking (fire and forget)
          await restoreStripeSubscription();
          await registerPlacement({
            placement: "7 day free trial offer"
          });
        } catch (error) {
          console.error("Failed to register placement:", error);
        }
      } else {
        // Proceed to tutorial2 for subscribed users
        router.push('/tutorial/tutorial2');
      }
    }
  };

  const handleThirdCardPress = () => {
    if (tutorial2Completed) {
      router.push('/tutorial/tutorial3');
    }
  };
  
  // Timer countdown effect with auto-restart
  useEffect(() => {
    if (showPromoButton) {
      countdownInterval.current = setInterval(() => {
        setCountdownTime((prevTime) => {
          if (prevTime <= 1) {
            // Reset to 5 minutes when timer reaches 0
            return 300;
          }
          return prevTime - 1;
        });
      }, 1000);
      
      return () => {
        if (countdownInterval.current) {
          clearInterval(countdownInterval.current);
        }
      };
    }
  }, [showPromoButton]);
  
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };
  
  const handlePromoButtonPress = async () => {
    try {
      deactivateIfNoSubscription(); // Non-blocking (fire and forget)
      await restoreStripeSubscription();
      await registerPlacement({
        placement: "7 day free trial offer"
      });
    } catch (error) {
      console.error("Failed to register placement:", error);
    }
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Prepare for the first training</Text>
      </View>

      {/* Progress Bars */}
      <View style={styles.progressContainer}>
        <View style={[styles.progressBar, tutorial1Completed && styles.progressBarCompleted]} />
        <View style={[styles.progressBar, tutorial2Completed && styles.progressBarCompleted]} />
        <View style={[styles.progressBar, tutorial3Completed && styles.progressBarCompleted]} />
      </View>

      {/* Cards Container */}
      <View style={styles.cardsContainer}>
        {/* First Card - Active/Completed */}
        <TouchableOpacity style={styles.tutorialCardActive} onPress={handleFirstCardPress} activeOpacity={0.7}>
          <LinearGradient
            colors={tutorial1Completed ? ['#101625', '#0F1826', '#040509'] : ['#CC0000', '#840002']}
            start={tutorial1Completed ? { x: 0.3, y: 0 } : { x: 0, y: 0 }}
            end={tutorial1Completed ? { x: 0.7, y: 1 } : { x: 1, y: 0 }}
            style={tutorial1Completed ? [styles.tutorialCardGradient, { opacity: 0.8, padding: 0, height: 190 }] : styles.tutorialCardGradient}
          />
          <View style={styles.tutorialCardContent}>
            <Text style={styles.tutorialCardEmoji}>📊</Text>
            <View style={styles.tutorialCardTextContainer}>
              <Text style={styles.tutorialCardTitle}>What results to expect when</Text>
              <Text style={styles.tutorialCardDescription}>Find out what improvements you'll get with Kegel Workouts</Text>
            </View>
            <Ionicons name="chevron-forward" size={32} color="#E5E5E5" style={styles.tutorialCardArrow} />
          </View>
        </TouchableOpacity>

        {/* Second Card - Inactive/Active/Completed */}
        {tutorial1Completed ? (
          <TouchableOpacity style={styles.tutorialCardActive} onPress={handleSecondCardPress} activeOpacity={0.7}>
            <LinearGradient
              colors={tutorial2Completed ? ['#101625', '#0F1826', '#040509'] : ['#CC0000', '#840002']}
              start={tutorial2Completed ? { x: 0.3, y: 0 } : { x: 0, y: 0 }}
              end={tutorial2Completed ? { x: 0.7, y: 1 } : { x: 1, y: 0 }}
              style={tutorial2Completed ? [styles.tutorialCardGradient, { opacity: 0.8, padding: 0, height: 190 }] : styles.tutorialCardGradient}
            />
            <View style={styles.tutorialCardContent}>
              <Text style={styles.tutorialCardEmoji}>🧠</Text>
              <View style={styles.tutorialCardTextContainer}>
                <Text style={styles.tutorialCardTitle}>Understand your PF muscles</Text>
                <Text style={styles.tutorialCardDescription}>Find the muscles you'll strengthen in Kegel Workouts</Text>
              </View>
              <Ionicons name="chevron-forward" size={32} color="#E5E5E5" style={styles.tutorialCardArrow} />
            </View>
          </TouchableOpacity>
        ) : (
          <View style={styles.tutorialCardInactive}>
            <View style={styles.tutorialCardInactiveBackground} />
            <View style={styles.tutorialCardContent}>
              <Text style={styles.tutorialCardEmoji}>🧠</Text>
              <View style={styles.tutorialCardTextContainer}>
                <Text style={styles.tutorialCardTitle}>Understand your PF muscles</Text>
                <Text style={styles.tutorialCardDescription}>Find the muscles you'll strengthen in Kegel Workouts</Text>
              </View>
              <LockIcon width={24} height={24} style={styles.tutorialCardLock} />
            </View>
          </View>
        )}

        {/* Third Card - Inactive/Active */}
        {tutorial2Completed ? (
          <TouchableOpacity style={styles.tutorialCardActive} onPress={handleThirdCardPress} activeOpacity={0.7}>
            <LinearGradient
              colors={['#CC0000', '#840002']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.tutorialCardGradient}
            />
            <View style={styles.tutorialCardContent}>
              <Text style={styles.tutorialCardEmoji}>🧑‍🏫</Text>
              <View style={styles.tutorialCardTextContainer}>
                <Text style={styles.tutorialCardTitle}>Learn basic Kegel Exercises</Text>
                <Text style={styles.tutorialCardDescription}>Get the right technique before starting your first Kegel Workout</Text>
              </View>
              <Ionicons name="chevron-forward" size={32} color="#E5E5E5" style={styles.tutorialCardArrow} />
            </View>
          </TouchableOpacity>
        ) : (
          <View style={styles.tutorialCardInactive}>
            <View style={styles.tutorialCardInactiveBackground} />
            <View style={styles.tutorialCardContent}>
              <Text style={styles.tutorialCardEmoji}>🧑‍🏫</Text>
              <View style={styles.tutorialCardTextContainer}>
                <Text style={styles.tutorialCardTitle}>Learn basic Kegel Exercises</Text>
                <Text style={styles.tutorialCardDescription}>Get the right technique before starting your first Kegel Workout</Text>
              </View>
              <LockIcon width={24} height={24} style={styles.tutorialCardLock} />
            </View>
          </View>
        )}
      </View>
      
      {/* Promotional Button - Only shows for non-subscribed users */}
      {showPromoButton && (
        <View style={styles.promoWrapper}>
          {/* Main Button with Border */}
          <TouchableOpacity 
            style={styles.promoButton}
            onPress={handlePromoButtonPress}
            activeOpacity={0.8}
          >
            {/* Limited Offer Label with Gradient - Now inside button */}
            <LinearGradient
              colors={['#CC0000', '#840002']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.limitedOfferLabel}
            >
              <Text style={styles.limitedOfferText}>LIMITED OFFER: </Text>
              <CountdownBackground style={styles.countdownBg} />
              <Text style={styles.timerText}>{formatTime(countdownTime)}</Text>
            </LinearGradient>
            
            <View style={[styles.clockEmojiContainer, { transform: [{ rotate: '18.61deg' }] }]}>
              <Text style={styles.clockEmoji}>⏰</Text>
            </View>
            <Text style={styles.promoText}>7-day FREE trial</Text>
            <View style={styles.startButton}>
              <Text style={styles.startButtonText}>Start</Text>
            </View>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const safeZonePaddingTop = isSmallScreen ? 39 : 79;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    paddingTop: safeZonePaddingTop,
    paddingBottom: 20,
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '600',
    color: Colors.textPrimary,
    textAlign: 'center',
  },
  progressContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 10,
    marginBottom: 40,
    marginTop: 3,
  },
  progressBar: {
    width: 90,
    height: 7.5,
    backgroundColor: '#3F444D',
    borderRadius: 30,
  },
  progressBarCompleted: {
    backgroundColor: '#CC0000',
  },
  cardsContainer: {
    paddingHorizontal: 20,
    gap: 22,
  },
  tutorialCardActive: {
    borderRadius: 16,
    height: 115,
    position: 'relative',
    overflow: 'hidden',
  },
  tutorialCardInactive: {
    borderRadius: 16,
    height: 115,
    position: 'relative',
    overflow: 'hidden',
  },
  tutorialCardGradient: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 16,
  },
  tutorialCardInactiveBackground: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#282B32',
    opacity: 0.5,
    borderRadius: 16,
  },
  tutorialCardContent: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    gap: 20,
  },
  tutorialCardEmoji: {
    fontSize: 40,
    textAlign: 'center',
  },
  tutorialCardTextContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  tutorialCardTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#E5E5E5',
    marginBottom: 10,
    width: 250,
  },
  tutorialCardDescription: {
    fontSize: 13,
    fontWeight: '400',
    color: '#E5E5E5',
  },
  tutorialCardArrow: {
    opacity: 0.8,
  },
  tutorialCardLock: {
    opacity: 0.9,
    right: 4,
  },
  promoWrapper: {
    position: 'absolute',
    bottom: 30,
    left: 0,
    right: 0,
    width: width,
  },
  limitedOfferLabel: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 5,
    bottom: 65,
    left: 15,
    zIndex: 2,
    width: 197,
  },
  limitedOfferText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#E5E5E5',
  },
  timerText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#E5E5E5',
    position: 'absolute',
    left: 140,
  },
  promoButton: {
    position: 'relative',
    flexDirection: 'row',
    alignItems: 'center',
    height: 80,
    backgroundColor: 'transparent',
    borderWidth: 3,
    borderColor: '#CC0000',
    borderRadius: 20,
    paddingHorizontal: 20,
    marginHorizontal: 0,
  },
  clockEmojiContainer: {
    position: 'absolute',
    zIndex: 3,
    left: 10,
    top: 1,
  },
  clockEmoji: {
    fontSize: 65,
    marginRight: 15,
  },
  promoText: {
    flex: 1,
    fontSize: 23,
    fontWeight: '600',
    color: '#E5E5E5',
    marginLeft: 75,
  },
  startButton: {
    backgroundColor: '#3F444D',
    paddingHorizontal: 25,
    paddingVertical: 12,
    borderRadius: 15,
  },
  startButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#E5E5E5',
  },
  countdownBg: {
    position: 'absolute',
    transform: [{ scale: 0.5 }],
    right: -20,
    top: -4,
  },
});