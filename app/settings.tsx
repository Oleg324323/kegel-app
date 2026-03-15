import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Switch,
  Alert,
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { usePlacement, useSuperwall, useUser } from 'expo-superwall';
import * as WebBrowser from 'expo-web-browser';
import Constants from 'expo-constants';
import { Colors } from '../styles/theme';
import { storageService, WeekData, DayData } from '../services/storageService';
import { emitWorkoutCompleted } from '../utils/workoutEvents';
import { trackEvent } from '../services/mixpanelService';
import { useStripeSubscriptionRestore } from '../hooks/useStripeSubscriptionRestore';
import { stripeSubscriptionService } from '../services/stripeSubscriptionService';
import { Dimensions } from 'react-native';

const { width, height } = Dimensions.get('window');
const isSmallScreen = height < 700; // iPhone SE is 667pt

export default function SettingsScreen() {
  const [vibrationsEnabled, setVibrationsEnabled] = useState(true);
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [stripeSubscriptionActive, setStripeSubscriptionActive] = useState(false);
  const [fetchedUserId, setFetchedUserId] = useState<string>('Loading...');
  const [signedInEmail, setSignedInEmail] = useState<string | null>(null);
  const [billingPortalUrl, setBillingPortalUrl] = useState<string | null>(null);

  // Superwall hooks
  const { subscriptionStatus, getUserAttributes } = useSuperwall();
  const { registerPlacement } = usePlacement({
    onPresent: (info) => {
      console.log("Paywall Presented:", info);
    },
    onDismiss: (info, result) => {
      console.log("Paywall Dismissed:", info, "Result:", result);
      // Track purchase event if user subscribed
      if (result.type === 'purchased') {
        trackEvent('Purchase', {
          user_id: fetchedUserId,
          placement: 'settings_button',
        });
      }
    },
    onError: (err) => {
      console.error("Paywall Error:", err);
    },
  });

  // Stripe subscription restore hook
  const { restoreStripeSubscription, deactivateIfNoSubscription } = useStripeSubscriptionRestore();

  // Get setSubscriptionStatus for manual deactivation on logout
  const { setSubscriptionStatus } = useUser();

  // Dynamic values for footer
  const appVersion = Constants.expoConfig?.version ?? '2.0.7';
  const userId = fetchedUserId;

  const handleBack = () => {
    router.back();
  };

  // Check subscription status (hybrid: Superwall OR Stripe storage)
  useEffect(() => {
    const checkSubscriptionStatus = async () => {
      // Check Stripe subscription from storage
      const stripeStatus = await storageService.getStripeSubscriptionStatus();
      const isStripeActive = stripeStatus === 'active';
      setStripeSubscriptionActive(isStripeActive);

      // Wait for Superwall subscription status to be ready
      if (!subscriptionStatus?.status || subscriptionStatus.status === 'UNKNOWN') {
        console.log('⏳ Settings waiting for subscription status...', subscriptionStatus?.status);
        // Still check Stripe storage while waiting
        setIsSubscribed(isStripeActive);
        return;
      }

      console.log('✅ Settings subscription status ready:', subscriptionStatus.status);
      console.log('✅ Settings Stripe storage status:', stripeStatus);

      // Hybrid check: subscribed if EITHER subscription is active
      const subscribed = subscriptionStatus.status === 'ACTIVE' || isStripeActive;
      setIsSubscribed(subscribed);
    };

    checkSubscriptionStatus();
  }, [subscriptionStatus]);

  // Refresh Stripe subscription status and signed-in email when screen gains focus
  useFocusEffect(
    React.useCallback(() => {
      const refreshSettingsData = async () => {
        const stripeStatus = await storageService.getStripeSubscriptionStatus();
        const isStripeActive = stripeStatus === 'active';
        setStripeSubscriptionActive(isStripeActive);

        // Update subscription state with hybrid check
        const superwallActive = subscriptionStatus?.status === 'ACTIVE';
        const subscribed = superwallActive || isStripeActive;
        setIsSubscribed(subscribed);

        // Load signed-in email
        const email = await storageService.getSignedInEmail();
        setSignedInEmail(email);

        // Fire-and-forget: Refresh Stripe subscription status via API
        if (email) {
          stripeSubscriptionService.checkSubscription(email).then(async (result) => {
            if (result.success && result.data) {
              if (result.data.hasActiveSubscription) {
                await storageService.setStripeSubscriptionActive();
                setStripeSubscriptionActive(true);
              } else {
                await storageService.clearStripeSubscriptionStatus();
                setStripeSubscriptionActive(false);
                setBillingPortalUrl(null); // Clear if no subscription

                // Deactivate Superwall if storage had active before API call
                if (isStripeActive) {
                  setSubscriptionStatus({ status: "INACTIVE" });
                  console.log('🔄 Superwall manually set to INACTIVE - Stripe subscription expired');
                }
              }
            }
          });

          // Fire-and-forget: Pre-fetch billing portal link
          stripeSubscriptionService.getBillingPortalLink(email).then((result) => {
            if (result.success && result.url) {
              setBillingPortalUrl(result.url);
            } else {
              setBillingPortalUrl(null);
            }
          });
        }
      };
      refreshSettingsData();
    }, [subscriptionStatus])
  );

  // Fetch user ID from Superwall
  useEffect(() => {
    const fetchUserId = async () => {
      try {
        const attributes = await getUserAttributes();
        console.log('📋 Fetched user attributes:', attributes);
        // Prefer appUserId, fallback to aliasId
        const userId = attributes.appUserId || attributes.aliasId || 'Unknown';
        setFetchedUserId(userId);
        console.log('✅ User ID set to:', userId);
      } catch (error) {
        console.error('❌ Error fetching user attributes:', error);
        setFetchedUserId('Error loading ID');
      }
    };

    fetchUserId();
  }, [getUserAttributes]);

  // Generate weeks data (same logic as onboarding8 for consistency)
  const generateWeeksData = async (): Promise<WeekData[]> => {
    const today = new Date();
    
    // Get user's first workout date from storage
    const firstWorkoutDateStr = await storageService.getFirstWorkoutDate();
    
    let startDate: Date;
    if (firstWorkoutDateStr) {
      // Parse the first workout date
      const firstWorkoutDate = new Date(firstWorkoutDateStr);
      
      // Find Monday of the week containing first workout date (Week 1 starts here)
      const dayOfWeek = firstWorkoutDate.getDay();
      const daysToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1; // Sunday is 0, Monday is 1
      startDate = new Date(firstWorkoutDate);
      startDate.setDate(firstWorkoutDate.getDate() - daysToMonday);
    } else {
      // Fallback: if no first workout date, use current week Monday
      const dayOfWeek = today.getDay();
      const daysToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
      startDate = new Date(today);
      startDate.setDate(today.getDate() - daysToMonday);
    }
    
    const weeks: WeekData[] = [];
    const dayNames = ['mo', 'tu', 'we', 'th', 'fr', 'sa', 'su'];
    
    // Calculate how many weeks from start date to current date + some future weeks
    const msPerWeek = 7 * 24 * 60 * 60 * 1000; // milliseconds per week
    const weeksFromStartToCurrent = Math.floor((today.getTime() - startDate.getTime()) / msPerWeek);
    const totalWeeks = Math.max(weeksFromStartToCurrent + 8, 12); // Show current + 8 future weeks, minimum 12 weeks
    
    for (let weekIndex = 0; weekIndex < totalWeeks; weekIndex++) {
      const weekStartDate = new Date(startDate);
      weekStartDate.setDate(startDate.getDate() + (weekIndex * 7));
      
      const days: DayData[] = [];
      
      for (let dayIndex = 0; dayIndex < 7; dayIndex++) {
        const currentDate = new Date(weekStartDate);
        currentDate.setDate(weekStartDate.getDate() + dayIndex);
        
        const dayNumber = currentDate.getDate();
        const isToday = currentDate.toDateString() === today.toDateString();
        
        // Convert date to YYYY-MM-DD format for storage service
        const year = currentDate.getFullYear();
        const month = String(currentDate.getMonth() + 1).padStart(2, '0');
        const day = String(currentDate.getDate()).padStart(2, '0');
        const dateString = `${year}-${month}-${day}`;
        
        const sessionsCompleted = await storageService.getWorkoutCount(dateString);
        
        days.push({
          dayOfWeek: dayIndex + 1,
          dayNumber,
          dayName: dayNames[dayIndex],
          sessionsCompleted,
          isToday
        });
      }
      
      // Generate week titles
      let weekTitle;
      if (weekIndex === 0) {
        weekTitle = "First Steps to Kegel";
      } else if (weekIndex === 1) {
        weekTitle = "Mastering the Essentials";
      } else if (weekIndex >= 2 && weekIndex <= 7) {
        weekTitle = "Building Core Strength";
      } else {
        weekTitle = "Maintaining the Strength";
      }
      
      weeks.push({
        week: weekIndex + 1,
        title: weekTitle,
        isUnlocked: weekIndex <= 7, // First 8 weeks unlocked
        days
      });
    }
   
   return weeks;
  };

  const handleSubscriptionPress = async () => {
    try {
      deactivateIfNoSubscription(); // Non-blocking (fire and forget)
      await restoreStripeSubscription();
      await registerPlacement({
        placement: "settings_button"
      });
    } catch (error) {
      console.error("Failed to register placement:", error);
    }
  };

  const handleBillingTerms = () => {
    router.push('/billing_terms');
  };

  const handleBillingCenter = async () => {
    if (billingPortalUrl) {
      // Use pre-fetched URL (instant)
      await WebBrowser.openBrowserAsync(billingPortalUrl);
    } else if (signedInEmail) {
      // Fallback: fetch on demand if pre-fetch didn't complete
      try {
        const result = await stripeSubscriptionService.getBillingPortalLink(signedInEmail);
        if (result.success && result.url) {
          await WebBrowser.openBrowserAsync(result.url);
        } else {
          Alert.alert('Error', 'Unable to open billing center. Please try again.');
        }
      } catch (error) {
        console.error('Billing center error:', error);
        Alert.alert('Error', 'Unable to open billing center. Please try again.');
      }
    }
  };

  const handleContactUs = () => {
    router.push('/contact_us');
  };

  const handlePrivacyPolicy = async () => {
    await WebBrowser.openBrowserAsync('https://www.termsfeed.com/live/c61a8a44-f66d-4669-ad9f-faee10d11010');
  };

  const handleTermsOfUse = async () => {
    await WebBrowser.openBrowserAsync('https://www.termsfeed.com/live/2b2a27ed-1a1c-4ada-b6b8-d5a6cdc246f3');
  };

  const handleDeleteAccount = async () => {
    Alert.alert(
      "Delete Account",
      "Are you sure you want to delete your account? This will erase all your data and progress. This action cannot be undone.",
      [
        {
          text: "Cancel",
          style: "cancel"
        },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              console.log('🗑️ Starting account deletion...');

              // Clear ALL data (including tutorial and onboarding)
              await storageService.clearAllData();
              console.log('✅ All account data deleted');

              // Route to onboarding index
              router.push('/onboarding');

              // Show success alert after routing
              setTimeout(() => {
                Alert.alert(
                  "Account Deleted",
                  "Your account and all data have been successfully deleted.",
                  [{ text: "OK" }]
                );
              }, 100);

            } catch (error) {
              console.error('❌ Account deletion failed:', error);
              Alert.alert(
                "Error",
                "Failed to delete account. Please try again.",
                [{ text: "OK" }]
              );
            }
          }
        }
      ]
    );
  };

  const handleResetProgress = async () => {
    Alert.alert(
      "Reset Progress",
      "Are you sure you want to reset all progress? This action cannot be undone.",
      [
        { 
          text: "Cancel", 
          style: "cancel" 
        },
        { 
          text: "Reset", 
          style: "destructive",
          onPress: async () => {
            try {
              console.log('🔄 Starting progress reset...');

              // 1. Clear progress data (preserves tutorial/onboarding completion)
              await storageService.clearProgressData();
              console.log('✅ Progress data cleared (tutorial/onboarding preserved)');
              
              // 2. Immediately rebuild initial data (like onboarding8)
              const today = storageService.getTodayDateString();
              await storageService.setFirstWorkoutDate(today);
              await storageService.setLastCheckedDate(today);
              console.log('✅ Initial workout data rebuilt');
              
              // Reset difficulty to easy
              await storageService.setDifficulty('easy');
              console.log('✅ Difficulty reset to easy');
              
              // Reset main goal to sexLife
              await storageService.setMainGoal('sexLife');
              console.log('✅ Main goal reset to sexLife');
              
              // Reset phase data
              await storageService.resetPhaseData();
              console.log('✅ Phase data reset to defaults');
              
              // 3. Pre-generate weeks data for instant loading
              const weeksData = await generateWeeksData();
              await storageService.setCachedWeeksData(weeksData);
              await storageService.setWeeksCacheDate(today);
              console.log('✅ Weeks data generated and cached');
              
              // 4. Emit event to refresh all UI components
              emitWorkoutCompleted(today);
              console.log('✅ UI refresh event emitted');
              
              // 5. Show success dialog
              Alert.alert(
                "Progress Reset",
                "Your progress has been successfully reset. You can start fresh!",
                [{ text: "OK" }]
              );
              
            } catch (error) {
              console.error('❌ Reset failed:', error);
              Alert.alert(
                "Error", 
                "Failed to reset progress. Please try again.",
                [{ text: "OK" }]
              );
            }
          }
        }
      ]
    );
  };

  const handleSignOut = () => {
    Alert.alert(
      "Sign Out",
      "Are you sure you want to sign out?",
      [
        {
          text: "Cancel",
          style: "cancel"
        },
        {
          text: "Sign Out",
          style: "destructive",
          onPress: async () => {
            try {
              console.log('🚪 Signing out...');

              // Clear signed-in email
              await storageService.clearSignedInEmail();

              // Check storage BEFORE clearing
              const storedStatus = await storageService.getStripeSubscriptionStatus();
              const wasStoredActive = storedStatus === 'active';

              // Clear Stripe subscription status
              await storageService.clearStripeSubscriptionStatus();

              // Clear state to hide Sign Out button immediately
              setSignedInEmail(null);

              // Clear billing center state to hide button immediately
              setStripeSubscriptionActive(false);
              setBillingPortalUrl(null);

              // Only deactivate Superwall if storage had active Stripe subscription
              if (wasStoredActive) {
                setSubscriptionStatus({ status: "INACTIVE" });
                console.log('🔄 Superwall manually set to INACTIVE after logout');
              }

              console.log('✅ User signed out successfully');

              // Show success confirmation
              Alert.alert(
                "Signed Out",
                "You have been successfully signed out.",
                [{ text: "OK" }]
              );
            } catch (error) {
              console.error('❌ Sign out failed:', error);
              Alert.alert(
                "Error",
                "Failed to sign out. Please try again.",
                [{ text: "OK" }]
              );
            }
          }
        }
      ]
    );
  };

  return (
    <View style={styles.container}>
      {/* Fixed Header */}
      <View style={styles.headerContainer}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.headerLeft} onPress={handleBack}>
            <Ionicons name="chevron-back" size={32} color="#E5E5E5" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Settings</Text>
          <View style={styles.headerRight} />
        </View>
        {/* Header Border */}
        <View style={styles.headerBorder} />
      </View>

      {/* Scrollable Content */}
      <ScrollView style={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Subscription Button */}
        <TouchableOpacity
          style={styles.subscriptionButton}
          onPress={handleSubscriptionPress}
          disabled={isSubscribed}
        >
          <Text style={styles.buttonTitle}>Subscription</Text>
          <Text style={[styles.premiumText, isSubscribed && { color: '#00D14B' }]}>
            {isSubscribed ? 'Full Access' : 'Get Full Access'}
          </Text>
          <Ionicons name={isSubscribed ? "checkmark-circle-outline" : "chevron-forward"} size={25} color={isSubscribed ? '#00D14B' : '#ED0000'} style={styles.buttonCheckmark} />
        </TouchableOpacity>

        {/* Billing Center Button - Only shows when Stripe subscription is active */}
        {stripeSubscriptionActive && (
          <TouchableOpacity style={styles.settingsButton} onPress={handleBillingCenter}>
            <Text style={styles.buttonTitle}>Billing Center</Text>
            <Ionicons name="chevron-forward" size={25} color="#E5E5E5" style={styles.buttonArrow} />
          </TouchableOpacity>
        )}

        {/* Restore Purchase Button */}
        {/*
        <TouchableOpacity style={styles.settingsButton}>
          <Text style={styles.buttonTitle}>Restore purchase</Text>
          <Ionicons name="chevron-forward" size={25} color="#E5E5E5" style={styles.buttonArrow} />
        </TouchableOpacity>
        */}
        
        {/* Vibrations Switch */}
        {/*
        <View style={styles.switchButton}>
          <Text style={styles.buttonTitle}>Vibrations</Text>
          <Switch
            value={vibrationsEnabled}
            onValueChange={setVibrationsEnabled}
            trackColor={{ false: '#282B32', true: '#ED0000' }}
            thumbColor="#E5E5E5"
            ios_backgroundColor="#282B32"
          />
        </View>
        */}

        {/* Billing Terms Button */}
        <TouchableOpacity style={styles.settingsButton} onPress={handleBillingTerms}>
          <Text style={styles.buttonTitle}>Billing Terms</Text>
          <Ionicons name="chevron-forward" size={25} color="#E5E5E5" style={styles.buttonArrow} />
        </TouchableOpacity>

        {/* Privacy Policy Button */}
        <TouchableOpacity style={styles.settingsButton} onPress={handlePrivacyPolicy}>
          <Text style={styles.buttonTitle}>Privacy Policy</Text>
          <Ionicons name="chevron-forward" size={25} color="#E5E5E5" style={styles.buttonArrow} />
        </TouchableOpacity>

        {/* Terms of Use Button */}
        <TouchableOpacity style={styles.settingsButton} onPress={handleTermsOfUse}>
          <Text style={styles.buttonTitle}>Terms of Use</Text>
          <Ionicons name="chevron-forward" size={25} color="#E5E5E5" style={styles.buttonArrow} />
        </TouchableOpacity>

        {/* Rate Us Button */}
        {/*
        <TouchableOpacity style={styles.settingsRateUsButton}>
          <Text style={styles.buttonTitle}>Rate us on the App Store</Text>
          <Ionicons name="chevron-forward" size={25} color="#E5E5E5" style={styles.buttonArrow} />
        </TouchableOpacity>
        */}
        
        {/* Contact Us Button */}
        <TouchableOpacity style={styles.settingsButton} onPress={handleContactUs}>
          <Text style={styles.buttonTitle}>Contact Us</Text>
          <Ionicons name="chevron-forward" size={25} color="#E5E5E5" style={styles.buttonArrow} />
        </TouchableOpacity>

        {/* Reset Progress Button */}
        <TouchableOpacity style={styles.settingsRedButton} onPress={handleResetProgress}>
          <Text style={styles.buttonRedTitle}>Reset progress</Text>
          <Ionicons name="chevron-forward" size={25} color="#840002" style={styles.buttonRedArrow} />
        </TouchableOpacity>

        {/* Sign Out Button - Only shows when signed in */}
        {signedInEmail && (
          <TouchableOpacity style={styles.settingsMinorRedButton} onPress={handleSignOut}>
            <Text style={styles.buttonRedTitle}>Sign out</Text>
            <Ionicons name="chevron-forward" size={25} color="#840002" style={styles.buttonRedArrow} />
          </TouchableOpacity>
        )}

        {/* Delete Account Button */}
        <TouchableOpacity style={styles.settingsMinorRedButton} onPress={handleDeleteAccount}>
          <Text style={styles.buttonRedTitle}>Delete account</Text>
          <Ionicons name="chevron-forward" size={25} color="#840002" style={styles.buttonRedArrow} />
        </TouchableOpacity>
      </ScrollView>

      {/* Fixed Footer */}
      <View style={styles.footerContainer}>
        <View style={styles.footerBorder} />
        <View style={styles.footerContent}>
          <Text style={styles.userIdLabel}>User ID</Text>
          <Text style={styles.userIdValue}>{userId}</Text>
          <Text style={styles.versionText}>version {appVersion}</Text>
        </View>
      </View>
    </View>
  );
}

