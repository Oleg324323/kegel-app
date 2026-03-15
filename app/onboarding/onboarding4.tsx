import React, { useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Video from 'react-native-video';
import { requestTrackingPermissionsAsync } from 'expo-tracking-transparency';
import { Colors } from '../../styles/theme';
import { trackEvent } from '../../services/mixpanelService';

const { width, height } = Dimensions.get('window');
const isSmallScreen = height < 700; // iPhone SE is 667pt
const isMediumScreen = height < 830; // iPhone 13 mini is 812pt
const isMaxScreen = height > 900; // iPhone 15 Pro Max is 932pt

export default function Onboarding4Screen() {
  const router = useRouter();

  useEffect(() => {
    (async () => {
      const { status } = await requestTrackingPermissionsAsync();
      if (status === 'granted') {
        console.log('✅ Tracking permission granted');
      } else {
        console.log('❌ Tracking permission denied');
      }
    })();
  }, []);

  useEffect(() => {
    trackEvent('Onboarding 4');
  }, []);

  const handleBack = () => {
    router.back();
  };

  const handleNext = () => {
    router.push('/onboarding/onboarding5');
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
      {/* Video */}
      <Video
          source={require('../../assets/videos/onboarding4.mov')}
          style={styles.video}
          muted={true}
          repeat={true}
          resizeMode="contain"
          controls={false}
        />

      <View style={styles.content}>
        {/* Title */}
        
        <Text style={styles.title}>
          Work Out in Any{'\n'}
          Place and Situation
        </Text>

        {/* Description */}
        <Text style={styles.description}>
          No one around will ever notice
        </Text>

      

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

const descriptionMarginBottom = isSmallScreen ? 100 : 180;
const contentPaddingTop = isSmallScreen ? 220 : isMaxScreen ? 450 : 380;
const videoTop = isSmallScreen ? -140 : isMaxScreen ? -170 : -157;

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
    zIndex: 10,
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
  video: {
    justifyContent: 'center',
    width: width,
    top: videoTop,
    height: height,
    position: 'absolute',
  },
});