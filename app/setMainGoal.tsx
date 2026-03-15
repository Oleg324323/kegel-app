import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors } from '../styles/theme';
import { storageService, MainGoalType } from '../services/storageService';

const { width, height } = Dimensions.get('window');
const isSmallScreen = height < 700; // iPhone SE is 667pt

export default function SetMainGoalScreen() {
  const [selectedGoal, setSelectedGoal] = useState<MainGoalType>('sexLife');
  
  // Load current main goal from storage when screen gains focus
  useFocusEffect(
    React.useCallback(() => {
      const loadMainGoal = async () => {
        try {
          const goal = await storageService.getMainGoal();
          setSelectedGoal(goal);
        } catch (error) {
          console.error('Error loading main goal:', error);
        }
      };
      loadMainGoal();
    }, [])
  );

  const handleBack = () => {
    router.back();
  };

  const handleGoalSelect = async (goal: MainGoalType) => {
    try {
      setSelectedGoal(goal);
      await storageService.setMainGoal(goal);
    } catch (error) {
      console.error('Error setting main goal:', error);
    }
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.headerLeft} onPress={handleBack}>
          <Ionicons name="chevron-back" size={32} color="#E5E5E5" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Set the Main Goal</Text>
        <View style={styles.headerRight} />
      </View>

      {/* Improve Sex Life Card */}
      <TouchableOpacity 
        style={selectedGoal === 'sexLife' ? styles.goalCardRed : styles.goalCardGray} 
        onPress={() => handleGoalSelect('sexLife')}
        activeOpacity={1}
      >
        <LinearGradient
          colors={selectedGoal === 'sexLife' ? ['#CC0000', '#840002'] : ['#101625', '#0F1826', '#040509']}
          start={selectedGoal === 'sexLife' ? { x: 0, y: 0 } : { x: 0.3, y: 0 }}
          end={selectedGoal === 'sexLife' ? { x: 1, y: 0 } : { x: 0.7, y: 1 }}
          style={[styles.goalCardGradient, selectedGoal === 'sexLife' ? {} : { opacity: 0.8 }]}
        />
        <View style={styles.goalCardContent}>
          <Text style={styles.goalCardEmoji}>❤️‍🔥</Text>
          <View style={styles.goalCardTextContainer}>
            <Text style={styles.goalCardTitle}>Improve Sex Life</Text>
            <Text style={styles.goalCardDescription}>Increase sexual stamina, potency and orgasm sensation</Text>
          </View>
        </View>
      </TouchableOpacity>

      {/* Improve Health Card */}
      <TouchableOpacity 
        style={selectedGoal === 'health' ? styles.goalCardRed : styles.goalCardGray} 
        onPress={() => handleGoalSelect('health')}
        activeOpacity={1}
      >
        <LinearGradient
          colors={selectedGoal === 'health' ? ['#CC0000', '#840002'] : ['#101625', '#0F1826', '#040509']}
          start={selectedGoal === 'health' ? { x: 0, y: 0 } : { x: 0.3, y: 0 }}
          end={selectedGoal === 'health' ? { x: 1, y: 0 } : { x: 0.7, y: 1 }}
          style={[styles.goalCardGradient, selectedGoal === 'health' ? {} : { opacity: 0.8 }]}
        />
        <View style={styles.goalCardContent}>
          <Text style={styles.goalCardEmoji}>❤️‍🩹</Text>
          <View style={styles.goalCardTextContainer}>
            <Text style={styles.goalCardTitle}>Improve Health</Text>
            <Text style={styles.goalCardDescription}>Prevent prostatitis, hemorrhoids, bladder and bowel incontinence</Text>
          </View>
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
  headerLeft: {
    opacity: 0.8,
    width: 36,
    left: 20,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '600',
    color: Colors.textPrimary,
    top: -1,
    left: 1,
  },
  headerRight: {
    width: 36,
    right: 35,
  },
  goalCardGray: {
    marginHorizontal: 20,
    marginBottom: 22,
    borderRadius: 16,
    height: 115,
    position: 'relative',
    overflow: 'hidden',
  },
  goalCardRed: {
    marginHorizontal: 20,
    marginBottom: 22,
    borderRadius: 16,
    height: 115,
    position: 'relative',
    overflow: 'hidden',
  },
  goalCardGradient: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    height: 190,
    borderRadius: 16,
  },
  goalCardContent: {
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
  goalCardEmoji: {
    fontSize: 40,
    textAlign: 'center',
  },
  goalCardTextContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  goalCardTitle: {
    fontSize: 19,
    fontWeight: '600',
    color: '#E5E5E5',
    marginBottom: 10,
  },
  goalCardDescription: {
    fontSize: 15,
    fontWeight: '400',
    color: '#E5E5E5',
  },
});