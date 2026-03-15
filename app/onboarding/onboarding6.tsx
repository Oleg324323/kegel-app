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
import { Image } from 'expo-image';
import { Colors } from '../../styles/theme';
import { trackEvent } from '../../services/mixpanelService';

const { width, height } = Dimensions.get('window');
const isSmallScreen = height < 700; // iPhone SE is 667pt
const isMaxScreen = height > 900; // iPhone 15 Pro Max is 932pt

export default function Onboarding6Screen() {
  const router = useRouter();

  useEffect(() => {
    trackEvent('Onboarding 6');
  }, []);

  const handleBack = () => {
    router.back();
  };

  const handleNext = () => {
    router.push('/onboarding/onboarding7');
  };

  const handleClinicalStudies = () => {
    router.push('/onboarding/clinical_studies');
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
      {/* Image */}
      <Image
          source={require('../../assets/images/onboarding6.png')}
          style={styles.image}
          contentFit="contain"
        />

      <View style={styles.content}>
        {/* Title */}
        <Text style={styles.title}>
          Achieve Great Results{'\n'}
          Backed by Clinical Studies
        </Text>

        {/* Description */}
        <Text style={styles.description}>
          Most men see improvements{'\n'}
          within 1-3 months*
        </Text>
        <Text style={styles.description2}>
          *This is not medical advice.
        </Text>

        {/* Clinical Studies Link */}
        <TouchableOpacity onPress={handleClinicalStudies}>
          <Text style={styles.descriptionLink}>
            More info about clinical studies here.
          </Text>
        </TouchableOpacity>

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
const contentPaddingTop = isSmallScreen ? 150 : isMaxScreen ? 350 : 330;
const videoTop = isSmallScreen ? -70 : isMaxScreen ? -80 : -75;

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
    marginBottom: 20,
  },
  description2: {
    fontSize: 14,
    fontWeight: '400',
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  descriptionLink: {
    fontSize: 14,
    fontWeight: '400',
    color: Colors.textSecondary,
    textAlign: 'center',
    marginTop: 3,
    marginBottom: descriptionMarginBottom,
    textDecorationLine: 'underline',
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
  image: {
    justifyContent: 'center',
    width: width,
    top: videoTop,
    height: height,
    position: 'absolute',
  },
});