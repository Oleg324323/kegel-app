import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  Animated,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors } from '../../styles/theme';
import { Image } from 'expo-image';
import { trackEvent } from '../../services/mixpanelService';

const { width, height } = Dimensions.get('window');
const isSmallScreen = height < 700; // iPhone SE is 667pt

// Logo assets
const KegelPowerLogo = require('../../assets/icons/KegelPowerLogoWShadow.png');
const ClinicalStampLogo = require('../../assets/icons/ClinicalStampLogo.png');

export default function Onboarding2Screen() {
  const router = useRouter();
  
  // Animation values for stamp effect
  const stampScale = useRef(new Animated.Value(2.5)).current;
  const stampOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    trackEvent('Onboarding 2');
  }, []);

  // Trigger animation when screen is focused
  useFocusEffect(
    React.useCallback(() => {
      // Reset animation values
      stampScale.setValue(2.5);
      stampOpacity.setValue(0);
      
      // Start stamp animation
      Animated.parallel([
        Animated.spring(stampScale, {
          toValue: 1,
          tension: 20,
          friction: 7,
          useNativeDriver: true,
        }),
        Animated.timing(stampOpacity, {
          toValue: 1,
          duration: 400,
          useNativeDriver: true,
        }),
      ]).start();
    }, [])
  );

  const handleBack = () => {
    router.back();
  };

  const handleNext = () => {
    router.push('/onboarding/onboarding3');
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
        {/* Logos Container */}
        <View style={styles.logosContainer}>
          {/* Clinical Stamp with Animation */}
          <Animated.Image 
            source={ClinicalStampLogo}
            style={[
              styles.clinicalStamp,
              {
                opacity: stampOpacity,
                transform: [{ scale: stampScale }],
              },
            ]}
            resizeMode="contain"
          />
          
          {/* App Logo */}
          <Image 
            source={KegelPowerLogo}
            style={styles.logo}
            contentFit="contain"
          />
        </View>
        
        {/* Title */}
        <Text style={styles.title}>
          Brand new app with{'\n'}
          time-tested methods
        </Text>

        {/* Benefit Points */}
        <View style={styles.benefitsContainer}>
          <View style={styles.benefitItem}>
            <View style={styles.benefitCircle} />
            <Text style={styles.benefitText}>Strengthen erection</Text>
          </View>
          
          <View style={styles.benefitItem}>
            <View style={styles.benefitCircle} />
            <Text style={styles.benefitText}>Increase sex stamina</Text>
          </View>
          
          <View style={styles.benefitItem}>
            <View style={styles.benefitCircle} />
            <Text style={styles.benefitText}>Enhance orgasms</Text>
          </View>
        </View>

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
const clinicalStampBottom = isSmallScreen ? 62 : 102;
const logoMarginBottom = isSmallScreen ? -40 : -1;
const benefitsMarginBottom = isSmallScreen ? 200 : 160;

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
    paddingTop: 59,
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
  },
  logosContainer: {
    alignItems: 'center',
    position: 'relative',
  },
  clinicalStamp: {
    width: 300,
    height: 300,
    position: 'absolute',
    bottom: clinicalStampBottom,
    left: 50,
    zIndex: 1,
  },
  logo: {
    width: 300,
    height: 300,
    left: 17,
    marginBottom: logoMarginBottom,
  },
  title: {
    fontSize: 25,
    fontWeight: '600',
    color: Colors.textPrimary,
    textAlign: 'center',
    lineHeight: 32,
    marginBottom: 27,
  },
  benefitsContainer: {
    alignSelf: 'center',
    marginBottom: benefitsMarginBottom,
    gap: 25,
  },
  benefitItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  benefitCircle: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#00D14B',
    marginRight: 12,
  },
  benefitText: {
    fontSize: 20,
    fontWeight: '400',
    color: '#E5E5E5',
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
});