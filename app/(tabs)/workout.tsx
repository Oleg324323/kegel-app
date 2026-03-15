import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Dimensions,
  FlatList,
  Animated,
  Easing,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { usePlacement, useSuperwall, useUser } from 'expo-superwall';
import { Colors } from '../../styles/theme';
import StartFlag from '../../assets/icons/StartFlag';
import EndTarget from '../../assets/icons/EndTarget';
import DurationClock from '../../assets/icons/DurationClock';
import SessionEllipse from '../../assets/icons/SessionEllipse';
import BackToCurrentDay from '../../assets/icons/BackToCurrentDay';
import NotificationIcon from '../../assets/icons/NotificationIcon';
import { Image } from 'expo-image';
import { storageService, PhaseProgress, DifficultyType } from '../../services/storageService';
import { useWorkoutData } from '../../hooks/useWorkoutData';
import { useStripeSubscriptionRestore } from '../../hooks/useStripeSubscriptionRestore';
import { subscribeToDataRefreshEvents, subscribeToDifficultyChanges } from '../../utils/workoutEvents';
import { trackEvent } from '../../services/mixpanelService';
import { stripeSubscriptionService } from '../../services/stripeSubscriptionService';

const { width, height } = Dimensions.get('window');
const isSmallScreen = height < 700; // iPhone SE is 667pt

// Difficulty-based workout duration mapping
const DIFFICULTY_DURATION_MINUTES = {
  easy: 2,
  medium: 3,
  mediumPlus: 4,
  hard: 5,
  hardPlus: 6,
  extreme: 7,
};

// Preload session status images for better performance
const sessionStatusImages = {
  '1': require('../../assets/icons/SessionStatus(1:2).png'),
  '2': require('../../assets/icons/SessionStatus(2:2).png'),
  '3': require('../../assets/icons/SessionStatus(3:2).png'),
};

// Preload equipment icons for better performance
const equipmentIcons = {
  barbell: require('../../assets/icons/Barbell.png'),
  handGripper: require('../../assets/icons/HandGripper.png'),
  kettlebell: require('../../assets/icons/Kettlebell.png'),
};

interface WeekData {
  week: number;
  title: string;
  isUnlocked: boolean;
  days: DayData[];
}

interface DayData {
  dayOfWeek: number;
  dayNumber: number;
  dayName: string;
  sessionsCompleted: number;
  isToday: boolean;
}

interface ProTip {
  id: number;
  title: string;
  content: string;
}

