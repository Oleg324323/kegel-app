import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import LottieView from 'lottie-react-native';
import { Colors } from '../../styles/theme';
import { notificationService } from '../../services/notificationService';
import { trackEvent } from '../../services/mixpanelService';

const { width, height } = Dimensions.get('window');
const isSmallScreen = height < 700; // iPhone SE is 667pt
const isMediumScreen = height < 830; // iPhone 13 mini is 812pt
const isMaxScreen = height > 900; // iPhone 15 Pro Max is 932pt

export default function Onboarding3Screen() {
  const router = useRouter();
  const animationRef = useRef<LottieView>(null);

  useEffect(() => {
    trackEvent('Onboarding 3');
  }, []);

  // Request notification permissions when screen comes into focus
  useFocusEffect(
    React.useCallback(() => {
      const requestNotificationPermissions = async () => {
        try {
          await notificationService.requestPermissions();
        } catch (error) {
          console.error('Error requesting notification permissions on onboarding 3:', error);
        }
      };
      
      requestNotificationPermissions();
    }, [])
  );

  const handleBack = () => {
    router.back();
  };

  const handleNext = () => {
    router.push('/onboarding/onboarding4');
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.headerLeft} onPress={handleBack}>
          <Ionicons name="chevron-back" size={32} color="#E5E5E5" />
        </TouchableOpacity>
        <View style={styles.headerCenter} />
        <View style={styles.headerRight} />
      </View>

      <View style={styles.content}>
        {/* Title */}
        <Text style={styles.title}>
          Simply Follow Your Personalized{'\n'}
          Kegel Workout Plan Step-by-Step
        </Text>

        {/* Description */}
        <Text style={styles.description}>
          Just 5 minutes a day to see results
        </Text>

        {/* Lottie Animation */}
        <LottieView
          autoPlay
          ref={animationRef}
          style={styles.lottieAnimation}
          source={require('../../assets/animations/Onboarding3.json')}
        />

        {/* Next Button */}
        <TouchableOpacity style={styles.nextButton} onPress={handleNext}>
          <LinearGradient
            colors={['#CC0000', '#840002']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.nextButtonGradient}
          >
            <Ionicons name="chevron-forward" left={1} size={32} color="#E5E5E5" />
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </View>
  );
}

// Conditional style values based on screen size
const descriptionMarginBottom = isSmallScreen ? 100 : 180;
const contentPaddingTop = isSmallScreen ? 220 : isMaxScreen ? 450 : 380;
const titleFontSize = isSmallScreen ? 20 : isMediumScreen ? 20 : 21;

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
    paddingTop: 59,
    zIndex: 10,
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
    fontSize: titleFontSize,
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
  },
  nextButton: {
    position: 'absolute',
    bottom: 40,
    width: 60,
    height: 60,
    borderRadius: 30,
    overflow: 'hidden',
  },
  nextButtonGradient: {
    width: 60,
    height: 60,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lottieAnimation: {
    width: width,
    height: height,
    alignSelf: 'center',
    position: 'absolute',
    top: -295,
  },
});