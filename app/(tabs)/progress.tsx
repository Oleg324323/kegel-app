import React from 'react';
import {
  View,
  Text,
  StyleSheet,
} from 'react-native';
import { Image } from 'expo-image';
import { Colors } from '../../styles/theme';
import { Dimensions } from 'react-native';

const { width, height } = Dimensions.get('window');
const isSmallScreen = height < 700; // iPhone SE is 667pt

// Progress coming soon image
const ProgressComingSoonImage = require('../../assets/icons/ProgressComingSoon.png');

export default function ProgressScreen() {
  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft} />
        <Text style={styles.headerTitle}>Progress</Text>
        <View style={styles.headerRight} />
      </View>
      
      {/* Progress Coming Soon Image */}
      <View style={styles.imageContainer}>
        <Image 
          source={ProgressComingSoonImage}
          style={styles.progressImage}
          contentFit="contain"
        />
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
  imageContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  progressImage: {
    width: '100%',
    height: '100%',
  },
});