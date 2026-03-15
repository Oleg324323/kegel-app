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
import { Colors } from '../../styles/theme';
import { trackEvent } from '../../services/mixpanelService';

const { width, height } = Dimensions.get('window');
const isSmallScreen = height < 700; // iPhone SE is 667pt
const isMediumScreen = height < 830; // iPhone 13 mini is 812pt
const isMaxScreen = height > 900; // iPhone 15 Pro Max is 932pt

export default function Onboarding7Screen() {
  const router = useRouter();

  useEffect(() => {
    trackEvent('Onboarding 7');
  }, []);

  const handleBack = () => {
    router.back();
  };

  const handleNext = () => {
    router.push('/onboarding/onboarding8');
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
      <Video
          source={require('../../assets/videos/onboarding7.mp4')}
          style={styles.video}
          muted={true}
          repeat={true}
          resizeMode="contain"
          controls={false}
        />

      <View style={styles.content}>
        {/* Title */}
        <Text style={styles.title}>
          Experience an Amazing Love Life
        </Text>

        {/* Description */}
        <Text style={styles.description}>
          Build confidence, feel great, and make{'\n'}
          both you and your partner happy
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
const desctiptionFontSize = isSmallScreen ? 18 : isMediumScreen ? 18 : 19;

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
    fontSize: desctiptionFontSize,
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
    top: -156,
    height: height,
    position: 'absolute',
  },
});