import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useSuperwall } from 'expo-superwall';
import { Colors } from '../../styles/theme';
import { Image } from 'expo-image';
import { trackEvent, identifyUser } from '../../services/mixpanelService';
import { storageService } from '../../services/storageService';

const { width, height } = Dimensions.get('window');

// Logo asset
const KegelPowerLogo = require('../../assets/icons/KegelPowerLogoWShadow.png');

export default function OnboardingScreen() {
  const router = useRouter();
  const { getUserAttributes, setSubscriptionStatus, subscriptionStatus } = useSuperwall();

  // Check if user is already signed in (hide sign-in button)
  const [isSignedIn, setIsSignedIn] = useState(false);

  // Re-check signed-in status every time screen gains focus
  useFocusEffect(
    React.useCallback(() => {
      const checkSignedIn = async () => {
        const email = await storageService.getSignedInEmail();
        setIsSignedIn(!!email);
      };
      checkSignedIn();
    }, [])
  );

  useEffect(() => {
    const identifyAndTrack = async () => {
      try {
        // 1. Get Superwall user ID
        const attributes = await getUserAttributes();
        const userId = attributes.appUserId || attributes.aliasId || 'Unknown';

        // 2. Identify user with Mixpanel
        identifyUser(userId);

        // 3. NOW track events (user is identified)
        trackEvent('Onboarding 1');
      } catch (error) {
        console.error('⚠️ Error identifying user, tracking anyway:', error);
        // Fallback: track without identifying (will use auto-generated ID)
        trackEvent('Onboarding 1');
      }
    };

    identifyAndTrack();
  }, [getUserAttributes]);

  const handleContinue = () => {
    router.push('/onboarding/onboarding2');
  };

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        {/* App Logo */}
        <Image 
          source={KegelPowerLogo}
          style={styles.logo}
          contentFit="contain"
        />
        
        {/* Welcome Title */}
        <Text style={styles.title}>
          Welcome to Kegel Power!
        </Text>
        
        {/* Description */}
        <Text style={styles.description}>
          The place where your men's{'\n'}
          sexual health starts improving
        </Text>
        
        {/* Button Container */}
        <View style={styles.buttonContainer}>
          {/* Start Transformation Button */}
          <TouchableOpacity 
            style={styles.continueButton} 
            onPress={handleContinue}
          >
            <LinearGradient
              colors={['#CC0000', '#840002']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.continueButtonGradient}
            >
              <Text style={styles.continueButtonText}>Start Transformation</Text>
            </LinearGradient>
          </TouchableOpacity>
          
          {/* Sign In Button - invisible for signed-in users (keeps layout stable) */}
          <TouchableOpacity
            style={[styles.signInButton, isSignedIn && { opacity: 0 }]}
            onPress={() => router.push('/onboarding/sign-in')}
            disabled={isSignedIn}
          >
            <Text style={styles.signInButtonText}>Sign in</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#030915', // Solid dark blue background
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 30,
    paddingTop: 59,
  },
  logo: {
    width: 300,
    height: 300,
    left: 17,
    marginBottom: 0,
  },
  title: {
    fontSize: 25,
    fontWeight: '600',
    color: Colors.textPrimary,
    textAlign: 'center',
    marginBottom: 30,
  },
  description: {
    fontSize: 19,
    fontWeight: '400',
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 25,
    marginBottom: 180,
  },
  buttonContainer: {
    position: 'absolute',
    bottom: 50,
    alignItems: 'center',
  },
  continueButton: {
    width: width - 110,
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
  signInButton: {
    marginTop: 30,
  },
  signInButtonText: {
    fontSize: 20,
    color: '#E5E5E5',
    fontWeight: '600',
  },
});