import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors } from '../styles/theme';
import { storageService, DifficultyType } from '../services/storageService';
import { emitDifficultyChanged } from '../utils/workoutEvents';
import { Dimensions } from 'react-native';

const { width, height } = Dimensions.get('window');
const isSmallScreen = height < 700; // iPhone SE is 667pt

export default function SetDifficultyScreen() {
  const [selectedDifficulty, setSelectedDifficulty] = useState<DifficultyType>('easy');
  
  // Load current difficulty from storage when screen gains focus
  useFocusEffect(
    React.useCallback(() => {
      const loadDifficulty = async () => {
        try {
          const difficulty = await storageService.getDifficulty();
          setSelectedDifficulty(difficulty);
        } catch (error) {
          console.error('Error loading difficulty:', error);
        }
      };
      loadDifficulty();
    }, [])
  );

  const handleBack = () => {
    router.back();
  };

  const handleDifficultySelect = async (difficulty: DifficultyType) => {
    try {
      // Update local state immediately
      setSelectedDifficulty(difficulty);
      
      // Emit difficulty change event immediately for instant updates across screens
      emitDifficultyChanged(difficulty);
      
      // Save to storage (this happens in background)
      await storageService.setDifficulty(difficulty);
    } catch (error) {
      console.error('Error setting difficulty:', error);
    }
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.headerLeft} onPress={handleBack}>
          <Ionicons name="chevron-back" size={32} color="#E5E5E5" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Set the Difficulty</Text>
        <View style={styles.headerRight} />
      </View>
      {/* Scrollable Content */}
      <ScrollView 
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >

        {/* Easy Card */}
        <TouchableOpacity 
          style={selectedDifficulty === 'easy' ? styles.difficultyCardRed : styles.difficultyCardGray} 
          onPress={() => handleDifficultySelect('easy')}
          activeOpacity={1}
        >
          <LinearGradient
            colors={selectedDifficulty === 'easy' ? ['#CC0000', '#840002'] : ['#101625', '#0F1826', '#040509']}
            start={selectedDifficulty === 'easy' ? { x: 0, y: 0 } : { x: 0.3, y: 0 }}
            end={selectedDifficulty === 'easy' ? { x: 1, y: 0 } : { x: 0.7, y: 1 }}
            style={[styles.difficultyCardGradient, selectedDifficulty === 'easy' ? {} : { opacity: 0.8 }]}
          />
          <View style={styles.difficultyCardContent}>
            <Text style={styles.difficultyCardEmoji}>🟢</Text>
            <Text style={styles.difficultyCardTitle}>Easy</Text>
          </View>
        </TouchableOpacity>

        {/* Medium Card */}
        <TouchableOpacity 
          style={selectedDifficulty === 'medium' ? styles.difficultyCardRed : styles.difficultyCardGray} 
          onPress={() => handleDifficultySelect('medium')}
          activeOpacity={1}
        >
          <LinearGradient
            colors={selectedDifficulty === 'medium' ? ['#CC0000', '#840002'] : ['#101625', '#0F1826', '#040509']}
            start={selectedDifficulty === 'medium' ? { x: 0, y: 0 } : { x: 0.3, y: 0 }}
            end={selectedDifficulty === 'medium' ? { x: 1, y: 0 } : { x: 0.7, y: 1 }}
            style={[styles.difficultyCardGradient, selectedDifficulty === 'medium' ? {} : { opacity: 0.8 }]}
          />
          <View style={styles.difficultyCardContent}>
            <Text style={styles.difficultyCardEmoji}>🟡</Text>
            <Text style={styles.difficultyCardTitle}>Medium</Text>
          </View>
        </TouchableOpacity>

        {/* Medium + Card */}
        <TouchableOpacity 
          style={selectedDifficulty === 'mediumPlus' ? styles.difficultyCardRed : styles.difficultyCardGray} 
          onPress={() => handleDifficultySelect('mediumPlus')}
          activeOpacity={1}
        >
          <LinearGradient
            colors={selectedDifficulty === 'mediumPlus' ? ['#CC0000', '#840002'] : ['#101625', '#0F1826', '#040509']}
            start={selectedDifficulty === 'mediumPlus' ? { x: 0, y: 0 } : { x: 0.3, y: 0 }}
            end={selectedDifficulty === 'mediumPlus' ? { x: 1, y: 0 } : { x: 0.7, y: 1 }}
            style={[styles.difficultyCardGradient, selectedDifficulty === 'mediumPlus' ? {} : { opacity: 0.8 }]}
          />
          <View style={styles.difficultyCardContent}>
            <Text style={styles.difficultyCardEmoji}>🟡</Text>
            <Text style={styles.difficultyCardTitle}>Medium +</Text>
          </View>
        </TouchableOpacity>

        {/* Hard Card */}
        <TouchableOpacity 
          style={selectedDifficulty === 'hard' ? styles.difficultyCardRed : styles.difficultyCardGray} 
          onPress={() => handleDifficultySelect('hard')}
          activeOpacity={1}
        >
          <LinearGradient
            colors={selectedDifficulty === 'hard' ? ['#CC0000', '#840002'] : ['#101625', '#0F1826', '#040509']}
            start={selectedDifficulty === 'hard' ? { x: 0, y: 0 } : { x: 0.3, y: 0 }}
            end={selectedDifficulty === 'hard' ? { x: 1, y: 0 } : { x: 0.7, y: 1 }}
            style={[styles.difficultyCardGradient, selectedDifficulty === 'hard' ? {} : { opacity: 0.8 }]}
          />
          <View style={styles.difficultyCardContent}>
            <Text style={styles.difficultyCardEmoji}>🟠</Text>
            <Text style={styles.difficultyCardTitle}>Hard</Text>
          </View>
        </TouchableOpacity>

        {/* Hard + Card */}
        <TouchableOpacity 
          style={selectedDifficulty === 'hardPlus' ? styles.difficultyCardRed : styles.difficultyCardGray} 
          onPress={() => handleDifficultySelect('hardPlus')}
          activeOpacity={1}
        >
          <LinearGradient
            colors={selectedDifficulty === 'hardPlus' ? ['#CC0000', '#840002'] : ['#101625', '#0F1826', '#040509']}
            start={selectedDifficulty === 'hardPlus' ? { x: 0, y: 0 } : { x: 0.3, y: 0 }}
            end={selectedDifficulty === 'hardPlus' ? { x: 1, y: 0 } : { x: 0.7, y: 1 }}
            style={[styles.difficultyCardGradient, selectedDifficulty === 'hardPlus' ? {} : { opacity: 0.8 }]}
          />
          <View style={styles.difficultyCardContent}>
            <Text style={styles.difficultyCardEmoji}>🟠</Text>
            <Text style={styles.difficultyCardTitle}>Hard +</Text>
          </View>
        </TouchableOpacity>

        {/* Extreme Card */}
        <TouchableOpacity 
          style={selectedDifficulty === 'extreme' ? styles.difficultyCardRed : styles.difficultyCardGray} 
          onPress={() => handleDifficultySelect('extreme')}
          activeOpacity={1}
        >
          <LinearGradient
            colors={selectedDifficulty === 'extreme' ? ['#CC0000', '#840002'] : ['#101625', '#0F1826', '#040509']}
            start={selectedDifficulty === 'extreme' ? { x: 0, y: 0 } : { x: 0.3, y: 0 }}
            end={selectedDifficulty === 'extreme' ? { x: 1, y: 0 } : { x: 0.7, y: 1 }}
            style={[styles.difficultyCardGradient, selectedDifficulty === 'extreme' ? {} : { opacity: 0.8 }]}
          />
          <View style={styles.difficultyCardContent}>
            <Text style={styles.difficultyCardEmoji}>🔴</Text>
            <Text style={styles.difficultyCardTitle}>Extreme</Text>
          </View>
        </TouchableOpacity>
      </ScrollView>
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
  difficultyCardGray: {
    marginHorizontal: 20,
    marginBottom: 22,
    borderRadius: 16,
    height: 80,
    position: 'relative',
    overflow: 'hidden',
  },
  difficultyCardRed: {
    marginHorizontal: 20,
    marginBottom: 22,
    borderRadius: 16,
    height: 80,
    position: 'relative',
    overflow: 'hidden',
  },
  difficultyCardGradient: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 16,
    height: 190,
  },
  difficultyCardContent: {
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
  difficultyCardEmoji: {
    fontSize: 40,
    textAlign: 'center',
  },
  difficultyCardTitle: {
    fontSize: 22.5,
    fontWeight: '600',
    color: '#E5E5E5',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 20,
  },
});