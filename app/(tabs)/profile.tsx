import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { usePlacement, useSuperwall } from 'expo-superwall';
import SettingsIcon from '../../assets/icons/SettingsIcon';
import { Colors } from '../../styles/theme';
import { storageService, DifficultyType, MainGoalType } from '../../services/storageService';
import { subscribeToDifficultyChanges } from '../../utils/workoutEvents';
import { useStripeSubscriptionRestore } from '../../hooks/useStripeSubscriptionRestore';
import { Dimensions } from 'react-native';

const { width, height } = Dimensions.get('window');
const isSmallScreen = height < 700; // iPhone SE is 667pt

export default function ProfileScreen() {
  const [currentDifficulty, setCurrentDifficulty] = useState<DifficultyType>('easy');
  const [currentMainGoal, setCurrentMainGoal] = useState<MainGoalType>('sexLife');
  const [showPremiumCard, setShowPremiumCard] = useState(false);
  const [stripeSubscriptionActive, setStripeSubscriptionActive] = useState(false);
  const [signedInEmail, setSignedInEmail] = useState<string | null>(null);

  // Superwall hooks
  const { subscriptionStatus } = useSuperwall();
  const { registerPlacement } = usePlacement({
    onPresent: (info) => {
      console.log("Paywall Presented:", info);
    },
    onDismiss: (info, result) => {
      console.log("Paywall Dismissed:", info, "Result:", result);
    },
    onError: (err) => {
      console.error("Paywall Error:", err);
    },
  });

  // Stripe subscription restore hook
  const { restoreStripeSubscription, deactivateIfNoSubscription } = useStripeSubscriptionRestore();

  // Subscribe to difficulty changes for instant updates
  useEffect(() => {
    // Load initial difficulty
    const loadInitialDifficulty = async () => {
      try {
        const difficulty = await storageService.getDifficulty();
        setCurrentDifficulty(difficulty);
      } catch (error) {
        console.error('Error loading initial difficulty:', error);
      }
    };
    
    loadInitialDifficulty();
    
    // Subscribe to difficulty change events
    const unsubscribe = subscribeToDifficultyChanges((difficulty) => {
      console.log(`🎯 Profile received difficulty change: ${difficulty}`);
      setCurrentDifficulty(difficulty);
    });
    
    return unsubscribe;
  }, []);
  
  // Load main goal and signed-in email from storage when screen gains focus
  useFocusEffect(
    React.useCallback(() => {
      const loadProfileData = async () => {
        try {
          const mainGoal = await storageService.getMainGoal();
          setCurrentMainGoal(mainGoal);

          const email = await storageService.getSignedInEmail();
          setSignedInEmail(email);
        } catch (error) {
          console.error('Error loading profile data:', error);
        }
      };
      loadProfileData();
    }, [])
  );

  // Check subscription status to show/hide premium card (hybrid: Superwall OR Stripe storage)
  useEffect(() => {
    const checkSubscriptionStatus = async () => {
      // Check Stripe subscription from storage
      const stripeStatus = await storageService.getStripeSubscriptionStatus();
      const isStripeActive = stripeStatus === 'active';
      setStripeSubscriptionActive(isStripeActive);

      // Wait for Superwall subscription status to be ready
      if (!subscriptionStatus?.status || subscriptionStatus.status === 'UNKNOWN') {
        console.log('⏳ Profile waiting for subscription status...', subscriptionStatus?.status);
        // Still check Stripe storage while waiting
        setShowPremiumCard(!isStripeActive);
        return;
      }

      console.log('✅ Profile subscription status ready:', subscriptionStatus.status);
      console.log('✅ Profile Stripe storage status:', stripeStatus);

      // Hybrid check: Show premium card only if NEITHER subscription is active
      const isSubscribed = subscriptionStatus.status === 'ACTIVE' || isStripeActive;
      setShowPremiumCard(!isSubscribed);
    };

    checkSubscriptionStatus();
  }, [subscriptionStatus]);

  // Refresh Stripe subscription status when screen gains focus
  useFocusEffect(
    React.useCallback(() => {
      const refreshStripeStatus = async () => {
        const stripeStatus = await storageService.getStripeSubscriptionStatus();
        const isStripeActive = stripeStatus === 'active';
        setStripeSubscriptionActive(isStripeActive);

        // Update premium card visibility with hybrid check
        const superwallActive = subscriptionStatus?.status === 'ACTIVE';
        const isSubscribed = superwallActive || isStripeActive;
        setShowPremiumCard(!isSubscribed);
      };
      refreshStripeStatus();
    }, [subscriptionStatus])
  );

  // Helper function to get difficulty description
  const getDifficultyDescription = (): string => {
    switch (currentDifficulty) {
      case 'easy':
        return 'Easy';
      case 'medium':
        return 'Medium';
      case 'mediumPlus':
        return 'Medium +';
      case 'hard':
        return 'Hard';
      case 'hardPlus':
        return 'Hard +';
      case 'extreme':
        return 'Extreme';
      default:
        return 'Easy';
    }
  };
  
  // Helper function to get main goal description
  const getGoalDescription = (): string => {
    return currentMainGoal === 'sexLife' ? 'Improve sex life' : 'Improve health';
  };

  // Handle main goal card press
  const handleMainGoalPress = () => {
    router.push('/setMainGoal');
  };

  // Handle difficulty card press
  const handleDifficultyPress = () => {
    router.push('/setDifficulty');
  };

  // Handle settings icon press
  const handleSettingsPress = () => {
    router.push('/settings');
  };

  // Handle account card press (only when signed out)
  const handleAccountPress = () => {
    if (!signedInEmail) {
      router.push('/onboarding/sign-in');
    }
  };

  // Handle premium card press
  const handlePremiumPress = async () => {
    try {
      deactivateIfNoSubscription(); // Non-blocking (fire and forget)
      await restoreStripeSubscription();
      await registerPlacement({
        placement: "profile_button"
      });
    } catch (error) {
      console.error("Failed to register placement:", error);
    }
  };

  return (
    <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerLeft} />
          <Text style={styles.headerTitle}>Profile</Text>
          <TouchableOpacity style={styles.headerRight} onPress={handleSettingsPress}>
            <SettingsIcon width={24} height={24} />
          </TouchableOpacity>
        </View>

        {/* Account Card - Always visible, clickable when signed out */}
        <TouchableOpacity
          style={styles.profileCardGray}
          onPress={handleAccountPress}
          activeOpacity={signedInEmail ? 1 : 0.7}
          disabled={!!signedInEmail}
        >
          <LinearGradient
            colors={['#101625', '#0F1826', '#040509']}
            start={{ x: 0.3, y: 0 }}
            end={{ x: 0.7, y: 1 }}
            style={[styles.profileCardGradient, { opacity: 0.8, height: 150 }]}
          />
          <View style={styles.profileCardContent}>
            <Text style={styles.profileCardEmoji}>👨‍💼</Text>
            <View style={styles.profileCardTextContainer}>
              <Text style={styles.profileCardTitle}>{signedInEmail ? 'Account' : 'Sign in'}</Text>
              <Text style={styles.profileCardDescriptionAccount}>{signedInEmail || 'Access your account here'}</Text>
            </View>
            {!signedInEmail && (
              <Ionicons name="chevron-forward" size={32} color="#E5E5E5" style={styles.profileCardArrow} />
            )}
          </View>
        </TouchableOpacity>
        {/* Premium Card - Only shows for non-subscribed users */}
        {showPremiumCard && (
          <TouchableOpacity style={styles.profileCardRed} onPress={handlePremiumPress} activeOpacity={0.7}>
            <LinearGradient
              colors={['#CC0000', '#840002']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.profileCardGradient}
            />
            <View style={styles.profileCardContent}>
              <Text style={styles.profileCardEmoji}>🔋</Text>
              <View style={styles.profileCardTextContainer}>
                <Text style={styles.profileCardTitle}>Get Kegel Power Premium</Text>
                <Text style={styles.profileCardDescriptionPremium}>Unlock access to full training program and personal insights</Text>
              </View>
            </View>
          </TouchableOpacity>
        )}

        {/* Main Goal Card */}
        <TouchableOpacity style={styles.profileCardGray} onPress={handleMainGoalPress} activeOpacity={0.7}>
          <LinearGradient
            colors={['#101625', '#0F1826', '#040509']}
            start={{ x: 0.3, y: 0 }}
            end={{ x: 0.7, y: 1 }}
            style={[styles.profileCardGradient, { opacity: 0.8, height: 150}]}
          />
          <View style={styles.profileCardContent}>
            <Text style={styles.profileCardEmoji}>🎯</Text>
            <View style={styles.profileCardTextContainer}>
              <Text style={styles.profileCardTitle}>Main Goal</Text>
              <Text style={styles.profileCardDescription}>{getGoalDescription()}</Text>
            </View>
            <Ionicons name="chevron-forward" size={32} color="#E5E5E5" style={styles.profileCardArrow} />
          </View>
        </TouchableOpacity>

        {/* Difficulty Card */}
        <TouchableOpacity style={styles.profileCardGray} onPress={handleDifficultyPress} activeOpacity={0.7}>
          <LinearGradient
            colors={['#101625', '#0F1826', '#040509']}
            start={{ x: 0.3, y: 0 }}
            end={{ x: 0.7, y: 1 }}
            style={[styles.profileCardGradient, { opacity: 0.8, height: 150 }]}
          />
          <View style={styles.profileCardContent}>
            <Text style={styles.profileCardEmoji}>💪</Text>
            <View style={styles.profileCardTextContainer}>
              <Text style={styles.profileCardTitle}>Difficulty</Text>
              <Text style={styles.profileCardDescription}>{getDifficultyDescription()}</Text>
            </View>
            <Ionicons name="chevron-forward" size={32} color="#E5E5E5" style={styles.profileCardArrow} />
          </View>
        </TouchableOpacity>
    </View>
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
  headerTitle: {
    fontSize: 28,
    fontWeight: '600',
    color: Colors.textPrimary,
    left: 1,
    top: -1,
  },
  headerLeft: {
    opacity: 0.8,
    width: 36,
    left: 20,
  },
  headerRight: {
    width: 36,
    right: 35,
  },
  profileCardGray: {
    marginHorizontal: 20,
    marginBottom: 22,
    borderRadius: 16,
    height: 90,
    position: 'relative',
    overflow: 'hidden',
  },
  profileCardRed: {
    marginHorizontal: 20,
    marginBottom: 22,
    borderRadius: 16,
    height: 115,
    position: 'relative',
    overflow: 'hidden',
  },
  profileCardGradient: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 16,
  },
  profileCardContent: {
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
  profileCardEmoji: {
    fontSize: 40,
    textAlign: 'center',
  },
  profileCardTextContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  profileCardTitle: {
    fontSize: 19,
    fontWeight: '600',
    color: '#E5E5E5',
    marginBottom: 10,
  },
  profileCardDescription: {
    fontSize: 15,
    fontWeight: '400',
    color: '#9CA3AF',
  },
  profileCardDescriptionAccount: {
    fontSize: 15,
    fontWeight: '400',
    color: '#E5E5E5',
  },
  profileCardDescriptionPremium: {
    fontSize: 15,
    fontWeight: '400',
    color: '#E5E5E5',
  },
  profileCardArrow: {
    opacity: 0.8,
  },
}); 