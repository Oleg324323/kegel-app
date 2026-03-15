import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors } from '../styles/theme';
import { storageService, ReminderFrequency } from '../services/storageService';
import { notificationService } from '../services/notificationService';
import { Dimensions } from 'react-native';
const { width, height } = Dimensions.get('window');
const isSmallScreen = height < 700; // iPhone SE is 667pt

export default function RemindersScreen() {
  const [selectedFrequency, setSelectedFrequency] = useState<ReminderFrequency>(0);
  
  // Load current reminder frequency from storage when screen gains focus
  useFocusEffect(
    React.useCallback(() => {
      const loadReminderFrequency = async () => {
        try {
          const frequency = await storageService.getReminderFrequency();
          setSelectedFrequency(frequency);
        } catch (error) {
          console.error('Error loading reminder frequency:', error);
        }
      };
      loadReminderFrequency();
    }, [])
  );

  const handleClose = () => {
    router.back();
  };

  const handleFrequencySelect = async (frequency: ReminderFrequency) => {
    try {
      // Update local state immediately
      setSelectedFrequency(frequency);
      
      // Save to storage
      await storageService.setReminderFrequency(frequency);
      
      // Schedule notifications based on the selected frequency
      await notificationService.scheduleReminders(frequency);
      
      console.log(`✅ Reminder frequency updated to: ${frequency}`);
    } catch (error) {
      console.error('Error setting reminder frequency:', error);
    }
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft} />
        <Text style={styles.headerTitle}>Reminders</Text>
        <TouchableOpacity style={styles.headerRight} onPress={handleClose}>
          <Ionicons name="close" size={32} color="#E5E5E5" />
        </TouchableOpacity>
      </View>

      {/* Top Description */}
      <Text style={styles.topDescription}>
        At this time, only reminder{'\n'}frequency can be modified
      </Text>

      {/* 0 Reminders per day */}
      <TouchableOpacity 
        style={selectedFrequency === 0 ? styles.reminderCardRed : styles.reminderCardGray} 
        onPress={() => handleFrequencySelect(0)}
        activeOpacity={1}
      >
        <LinearGradient
          colors={selectedFrequency === 0 ? ['#CC0000', '#840002'] : ['#101625', '#0F1826', '#040509']}
          start={selectedFrequency === 0 ? { x: 0, y: 0 } : { x: 0.3, y: 0 }}
          end={selectedFrequency === 0 ? { x: 1, y: 0 } : { x: 0.7, y: 1 }}
          style={[styles.reminderCardGradient, selectedFrequency === 0 ? {} : { opacity: 0.8 }]}
        />
        <View style={styles.reminderCardContent}>
          <Text style={styles.reminderCardNumber}>0</Text>
          <Text style={styles.reminderCardTitle}>Reminders per day</Text>
        </View>
      </TouchableOpacity>

      {/* 1 Reminder per day */}
      <TouchableOpacity 
        style={selectedFrequency === 1 ? styles.reminderCardRed : styles.reminderCardGray} 
        onPress={() => handleFrequencySelect(1)}
        activeOpacity={1}
      >
        <LinearGradient
          colors={selectedFrequency === 1 ? ['#CC0000', '#840002'] : ['#101625', '#0F1826', '#040509']}
          start={selectedFrequency === 1 ? { x: 0, y: 0 } : { x: 0.3, y: 0 }}
          end={selectedFrequency === 1 ? { x: 1, y: 0 } : { x: 0.7, y: 1 }}
          style={[styles.reminderCardGradient, selectedFrequency === 1 ? {} : { opacity: 0.8 }]}
        />
        <View style={styles.reminderCardContent}>
          <Text style={styles.reminderCardNumber}>1</Text>
          <Text style={styles.reminderCardTitle}>Reminder per day</Text>
        </View>
      </TouchableOpacity>

      {/* 2 Reminders per day */}
      <TouchableOpacity 
        style={selectedFrequency === 2 ? styles.reminderCardRed : styles.reminderCardGray} 
        onPress={() => handleFrequencySelect(2)}
        activeOpacity={1}
      >
        <LinearGradient
          colors={selectedFrequency === 2 ? ['#CC0000', '#840002'] : ['#101625', '#0F1826', '#040509']}
          start={selectedFrequency === 2 ? { x: 0, y: 0 } : { x: 0.3, y: 0 }}
          end={selectedFrequency === 2 ? { x: 1, y: 0 } : { x: 0.7, y: 1 }}
          style={[styles.reminderCardGradient, selectedFrequency === 2 ? {} : { opacity: 0.8 }]}
        />
        <View style={styles.reminderCardContent}>
          <Text style={styles.reminderCardNumber}>2</Text>
          <Text style={styles.reminderCardTitle}>Reminders per day</Text>
        </View>
      </TouchableOpacity>

      {/* 3 Reminders per day */}
      <TouchableOpacity 
        style={selectedFrequency === 3 ? styles.reminderCardRed : styles.reminderCardGray} 
        onPress={() => handleFrequencySelect(3)}
        activeOpacity={1}
      >
        <LinearGradient
          colors={selectedFrequency === 3 ? ['#CC0000', '#840002'] : ['#101625', '#0F1826', '#040509']}
          start={selectedFrequency === 3 ? { x: 0, y: 0 } : { x: 0.3, y: 0 }}
          end={selectedFrequency === 3 ? { x: 1, y: 0 } : { x: 0.7, y: 1 }}
          style={[styles.reminderCardGradient, selectedFrequency === 3 ? {} : { opacity: 0.8 }]}
        />
        <View style={styles.reminderCardContent}>
          <Text style={styles.reminderCardNumber}>3</Text>
          <Text style={styles.reminderCardTitle}>Reminders per day</Text>
        </View>
      </TouchableOpacity>


      {/* Bottom Description */}
      <Text style={styles.bottomDescription}>
        Additional settings will be{'\n'}available in our next update
      </Text>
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
  },
  headerRight: {
    width: 36,
    right: 35,
    top: -1,
  },
  topDescription: {
    fontSize: 16,
    fontWeight: '400',
    color: '#9CA3AF',
    textAlign: 'center',
    marginBottom: 30,
    lineHeight: 22,
  },
  bottomDescription: {
    fontSize: 16,
    fontWeight: '400',
    color: '#9CA3AF',
    textAlign: 'center',
    marginTop: 5,
    lineHeight: 22,
  },
  reminderCardGray: {
    marginHorizontal: 20,
    marginBottom: 22,
    borderRadius: 16,
    height: 80,
    position: 'relative',
    overflow: 'hidden',
  },
  reminderCardRed: {
    marginHorizontal: 20,
    marginBottom: 22,
    borderRadius: 16,
    height: 80,
    position: 'relative',
    overflow: 'hidden',
  },
  reminderCardGradient: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 16,
    height: 190,
  },
  reminderCardContent: {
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
  reminderCardNumber: {
    fontSize: 40,
    fontWeight: '700',
    color: '#E5E5E5',
    minWidth: 40,
    textAlign: 'center',
  },
  reminderCardTitle: {
    fontSize: 22.5,
    fontWeight: '600',
    color: '#E5E5E5',
  },
});