export default function WorkoutScreen() {
  const router = useRouter();
  const [currentProTipIndex, setCurrentProTipIndex] = useState(0);

  // Use custom hook for workout data management
  const {
    weeksData,
    isLoadingWeeks,
    chosenWeekIndex,
    chosenDayIndex,
    setChosenWeekIndex,
    setChosenDayIndex,
    chosenDayTrainingDay,
    currentPhase,
    isLoadingPhase,
    phaseResetTrigger,
    currentWeekIndex,
    currentDayIndex,
    currentWeekData,
    chosenDay,
    isCurrentDay,
  } = useWorkoutData();
  
  // Superwall placement hook for feature gating
  const { registerPlacement } = usePlacement({
    onError: (err) => console.error("Start Workout Placement Error:", err),
    onPresent: (info) => console.log("Start Workout Paywall Presented:", info),
    onDismiss: (info, result) => {
      console.log("Start Workout Paywall Dismissed:", info, "Result:", result);
      if (result.type === 'purchased') {
        trackEvent('Purchase', { placement: 'start_workout' });
      }
    },
  });

  // Stripe subscription restore hook
  const { restoreStripeSubscription, deactivateIfNoSubscription } = useStripeSubscriptionRestore();

  // Get setSubscriptionStatus for manual deactivation
  const { setSubscriptionStatus, subscriptionStatus, refresh } = useUser();

  // Handle start workout with feature gating
  const handleStartWorkout = async () => {
    // Non-blocking Stripe subscription check (fire and forget)
    const checkStripeSubscription = async () => {
      try {
        const signedInEmail = await storageService.getSignedInEmail();
        if (signedInEmail) {
          console.log('🔍 Checking Stripe subscription on workout start:', signedInEmail);

          // Check storage BEFORE API call
          const storedStatus = await storageService.getStripeSubscriptionStatus();
          const wasStoredActive = storedStatus === 'active';

          const result = await stripeSubscriptionService.checkSubscription(signedInEmail);
          if (result.success && result.data) {
            if (result.data.hasActiveSubscription) {
              await storageService.setStripeSubscriptionActive();
              console.log('✅ Stripe subscription confirmed active with API');
            } else {
              await storageService.clearStripeSubscriptionStatus();
              console.log('⚠️ Stripe subscription is no longer active with API');

              // If storage had active but API says inactive, deactivate Superwall
              if (wasStoredActive) {
                setSubscriptionStatus({ status: "INACTIVE" });
                console.log('🔄 Superwall deactivated - Stripe subscription expired');
              }
            }
          }
        }
      } catch (error) {
        console.error('⚠️ Stripe subscription check failed with API:', error);
      }
    };
    checkStripeSubscription(); // Don't await - runs in background

    try {
      deactivateIfNoSubscription(); // Non-blocking (fire and forget)
      await restoreStripeSubscription();
      await registerPlacement({
        placement: "start workout",
        feature() {
          // This function is called if the user has access (subscribed or successfully purchased)
          console.log("Start workout feature unlocked - navigating to exercise");
          router.push('/exercise');
        },
      });
    } catch (error) {
      console.error("Failed to register start workout placement:", error);
    }
  };
  
  // Phase data from StorageService
  const [phaseProgress, setPhaseProgress] = useState<PhaseProgress>({
    1: 0, 2: 0, 3: 0, 4: 0, 5: 0
  });
  const [isLoaded, setIsLoaded] = useState(false);
  const phaseConfig = storageService.getPhaseConfig();
  const [progressTrackWidth, setProgressTrackWidth] = useState<number>(0);
  const [userDifficulty, setUserDifficulty] = useState<DifficultyType>('easy');
  const [workoutDuration, setWorkoutDuration] = useState<number>(2);
  const flatListRef = useRef<FlatList>(null);
  const phaseFlatListRef = useRef<FlatList>(null);
  const proTipFlatListRef = useRef<FlatList>(null);
  const isInitialMount = useRef(true);
  const isScrollingToCurrentWeek = useRef(false);
  
  // Animated values for each phase's progress
  const animatedProgress = useRef<{ [key: number]: Animated.Value }>({
    1: new Animated.Value(0),
    2: new Animated.Value(0),
    3: new Animated.Value(0),
    4: new Animated.Value(0),
    5: new Animated.Value(0),
  }).current;
  
  // Function to scroll to current week (extracted from "Back to current day" button logic)
  const scrollToCurrentWeek = useCallback(() => {
    // Set flag before scrolling
    isScrollingToCurrentWeek.current = true;
    
    // Scroll the week FlatList to the current week
    if (flatListRef.current) {
      flatListRef.current.scrollToIndex({ 
        index: currentWeekIndex, 
        animated: false // Use false for instant snap as requested
      });
      // Flag will be reset by onMomentumScrollEnd callback
    }
  }, [currentWeekIndex]);

  // Function to instantly scroll to current phase (for resets - tab switches, focus events)
  const scrollToCurrentPhaseInstant = useCallback(() => {
    if (phaseFlatListRef.current && currentPhase && !isLoadingPhase) {
      const phaseIndex = phaseData.findIndex(p => p.id === currentPhase);
      if (phaseIndex !== -1) {
        phaseFlatListRef.current.scrollToIndex({ 
          index: phaseIndex, 
          animated: false, // Instant positioning
          viewPosition: 0 // Center the item
        });
      }
    }
  }, [currentPhase, isLoadingPhase]);

  // Function to animate scroll to current phase (for phase progression)
  const scrollToCurrentPhaseAnimated = useCallback(() => {
    if (phaseFlatListRef.current && currentPhase && !isLoadingPhase) {
      const phaseIndex = phaseData.findIndex(p => p.id === currentPhase);
      if (phaseIndex !== -1) {
        console.log(`📍 Animating to current phase: ${currentPhase} (index ${phaseIndex})`);
        phaseFlatListRef.current.scrollToIndex({ 
          index: phaseIndex, 
          animated: true, // Smooth animation for progression
          viewPosition: 0 // Center the item
        });
      }
    }
  }, [currentPhase, isLoadingPhase]);

  // Auto-scroll to current week when chosen day is reset to current day
  useEffect(() => {
    // Only trigger when chosen week matches current week (indicating a reset to today)
    if (chosenWeekIndex === currentWeekIndex && chosenDayIndex === currentDayIndex && weeksData.length > 0) {
      scrollToCurrentWeek();
    }
  }, [chosenWeekIndex, chosenDayIndex, currentWeekIndex, currentDayIndex, weeksData.length, scrollToCurrentWeek]);
  
  // Subscribe to difficulty changes for instant duration updates
  useEffect(() => {
    // Load initial difficulty
    const loadInitialDifficulty = async () => {
      try {
        const difficulty = await storageService.getDifficulty();
        setUserDifficulty(difficulty);
        
        const duration = DIFFICULTY_DURATION_MINUTES[difficulty];
        setWorkoutDuration(duration);
        
        console.log(`💪 Initial workout duration set to ${duration} minutes for ${difficulty} difficulty`);
      } catch (error) {
        console.error('Error loading initial difficulty:', error);
      }
    };
    
    loadInitialDifficulty();
    
    // Subscribe to difficulty change events
    const unsubscribe = subscribeToDifficultyChanges((difficulty) => {
      console.log(`💪 Workout received difficulty change: ${difficulty}`);
      setUserDifficulty(difficulty);
      
      const duration = DIFFICULTY_DURATION_MINUTES[difficulty];
      setWorkoutDuration(duration);
      
      console.log(`💪 Workout duration updated to ${duration} minutes for ${difficulty} difficulty`);
    });
    
    return unsubscribe;
  }, []);
  
  // resetAllProgress function removed - phase progress now auto-syncs like other data
  
  // Load saved phase progress, with preloaded data optimization
  useEffect(() => {
    const loadSavedProgress = async () => {
      try {
        const savedProgress = await storageService.getPhaseProgress();
        
        setPhaseProgress(savedProgress);
        // currentPhase is now managed by useWorkoutData hook
        
        // Set animated values to match saved progress
        Object.keys(savedProgress).forEach(phaseId => {
          const id = parseInt(phaseId);
          if (animatedProgress[id]) {
            animatedProgress[id].setValue(savedProgress[id]);
          }
        });
        
        // Enable saving now that real data is loaded
        setIsLoaded(true);
      } catch (error) {
        console.error('Error loading saved progress:', error);
        // Enable saving even if loading failed to prevent permanent lock
        setIsLoaded(true);
      }
    };
    
    loadSavedProgress();
  }, []);
  
  // Save phase progress when it changes using StorageService
  useEffect(() => {
    // Prevent saving until initial data is loaded to avoid overwriting with zeros
    if (!isLoaded) return;
    
    const saveProgress = async () => {
      try {
        await storageService.setPhaseProgress(phaseProgress);
        // currentPhase is managed by useWorkoutData hook, no need to save it here
      } catch (error) {
        console.error('Error saving progress:', error);
      }
    };
    
    saveProgress();
  }, [phaseProgress, isLoaded]);
  
  // Auto-scroll to current phase when it changes or loads from hook
  useEffect(() => {
    // Skip initial mount to avoid unwanted scrolling
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }
    
    // Trigger animated scroll when phase actually changes (progression)
    if (!isLoadingPhase && currentPhase && currentPhase > 0) {
      // Add small delay to ensure smooth animation after phase change
      setTimeout(() => {
        scrollToCurrentPhaseAnimated();
      }, 100);
    }
  }, [currentPhase, isLoadingPhase, scrollToCurrentPhaseAnimated]);

  // Watch phaseResetTrigger for instant scroll (covers tab switches, focus events, data refresh)
  useEffect(() => {
    if (phaseResetTrigger > 0) {
      scrollToCurrentPhaseInstant();
    }
  }, [phaseResetTrigger, scrollToCurrentPhaseInstant]);

  // Day-reset-based phase scroll removed - now handled by phaseResetTrigger system
  
  // Auto-sync animated values when phaseProgress state changes (handles both reset and progression)
  useEffect(() => {
    Object.keys(phaseProgress).forEach(phaseId => {
      const id = parseInt(phaseId);
      if (animatedProgress[id]) {
        // Animate to new values (smooth for progression, instant for reset to 0)
        const targetValue = phaseProgress[id];
        const duration = targetValue === 0 ? 0 : 1000; // Instant for reset, animated for progression
        
        Animated.timing(animatedProgress[id], {
          toValue: targetValue,
          duration: duration,
          easing: Easing.out(Easing.quad),
          useNativeDriver: false,
        }).start();
      }
    });
  }, [phaseProgress]);

  // Subscribe to data refresh events for real-time deduction animations
  useEffect(() => {
    const unsubscribe = subscribeToDataRefreshEvents(async (reason) => {
      console.log(`🔄 Data refresh event received: ${reason}`);
      
      // Refresh phase progress state (same logic as useFocusEffect)
      try {
        const freshProgress = await storageService.getPhaseProgress();
        setPhaseProgress(freshProgress);
        console.log('✅ Phase progress refreshed via data refresh event');
      } catch (error) {
        console.error('❌ Error refreshing phase progress via event:', error);
      }
    });

    return unsubscribe;
  }, []);

  // Reload phase progress when screen gains focus (fallback)
  useFocusEffect(
    useCallback(() => {
      const refreshPhaseProgressOnFocus = async () => {
        try {
          // Refresh phase progress only (difficulty updates via events now)
          const freshProgress = await storageService.getPhaseProgress();
          setPhaseProgress(freshProgress);
        } catch (error) {
          console.error('Error refreshing phase progress on focus:', error);
        }
      };
      
      refreshPhaseProgressOnFocus();
    }, [])
  );
  

  
  


  const proTips: ProTip[] = [
      {
        id: 1,
        title: "PRO TIP:",
        content: "Don't hold your breath when you do Kegel exercises. Breathe normally in any way that feels good to you"
      },
      {
        id: 2,
        title: "PRO TIP:",
        content: "Complete 2 Kegel Training sessions each day to progress in your training program and achieve the desired result"
      },
      {
        id: 3,
        title: "PRO TIP:",
        content: "To locate your PF muscles, think about when you're peeing. Then try to hold it in. The muscles you use for this are your PF muscles"
      },
      {
        id: 4,
        title: "PRO TIP:",
        content: "You can do Kegel exercises in most positions: when sitting, lying down, or standing up. Just don't do them while walking"
      },
      {
        id: 5,
        title: "PRO TIP:",
        content: "It's best to exercise every day. But if you don't have time, try to exercise at least 2 times each week to achieve the desired result"
      },
      {
        id: 6,
        title: "PRO TIP:",
        content: "Don't do many training sessions back to back. Wait a few hours between each session. This will help your muscles avoid getting too tired"
      },
      {
        id: 7,
        title: "PRO TIP:",
        content: "If you hurt while doing Kegel exercises, talk to your doctor"
      },
      {
        id: 8,
        title: "PRO TIP:",
        content: "Try to use just your PF muscles when doing Kegel exercises. Don't squeeze your stomach muscles. Exception: Push exercise (Reverse Kegel)"
      },
      {
        id: 9,
        title: "PRO TIP:",
        content: 'If you think you need more rest during a workout, you can press "Pause" and rest for as long as you want'
      },
      {
        id: 10,
        title: "PRO TIP:",
        content: "If training feels too simple or too difficult, you can always adjust the difficulty of Kegel Training in the Profile section"
      },
      {
        id: 11,
        title: "PRO TIP:",
        content: "Make a Reminder Schedule so you won't forget your workouts"
      },
      {
        id: 12,
        title: "PRO TIP:",
        content: "Complete 3 Kegel Training sessions each day to to maintain max efficiency from your training process and achieve the desired result faster"
      },
      {
        id: 13,
        title: "PRO TIP:",
        content: "At first, some exercises might be hard to do. That's okay. Try your best and you will get better over time"
      }
  ];

  // Create extended array for infinite scrolling (3 copies)
  const extendedProTips = [...proTips, ...proTips, ...proTips];
  const proTipMiddleIndex = proTips.length; // Start at the middle copy


  // Handle ProTips scroll for real-time pagination updates
  const handleProTipScroll = (event: any) => {
    const contentOffsetX = event.nativeEvent.contentOffset.x;
    const cardWidth = width - 40 + 15; // card width + margin
    
    // Calculate index when 50% of next card is visible
    const currentIndex = Math.floor((contentOffsetX + cardWidth * 0.5) / cardWidth);
    
    // Update pagination index (map extended array index to actual ProTips index)
    const actualIndex = currentIndex % proTips.length;
    setCurrentProTipIndex(actualIndex);
  };

  // Handle ProTips scroll end to create infinite loop (no pagination update here)
  const handleProTipScrollEnd = (event: any) => {
    const contentOffsetX = event.nativeEvent.contentOffset.x;
    const cardWidth = width - 40 + 15; // card width + margin
    const currentIndex = Math.round(contentOffsetX / cardWidth);
    
    // If we're at the beginning (first copy), jump to middle copy
    if (currentIndex <= 1) {
      proTipFlatListRef.current?.scrollToIndex({
        index: currentIndex + proTips.length,
        animated: false,
      });
    }
    // If we're at the end (last copy), jump to middle copy
    else if (currentIndex >= extendedProTips.length - 2) {
      proTipFlatListRef.current?.scrollToIndex({
        index: currentIndex - proTips.length,
        animated: false,
      });
    }
  };

  // Phase data for horizontal FlatList
  const phaseData = [
    { id: 1, title: "Phase 1: First Steps to Kegel" },
    { id: 2, title: "Phase 2: Mastering the Essentials" },
    { id: 3, title: "Phase 3: Advanced Strength Training" },
    { id: 4, title: "Phase 4: Peak Performance Training" },
    { id: 5, title: "Last Phase: Maintaining the Strength" },
  ];

  // Early return for loading/empty state
  if (isLoadingWeeks || weeksData.length === 0) {
    return (
      <View style={styles.container}>
        {/* Show minimal loading UI - practically instant for cached data */}
      </View>
    );
  }
  
  // Safe fallback if data is still not ready
  if (!currentWeekData || !chosenDay) {
    return <View style={styles.container} />;
  }


  const handleWeekSwipe = (direction: 'left' | 'right') => {
    if (!flatListRef.current) return;
    
    let newIndex = chosenWeekIndex;
    if (direction === 'right' && chosenWeekIndex < weeksData.length - 1) {
      newIndex = chosenWeekIndex + 1;
    } else if (direction === 'left' && chosenWeekIndex > 0) {
      newIndex = chosenWeekIndex - 1;
    }
    
    if (newIndex !== chosenWeekIndex) {
      flatListRef.current.scrollToIndex({ index: newIndex, animated: true });
    }
  };

  const handleScroll = (event: any) => {
    // Skip handling if we're programmatically scrolling
    if (isScrollingToCurrentWeek.current) return;
    
    const scrollPosition = event.nativeEvent.contentOffset.x;
    const index = Math.round(scrollPosition / (width - 20));
    if (index >= 0 && index < weeksData.length && index !== chosenWeekIndex) {
      setChosenWeekIndex(index);
    }
  };

  const handleMomentumScrollEnd = (event: any) => {
    // Only handle if this was a programmatic scroll
    if (isScrollingToCurrentWeek.current) {
      // Calculate final position and ensure state matches
      const scrollPosition = event.nativeEvent.contentOffset.x;
      const finalIndex = Math.round(scrollPosition / (width - 20));
      
      // Ensure chosen week state matches final flat list position
      if (finalIndex !== chosenWeekIndex && finalIndex >= 0 && finalIndex < weeksData.length) {
        setChosenWeekIndex(finalIndex);
      }
      
      // Reset flag now that flat list has actually stopped
      isScrollingToCurrentWeek.current = false;
    }
  };

  const getSessionColor = (sessionsCompleted: number) => {
    switch (sessionsCompleted) {
      case 1:
        return Colors.dayWithOneSession;
      case 2:
        return Colors.dayWithTwoSessions;
      default:
        if (sessionsCompleted >= 3) {
          return Colors.dayWithThreeSessions;
        } else {
          return Colors.dayText;
        }
    }
  };

  const renderSessionCircles = (sessionsCompleted: number, isToday: boolean) => {
    if (sessionsCompleted === 0) return null;
    
    const maxCircles = Math.min(sessionsCompleted, 3); // Max 3 circles
    const circleColor = getSessionColor(sessionsCompleted);
    
    // Choose circle style based on chosen day and session count
    let circleStyle = styles.sessionCircle;
    if (isToday) {
      switch (sessionsCompleted) {
        case 1:
          circleStyle = styles.chosenOneSessionCircle;
          break;
        case 2:
          circleStyle = styles.chosenTwoSessionCircle;
          break;
        default:
          if (sessionsCompleted >= 3) {
            circleStyle = styles.chosenThreeSessionCircle;
          } else {
            circleStyle = styles.sessionCircle;
          }
      }
    }
    
    if (maxCircles === 3) {
      // Pyramid layout: 1 on top, 2 on bottom using nested structure
      return (
        <View style={[styles.pyramidContainer, isToday && styles.chosenPyramidContainer]}>
          <View style={[styles.pyramidTopRow, isToday && styles.chosenPyramidTopRow]}>
            <View style={[circleStyle, { backgroundColor: circleColor }]} />
          </View>
          <View style={styles.pyramidBottomRow}>
            <View style={[circleStyle, { backgroundColor: circleColor }]} />
            <View style={[circleStyle, { backgroundColor: circleColor }]} />
          </View>
        </View>
      );
    } else {
      // Linear layout for 1 or 2 circles
      const circles = [];
      for (let i = 0; i < maxCircles; i++) {
        circles.push(
          <View
            key={i}
            style={[
              circleStyle,
              { backgroundColor: circleColor }
            ]}
          />
        );
      }
      
      return (
        <View style={styles.linearContainer}>
          {circles}
        </View>
      );
    }
  };

  const renderWeekItem = ({ item: week, index: weekIndex }: { item: WeekData, index: number }) => {
    return (
      <View style={styles.weekItem}>
        <View style={styles.weekCalendar}>
          {week.days.map((day, dayIndex) => {
            const isChosenDay = weekIndex === chosenWeekIndex && dayIndex === chosenDayIndex;
            return (
              <TouchableOpacity
                key={dayIndex}
                style={styles.dayContainer}
                onPress={() => {
                  setChosenWeekIndex(weekIndex);
                  setChosenDayIndex(dayIndex);
                }}
              >
                <View style={styles.circlesSection}>
                  {renderSessionCircles(day.sessionsCompleted, isChosenDay)}
                </View>
                <View style={styles.dayNumber}>
                  <Text style={[
                    styles.dayText,
                    isChosenDay && styles.todayText,
                    day.sessionsCompleted > 0 && { color: getSessionColor(day.sessionsCompleted) }
                  ]}>
                    {day.dayNumber}
                  </Text>
                </View>
                <View style={styles.dayNameContainer}>
                  <Text style={[
                    styles.dayName,
                    isChosenDay && styles.todayDayName,
                    day.sessionsCompleted > 0 && { color: getSessionColor(day.sessionsCompleted) }
                  ]}>
                    {day.dayName}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>
    );
  };

  const renderProTipItem = ({ item }: { item: ProTip }) => {
    return (
      <View style={styles.proTipCardContainer}>
        <LinearGradient
          colors={['#101625', '#0F1826', '#040509']}
          style={[styles.cardGradient, { opacity: 0.8, padding: 0, height: 190 }]}
          start={{ x: 0.3, y: 0 }}
          end={{ x: 0.7, y: 1 }}
        />
        <View style={styles.proTipContentOverlay}>
          <View style={styles.proTipTitleContainer}>
            <View style={styles.proTipCircle} />
            <Text style={styles.proTipTitle}>{item.title}</Text>
          </View>
          <View style={styles.proTipContentContainer}>
            <Text style={styles.proTipContent}>{item.content}</Text>
          </View>
        </View>
      </View>
    );
  };

  const renderPhaseItem = ({ item }: { item: typeof phaseData[0] }) => {
    // Calculate animated width percentage using phaseConfig
    const maxPoints = phaseConfig.maxPoints[item.id as keyof typeof phaseConfig.maxPoints];
    const animatedWidth = animatedProgress[item.id].interpolate({
      inputRange: [0, maxPoints],
      outputRange: ['0%', '100%'],
      extrapolate: 'clamp',
    });
    
    // Determine if this phase is locked (future phase)
    const isLocked = item.id > currentPhase;
    const elementOpacity = isLocked ? 0.35 : 1.0;
    
    return (
      <View style={styles.phaseCardContainer}>
        <LinearGradient
          colors={['#101625', '#0F1826', '#040509']}
          style={[styles.cardGradient, { opacity: isLocked ? 0.35 : 0.8, padding: 0, height: 200 }]}
          start={{ x: 0.3, y: 0 }}
          end={{ x: 0.7, y: 1 }}
        />
        <View style={styles.phaseContentContainer}>
          <Text 
            style={styles.phaseTitle}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.7}
          >
            {item.title}
          </Text>
          {/* Progress Bar */}
          <View style={[styles.progressContainer, { opacity: elementOpacity }]}>
            {/* Icons above progress bar */}
            <View style={styles.progressIconsContainer}>
              <StartFlag 
                width={42.84} 
                height={42.84} 
                marginTop={8}
                style={{ transform: [{ rotate: '-14.72deg' }] }}  // Rotate 15 degrees clockwise
              />
              <EndTarget 
                width={52.86} 
                height={52.86} 
                style={{ transform: [{ rotate: '-11.39deg' }] }}  // Rotate 10 degrees counter-clockwise
              />
            </View>
            
            <View 
              style={styles.progressTrack}
              onLayout={(event) => {
                const { width } = event.nativeEvent.layout;
                setProgressTrackWidth(width);
              }}
            >
              {/* Glow Effect - clipped by progress */}
              <Animated.View style={[
                styles.progressGlowClipContainer,
                {
                  width: animatedWidth
                }
              ]}>
                <Image 
                  source={require('../../assets/icons/PhaseProgressBarGlow.png')}
                  style={[
                    styles.progressGlowImage,
                    {
                      width: progressTrackWidth > 0 ? progressTrackWidth +10: '110%'
                    }
                  ]}
                  contentPosition="center"
                />
              </Animated.View>
              
              {/* Progress Bar Gradient Overlay */}
              <Animated.View style={[
                styles.progressBarContainer,
                {
                  width: animatedWidth
                }
              ]}>
                <LinearGradient
                  colors={['#ED0000', '#DC4D00', '#DDA800', '#00D14B']}
                  locations={[0, 0.33, 0.66, 1]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={[
                    styles.progressBar,
                    {
                      width: progressTrackWidth > 0 ? progressTrackWidth : '100%'
                    }
                  ]}
                />
              </Animated.View>
              
              {/* Tick marks */}
              <View style={styles.progressTickContainer}>
                {item.id === 2 ? (
                  <>
                    {/* Phase 2 */}
                    {/* Left side ticks */}
                    <View style={[styles.progressTickSide, { left: '12%' }]} />
                    <View style={[styles.progressTickCenter, { left: '24.5%' }]} />
                    <View style={[styles.progressTickSide, { left: '37%' }]} />
                    {/* Center main tick */}
                    <View style={[styles.progressTickMain, { left: '50%' }]} />
                    {/* Right side ticks */}
                    <View style={[styles.progressTickSide, { left: '63%' }]} />
                    <View style={[styles.progressTickCenter, { left: '75.5%' }]} />
                    <View style={[styles.progressTickSide, { left: '88%' }]} />
                  </>
                ) : item.id === 3 ? (
                  <>
                    {/* Phase 3 /}
                    {/* Left side ticks */}
                    <View style={[styles.progressTickSide, { left: '8%' }]} />
                    <View style={[styles.progressTickCenter, { left: '16.33%' }]} />
                    <View style={[styles.progressTickSide, { left: '24.66%' }]} />
                    <View style={[styles.progressTickMain, { left: '33%' }]} />
                    <View style={[styles.progressTickSide, { left: '41.33%' }]} />
                    {/* Center tick */}
                    <View style={[styles.progressTickCenter, { left: '50%' }]} />
                    {/* Right side ticks */}
                    <View style={[styles.progressTickSide, { left: '58.66%' }]} />
                    <View style={[styles.progressTickMain, { left: '67%' }]} />
                    <View style={[styles.progressTickSide, { left: '75.33%' }]} />
                    <View style={[styles.progressTickCenter, { left: '83.66%' }]} />
                    <View style={[styles.progressTickSide, { left: '92%' }]} />
                  </>
                ) : item.id === 4 || item.id === 5 ? (
                  <>
                    {/* Phase 4 & Last Phase: Same tick pattern */}
                    {/* Left side ticks */}
                    <View style={[styles.progressTickSide, { left: '6%' }]} />
                    <View style={[styles.progressTickCenter, { left: '12.25%' }]} />
                    <View style={[styles.progressTickSide, { left: '18.5%' }]} />
                    <View style={[styles.progressTickMain, { left: '24.75%' }]} />
                    <View style={[styles.progressTickSide, { left: '31%' }]} />
                    <View style={[styles.progressTickCenter, { left: '37.25%' }]} />
                    <View style={[styles.progressTickSide, { left: '43.5%' }]} />
                    {/* Center tick */}
                    <View style={[styles.progressTickMain, { left: '50%' }]} />
                    {/* Right side ticks */}
                    <View style={[styles.progressTickSide, { left: '56.5%' }]} />
                    <View style={[styles.progressTickCenter, { left: '62.75%' }]} />
                    <View style={[styles.progressTickSide, { left: '69%' }]} />
                    <View style={[styles.progressTickMain, { left: '75.25%' }]} />
                    <View style={[styles.progressTickSide, { left: '81.5%' }]} />
                    <View style={[styles.progressTickCenter, { left: '87.75%' }]} />
                    <View style={[styles.progressTickSide, { left: '94%' }]} />
                  </>
                ) : (
                  <>
                    {/* Default pattern for other phases */}
                    <View style={[styles.progressTickSide, { left: '25%' }]} />
                    <View style={[styles.progressTickCenter, { left: '50%' }]} />
                    <View style={[styles.progressTickSide, { left: '75%' }]} />
                  </>
                )}
              </View>
            </View>
            
            {/* Labels below progress bar */}
            <View style={styles.progressLabelsContainer}>
              {item.id === 2 ? (
                <>
                  <Text style={styles.progressLabel}>wk</Text>
                  <Text style={[styles.progressLabel, { marginRight: 3 }]}>2</Text>
                  <Text style={styles.progressLabel}>3</Text>
                </>
              ) : item.id === 3 ? (
                <>
                  <Text style={styles.progressLabel}>wk</Text>
                  <Text style={[styles.progressLabel, { marginRight: 4 }]}>4</Text>
                  <Text style={[styles.progressLabel, { marginRight: 4 }]}>5</Text>
                  <Text style={styles.progressLabel}>6</Text>
                </>
              ) : item.id === 4 ? (
                <>
                  <Text style={styles.progressLabel}>wk</Text>
                  <Text style={[styles.progressLabel, { marginLeft: 1 }]}>7</Text>
                  <Text style={[styles.progressLabel, { marginLeft: 5 }]}>8</Text>
                  <Text style={[styles.progressLabel, { marginLeft: 5 }]}>9</Text>
                  <Text style={[styles.progressLabel, { marginRight: -4 }]}>10</Text>
                </>
              ) : item.id === 5 ? (
                <>
                  <Text style={styles.progressLabel}>wk</Text>
                  <Text style={[styles.progressLabel, { marginLeft: 2 }]}>11</Text>
                  <Text style={[styles.progressLabel, { marginLeft: 4 }]}>12</Text>
                  <Text style={[styles.progressLabel, { marginLeft: 4 }]}>13</Text>
                  <Text style={[styles.progressLabel, { marginRight: -4 }]}>14</Text>
                </>
              ) : (
                <>
                  <Text style={styles.progressLabel}>wk</Text>
                  <Text style={styles.progressLabel}>1</Text>
                </>
              )}
            </View>
          </View>
          
          <Text 
            style={[
              styles.phaseSubtitle,
              item.id === 5 && { color: '#C82323' },
              { opacity: elementOpacity }
            ]}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.7}
          >
            {item.id === 5 
              ? "You will now lose progress for skipped training days"
              : "Complete 2 workouts daily for maximum progress"
            }
          </Text>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
        {/* Fixed Header */}
        <View style={[styles.header, styles.stickyHeaderBorder]}>
          
          <View style={styles.weekSection}>
            <TouchableOpacity
              onPress={() => handleWeekSwipe('left')}
              disabled={chosenWeekIndex === 0}
              style={[styles.weekArrowLeft, chosenWeekIndex === 0 && styles.disabledArrow]}
            >
              <Ionicons name="chevron-back" size={13} color={chosenWeekIndex === 0 ? Colors.iconDisabled : Colors.iconPrimary} />
            </TouchableOpacity>
            
            <FlatList
              ref={flatListRef}
              data={weeksData}
              renderItem={renderWeekItem}
              keyExtractor={(item) => item.week.toString()}
              horizontal={true}
              showsHorizontalScrollIndicator={false}
              style={styles.weeksFlatList}
              contentContainerStyle={styles.weeksContainer}
              decelerationRate="fast"
              snapToInterval={width - 20}
              snapToAlignment="start"
              onScroll={handleScroll}
              onMomentumScrollEnd={handleMomentumScrollEnd}
              scrollEventThrottle={16}
              initialScrollIndex={currentWeekIndex}
              getItemLayout={(data, index) => ({
                length: width - 20,
                offset: (width - 20) * index,
                index,
              })}
            />
            
            <TouchableOpacity
              onPress={() => handleWeekSwipe('right')}
              disabled={chosenWeekIndex === weeksData.length - 1}
              style={[styles.weekArrowRight, chosenWeekIndex === weeksData.length - 1 && styles.disabledArrow]}
            >
              <Ionicons name="chevron-forward" size={13} color={chosenWeekIndex === weeksData.length - 1 ? Colors.iconDisabled : Colors.iconPrimary} />
            </TouchableOpacity>
          </View>
          
          <TouchableOpacity 
            style={styles.notificationButton} 
            onPress={() => router.push('/reminders')}
            //onPress={async () => {
            //  setSubscriptionStatus({ status: "INACTIVE" });
            //  console.log(subscriptionStatus.status);
            //}}
          >
            <NotificationIcon width={24} height={24} />
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.scrollContent} showsVerticalScrollIndicator={false}>

        {/* Phase Cards FlatList */}
        <View style={styles.phaseSection}>
          <FlatList
            ref={phaseFlatListRef}
            data={phaseData}
            renderItem={renderPhaseItem}
            keyExtractor={(item) => item.id.toString()}
            horizontal={true}
            showsHorizontalScrollIndicator={false}
            snapToInterval={width - 40 + 15} // card width + margin
            snapToAlignment="start"
            decelerationRate="fast"
            contentContainerStyle={styles.phaseListContainer}
            getItemLayout={(data, index) => ({
              length: width - 40 + 15, // card width + margin
              offset: (width - 40 + 15) * index,
              index,
            })}
            onScrollToIndexFailed={() => {
              // Fallback in case scrollToIndex fails
              setTimeout(() => {
                const phaseIndex = phaseData.findIndex(p => p.id === currentPhase);
                if (phaseIndex !== -1 && phaseFlatListRef.current) {
                  phaseFlatListRef.current.scrollToIndex({ index: phaseIndex, animated: true });
                }
              }, 500);
            }}
          />
        </View>

        {/* Training Day Card */}
        <View style={styles.trainingDaySection}>
          <View style={styles.cardContainer}>
            <LinearGradient
              colors={['#101625', '#0F1826', '#040509']}  // Added middle color
              style={[styles.cardGradient, { opacity: isCurrentDay ? 0.8 : 0.35, padding: 0, height: 256 }]}
              start={{ x: 0.3, y: 0 }}    // Top-left
              end={{ x: 0.7, y: 1 }}      // Bottom-right
            />
            <View style={styles.trainingDayContentContainer}>
              <View style={styles.cardContent}>
              <View style={styles.leftSection}>
                <View style={[styles.ellipseContainer, { opacity: isCurrentDay ? 1 : 0.35 }]}>
                  <SessionEllipse 
                    width={140} 
                    height={115} 
                    style={styles.ellipseSvg} 
                  />
                  
                  {/* Session status images - optimized with opacity for fast rendering */}
                  <Image 
                    source={sessionStatusImages['1']}
                    style={[
                      styles.sessionFillImage1,
                      { opacity: chosenDay.sessionsCompleted === 1 ? (isCurrentDay ? 1 : 0.35) : 0 }
                    ]}
                    contentFit="contain"
                    transition={0}
                  />
                  
                  <Image 
                    source={sessionStatusImages['2']}
                    style={[
                      styles.sessionFillImage2,
                      { opacity: chosenDay.sessionsCompleted === 2 ? (isCurrentDay ? 1 : 0.35) : 0 }
                    ]}
                    contentFit="contain"
                    transition={0}
                  />
                  
                  <Image 
                    source={sessionStatusImages['3']}
                    style={[
                      styles.sessionFillImage2,
                      { opacity: chosenDay.sessionsCompleted >= 3 ? (isCurrentDay ? 1 : 0.35) : 0 }
                    ]}
                    contentFit="contain"
                    transition={0}
                  />
                  
                  <Text style={[styles.sessionCounterText, { opacity: isCurrentDay ? 1 : 0.35 }]}>
                    {chosenDay.sessionsCompleted}/2
                  </Text>
                  <View style={[styles.clockSection, { opacity: isCurrentDay ? 1 : 0.35 }]}>
                    <DurationClock width={20} height={20} />
                    <Text style={styles.durationText}>{workoutDuration} min</Text>
                  </View>
                </View>
              </View>
              <View style={styles.rightSection}>
                <Text style={styles.trainingDayTitle}>Training Day {chosenDayTrainingDay}</Text>
                <View style={[styles.equipmentIconsContainer, { opacity: isCurrentDay ? 1 : 0.35 }]}>
                  {/* Top icon */}
                  <View style={styles.equipmentIconTop}>
                    <Image source={equipmentIcons.kettlebell} style={styles.equipmentIconKettlebell} contentFit="contain" />
                  </View>
                  {/* Bottom row icons */}
                  <View style={styles.equipmentIconsBottom}>
                    <Image source={equipmentIcons.barbell} style={styles.equipmentIcon} contentFit="contain" />
                    <Image source={equipmentIcons.handGripper} style={styles.equipmentIcon} contentFit="contain" />
                  </View>
                </View>
              </View>
            </View>
            
            
                         <TouchableOpacity 
               style={styles.startButton}
               onPress={() => {
                 if (isCurrentDay) {
                   handleStartWorkout();
                   //router.push('/exercise');
                 } else {
                   setChosenWeekIndex(currentWeekIndex);
                   setChosenDayIndex(currentDayIndex);
                   scrollToCurrentWeek();
                 }
               }}
             >
              <LinearGradient
                colors={['#CC0000', '#840002']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.startButtonGradient}
              >
                {isCurrentDay ? (
                  <>
                    <Text style={styles.playIcon}>▶</Text>
                    <Text style={styles.startButtonText}>Start Workout</Text>
                  </>
                ) : (
                  <>
                    <BackToCurrentDay width={28} height={28} style={{ marginRight: 8 }} />
                    <Text style={styles.startButtonText}>Back to current day</Text>
                  </>
                )}
              </LinearGradient>
            </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Pro Tips Section */}
        <View style={styles.proTipsSection}>
          <FlatList
            ref={proTipFlatListRef}
            data={extendedProTips}
            renderItem={renderProTipItem}
            keyExtractor={(item, index) => `protip-${item.id}-${index}`}
            horizontal={true}
            showsHorizontalScrollIndicator={false}
            snapToInterval={width - 40 + 15} // card width + margin
            snapToAlignment="start"
            decelerationRate="fast"
            contentContainerStyle={styles.proTipListContainer}
            onScroll={handleProTipScroll}
            onMomentumScrollEnd={handleProTipScrollEnd}
            scrollEventThrottle={16}
            initialScrollIndex={proTipMiddleIndex}
            getItemLayout={(data, index) => ({
              length: width - 40 + 15,
              offset: (width - 40 + 15) * index,
              index,
            })}
          />
          
          {/* Pagination Circles */}
          <View style={styles.proTipPaginationContainer}>
            {proTips.map((_, index) => (
              <View
                key={index}
                style={[
                  styles.proTipPaginationDot,
                  index === currentProTipIndex && styles.proTipPaginationDotActive
                ]}
              />
            ))}
          </View>
        </View>

        </ScrollView>
    </View>
  );
}

const safeZonePaddingTop = isSmallScreen ? 25 : 64;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginLeft: -15,
    paddingRight: 65,
    paddingTop: safeZonePaddingTop,
    paddingBottom: 0,
  },
  notificationButton: {
    paddingBottom: 20,
    paddingTop: 20,
    paddingLeft: 9,
    left: 6,
    paddingRight: 25,
  },
  weekSection: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingLeft: 0,
    paddingRight: 0,
    paddingBottom: 5,
    paddingTop: 0,
  },
  weeksFlatList: {
    height: 70,
  },
  weeksContainer: {
    paddingLeft: 0,
    paddingRight: 0,
    marginLeft: -28, // Move FlatList slightly to the left
  },
  weekItem: {
    width: width - 40,
    marginHorizontal: 10,
  },
  weekCalendarContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  disabledArrow: {
    opacity: 0.6,  // Change from color: '#191E28' to opacity
  },
  weekArrowLeft: { 
    paddingRight: 10,  
    paddingTop: 30,  
    paddingBottom: 21,
    paddingLeft: 30,  // Extra padding on right side of left arrow
    top: 3,
  },
  weekArrowRight: {
    paddingLeft: 6,  
    paddingTop: 30,
    paddingBottom: 21,
    paddingRight: 12,   // Extra padding on left side of right arrow
    left: 5,
    top: 3,
  },

  weekCalendar: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    flex: 1,
    paddingLeft: 40, // Reduced from 35
    paddingRight: 40, // Reduced from 35
    alignItems: 'center',
  },
  dayContainer: {
    alignItems: 'center',
    justifyContent: 'flex-start',
  },
  dayNumber: {
    width: 26,
    height: 18,
    justifyContent: 'flex-start',
    alignItems: 'center',
    marginBottom: 0,
  },
  dayText: {
    fontSize: 13,
    fontWeight: 'bold',
    color: Colors.dayText,
  },
  todayText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: Colors.dayText,
  },
  dayNameContainer: {
    height: 15,
    width: 26,
    justifyContent: 'flex-start',
    alignItems: 'center',
  },
  dayName: {
    fontSize: 10,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  todayDayName: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 4,
    marginBottom: -1,
    textAlign: 'center',
  },
  trainingDaySection: {
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  cardContainer: {
    borderRadius: 16,
    elevation: 2,
    height: 256,
    shadowColor: Colors.shadowColor,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    overflow: 'hidden',
  },
  cardGradient: {
    padding: 20,  // Add this line for 80% opacity
  },
  phaseContentContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    padding: 20,
  },
  proTipContentOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    padding: 20,
  },
  trainingDayContentContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    padding: 20,
  },
  trainingDayCard: {
    // Using cardContainer styles via spread operator in component
  },
  trainingDayTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: Colors.textPrimary,
    textAlign: 'center',
    top: -12,
  },
  ellipseContainer: {
    marginTop: 0,
    width: 140,
    height: 140,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  ellipseSvg: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  sessionFillImage1: {
    position: 'absolute',
    width: 165,
    height: 165,
    top: -21,
    left: -12.5,
    zIndex: 1,
  },
  sessionFillImage2: {
    position: 'absolute',
    width: 165,
    height: 165,
    top: -21,
    left: -12.5,
    zIndex: 1,
  },
  sessionCounterText: {
    fontSize: 40,
    fontWeight: 'bold',
    color: Colors.textWhite,
    paddingBottom: 5,
  },
  clockSection: {
    position: 'absolute',
    bottom: 7,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  durationText: {
    fontSize: 16,
    color: '#9CA3AF',
    marginLeft: 6,
    fontWeight: '600',
  },
  cardContent: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  leftSection: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 10,
    paddingLeft: 5,
  },
  rightSection: {
    flex: 1,
    justifyContent: 'flex-start',
    paddingLeft: 10,
    paddingTop: 10,
  },
  equipmentIconsContainer: {
    top: 10,
    alignItems: 'center',
  },
  equipmentIconTop: {
    marginBottom: 1,
  },
  equipmentIconsBottom: {
    flexDirection: 'row',
    gap: 35,
  },
  equipmentIcon: {
    width: 55,
    height: 55,
    opacity: 1,
    resizeMode: 'contain',    
  },
  equipmentIconKettlebell: {
    width: 45,
    height: 45,
    opacity: 1,
    resizeMode: 'contain',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  sessionIndicator: {
    backgroundColor: Colors.buttonPrimary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  sessionText: {
    color: Colors.textWhite,
    fontWeight: '600',
    fontSize: 14,
  },
  dayCounter: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  goalText: {
    fontSize: 14,
    color: Colors.textSecondary,
    marginBottom: 15,
    textAlign: 'center',
  },
  sessionInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  sessionDuration: {
    fontSize: 14,
    color: Colors.textSecondary,
    marginLeft: 4,
  },
  startButton: {
    borderRadius: 12,
    marginTop: 0,
    overflow: 'hidden',
  },
  startButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 46, // Add fixed height
  },
  playIcon: {
    color: Colors.textWhite,
    fontSize: 18,
    marginRight: 12,
  },
  startButtonText: {
    color: Colors.textWhite,
    fontSize: 18,
    fontWeight: '600',
  },
  proTipsSection: {
    paddingTop: 10,
    paddingBottom: 50,
  },
  proTipListContainer: {
    paddingLeft: 20,
    paddingRight: 20 - 15, // Compensate for last card's marginRight
  },
  proTipCardContainer: {
    width: width - 40,
    marginRight: 15,
    borderRadius: 16,
    elevation: 2,
    height: 190,
    shadowColor: Colors.shadowColor,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    overflow: 'hidden',
  },
  proTipTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
    marginHorizontal: 7,
  },
  proTipTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: '#00D14B',
    textAlign: 'left',
  },
  proTipContentContainer: {
    marginTop: 5,
    marginHorizontal: 7,
  },
  proTipContent: {
    fontSize: 17,
    color: '#9CA3AF',
    lineHeight: 25,
    textAlign: 'left',
    fontWeight: 'regular',
  },
  proTipCircle: {
    width: 8,
    height: 8,
    borderRadius: 10,
    backgroundColor: Colors.dayWithTwoSessions,
    marginRight: 10,
  },
  proTipPaginationContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 20,
    gap: 8,
  },
  proTipPaginationDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#3F444D',
  },
  proTipPaginationDotActive: {
    backgroundColor: '#ED0000',
  },
  // ===========================================
  // SESSION CIRCLES STYLES
  // ===========================================
  circlesSection: {
    width: 20,
    height: 13,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 5,
  },
  linearContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 3, // Space between circles (10% increase from 2)
  },
  pyramidContainer: {
    width: 20,
    height: 13,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 0
  },
  chosenPyramidContainer: {
    height: 15,
  },
  pyramidTopRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
    height: 6,
    marginBottom: 3,
  },
  chosenPyramidTopRow: {
    height: 7,
    marginBottom: 4,
  },
  pyramidBottomRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
    height: 6,
    gap: 4,
    marginBottom: 10,
  },
  sessionCircle: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  // ===========================================
  // CHOSEN DAY CIRCLE STYLES (by session count)
  // ===========================================
  chosenOneSessionCircle: {
    width: 10,       // Size for 1 yellow circle when chosen
    height: 10,
    borderRadius: 5,
  },
  chosenTwoSessionCircle: {
    width: 8,       // Size for 2 green circles when chosen
    height: 8,
    borderRadius: 4,
  },
  chosenThreeSessionCircle: {
    width: 8,      // Size for 3 blue pyramid circles when chosen
    height: 8,
    borderRadius: 4,
  },
  // ===========================================
  // DAY NAVIGATION STYLES
  // ===========================================
  dayNavigation: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dayArrow: {
    padding: 4,
  },
  // ===========================================
  // PHASE CARDS STYLES
  // ===========================================
  phaseSection: {
    paddingTop: 20,
    paddingBottom: 10,
  },
  phaseListContainer: {
    paddingLeft: 20,
    paddingRight: 20 - 15, // Compensate for last card's marginRight
  },
  phaseCardContainer: {
    width: width - 40,
    marginRight: 15,
    borderRadius: 16,
    elevation: 2,
    shadowColor: Colors.shadowColor,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    overflow: 'hidden',
  },
  phaseTitle: {
    fontSize: 17,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginTop: 5,
    marginBottom: 0,
    textAlign: 'center',
  },
  phaseSubtitle: {
    fontSize: 11,
    color: '#9CA3AF',
    paddingTop: 20,
    marginBottom: 5,
    textAlign: 'center',
  },
  progressContainer: {
    alignItems: 'center',
    paddingHorizontal: 10,
    marginTop: 17,
  },
  progressIconsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '111%',
    marginBottom: -14,
    marginLeft: 21,
    zIndex: 5,
  },
  progressTrack: {
    width: '100%',
    height: 20,
    backgroundColor: '#3F444D',
    borderRadius: 15,
    position: 'relative',
    marginBottom: 8,
    zIndex: 1,
  },
  progressGlowClipContainer: {
    position: 'absolute',
    top: -20,
    left: 0,
    height: 60,
    overflow: 'hidden',
    zIndex: 3,
    borderRadius: 50,
  },
  progressGlowImage: {
    height: 40,
    position: 'absolute',
    left: -5,
    top: 10,
  },
  progressBarContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    height: 20,
    borderRadius: 15,
    overflow: 'hidden',
    zIndex: 4,
  },
  progressBar: {
    height: 20,
    zIndex: 4,
  },
  progressTickContainer: {
    position: 'absolute',
    zIndex: 4,
    top: 0,
    left: 0,
    right: 3,
    bottom: 0,
  },
  progressTickCenter: {
    position: 'absolute',
    width: 3,
    height: 13, // Taller for center tick
    backgroundColor: '#030915',
    bottom: 0, // Extend above and below track
  },
  progressTickSide: {
    position: 'absolute',
    width: 3,
    height: 9, // Same height as track
    backgroundColor: '#030915',
    bottom: 0,
  },
  progressTickMain: {
    position: 'absolute',
    width: 5,
    height: 20, // Tallest tick for Phase 2 center
    backgroundColor: '#030915',
    marginLeft: -0.5,
  },
  progressLabelsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '104%',
    paddingTop: 5,
    marginLeft: -5, // Small padding to align with track edges
  },
  progressLabel: {
    color: '#9CA3AF',
    fontSize: 15,
  },
  stickyHeaderBorder: {
    borderBottomWidth: 1,
    borderBottomColor: '#282B32',
    backgroundColor: Colors.background,
    marginBottom: 0,
  },
  scrollContent: {
    flex: 1,
  },
}); 