const safeZonePaddingTop = isSmallScreen ? 40 : 79;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  headerContainer: {
    position: 'relative',
    backgroundColor: Colors.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: safeZonePaddingTop,
    paddingBottom: 30,
  },
  headerBorder: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: '#282B32',
    zIndex: 10,
  },
  scrollContent: {
    flex: 1,
  },
  headerLeft: {
    opacity: 0.8,
    width: 36,
    left: 20,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '600',
    color: Colors.textPrimary,
    top: -1,
  },
  headerRight: {
    width: 36,
    right: 35,
  },
  subscriptionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 35,
    marginBottom: 20,
    marginTop: 20,
  },
  settingsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 35,
    marginBottom: 20,
  },
  settingsRedButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 35,
    marginBottom: 20,
    marginTop: 20,
  },
  settingsMinorRedButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 35,
    marginBottom: 20,
  },
  settingsRateUsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 35,
    marginBottom: 20,
    marginTop: 12,
  },
  buttonTitle: {
    fontSize: 16,
    fontWeight: '500',
    color: Colors.textPrimary,
    flex: 1,
  },
  buttonRedTitle: {
    fontSize: 16,
    fontWeight: '500',
    color: '#840002',
    flex: 1,
  },
  premiumText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#ED0000',
    marginRight: 10,
  },
  buttonArrow: {
  opacity: 0.8,
    right: -6,
  },
  buttonCheckmark: {
    right: -6,
  },
  buttonRedArrow: {
    right: -6,
  },
  switchButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingRight: 36,
    paddingLeft: 35,
    marginBottom: 32,
    marginTop: 12,
  },
  footerContainer: {
    position: 'relative',
    backgroundColor: Colors.background,
    paddingTop: 20,
    paddingBottom: 0,
  },
  footerBorder: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: '#282B32',
    zIndex: 10,
  },
  footerContent: {
    alignItems: 'center',
  },
  userIdLabel: {
    fontSize: 14,
    color: Colors.textPrimary,
    textAlign: 'center',
    marginBottom: 6,
  },
  userIdValue: {
    fontSize: 10,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginBottom: 12,
  },
  versionText: {
    fontSize: 14,
    color: Colors.textPrimary,
    textAlign: 'center',
  },
});