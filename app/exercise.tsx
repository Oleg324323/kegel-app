import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  StatusBar,
  Animated,
  FlatList,
  Easing,
  AppState,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as StoreReview from 'expo-store-review';
import PauseSessionIcon from '../assets/icons/PauseSessionIcon';
import RestIcon from '../assets/icons/RestIcon';
import ShortHoldIcon from '../assets/icons/ShortHoldIcon';
import TrembleIcon from '../assets/icons/TrembleIcon';
import LongHoldIcon from '../assets/icons/LongHoldIcon';
import { AnimatedCircularProgress } from 'react-native-circular-progress';
import { Circle } from 'react-native-svg';
import SessionEllipse from '../assets/icons/SessionEllipse';
import SessionCompleteRateStar from '../assets/icons/SessionCompleteRateStar';
import { useWorkoutData } from '../hooks/useWorkoutData';
import { Image } from 'expo-image';
import { storageService } from '../services/storageService';
import { emitWorkoutCompleted, emitDifficultyChanged } from '../utils/workoutEvents';
import { trackEvent } from '../services/mixpanelService';

const { width, height } = Dimensions.get('window');
const isSmallScreen = height < 700; // iPhone SE is 667pt

// Glow assets
const ExerciseActiveGlow = require('../assets/icons/ExerciseActiveGlow.png');
const RestActiveGlow = require('../assets/icons/RestActiveGlow.png');

// Session complete background
const SessionEndManPicture = require('../assets/icons/SessionEndManPicture.png');
const SessionCompleteBackgroundGlow = require('../assets/icons/SessionCompleteBackgroundGlow.png');

// Session status images
const sessionStatusImages = {
  '1': require('../assets/icons/SessionStatus(1:2).png'),
  '2': require('../assets/icons/SessionStatus(2:2).png'),
  '3': require('../assets/icons/SessionStatus(3:2).png'),
};

// CONFIGURABLE: Fixed width for each exercise item
const EXERCISE_ITEM_WIDTH = 90; // Adjust this to control item size and gaps

// CONFIGURABLE: Preparation screen duration in milliseconds
const PREP_SCREEN_DURATION = 3000; // 30 seconds

// Base exercise durations in seconds (for easy difficulty)
const BASE_EXERCISE_DURATIONS = {
  shorthold: 24,
  rest: 5,
  tremble: 29,
  rest2: 5,
  longhold: 24,
  rest3: 5,
  shorthold2: 29,
};

// Difficulty multipliers
const DIFFICULTY_MULTIPLIERS = {
  easy: 1.0,
  medium: 1.5,
  mediumPlus: 2.0,
  hard: 2.5,
  hardPlus: 3.0,
  extreme: 3.5,
};

// Function to calculate adjusted durations based on difficulty
const calculateAdjustedDurations = (baseDurations: typeof BASE_EXERCISE_DURATIONS, multiplier: number) => {
  const adjusted: typeof BASE_EXERCISE_DURATIONS = {} as any;
  
  Object.keys(baseDurations).forEach(key => {
    const baseKey = key as keyof typeof BASE_EXERCISE_DURATIONS;
    adjusted[baseKey] = Math.round(baseDurations[baseKey] * multiplier);
  });
  
  return adjusted;
};

// Exercise types data
const exerciseTypes = [
  {
    id: 'shorthold',
    name: 'Short Hold',
    icon: ShortHoldIcon,
  },
  {
    id: 'rest',
    name: 'Rest',
    icon: RestIcon,
  },
  {
    id: 'tremble',
    name: 'Tremble',
    icon: TrembleIcon,
  },
  {
    id: 'rest2',
    name: 'Rest',
    icon: RestIcon,
  },
  {
    id: 'longhold',
    name: 'Long Hold',
    icon: LongHoldIcon,
  },
  {
    id: 'rest3',
    name: 'Rest',
    icon: RestIcon,
  },
  {
    id: 'shorthold2',
    name: 'Short Hold',
    icon: ShortHoldIcon,
  },
];

export default function ExerciseScreen() {
  const router = useRouter();
  
  // Get real-time workout data for session complete screen
  const workoutData = useWorkoutData();
  
  // Get difficulty context for adjusting difficulty
  
  // Get today's session count from real-time data
  const getTodaySessionCount = (): number => {
    if (!workoutData.weeksData.length || workoutData.isLoadingWeeks) {
      return 0;
    }
    
    // Find today's data
    for (const week of workoutData.weeksData) {
      for (const day of week.days) {
        if (day.isToday) {
          return day.sessionsCompleted;
        }
      }
    }
    
    return 0;
  };
  const [isPaused, setIsPaused] = useState(false);
  const [isContractState, setIsContractState] = useState(false); // Test with true for Contract state
  const [selectedExerciseIndex, setSelectedExerciseIndex] = useState(0);
  const [sessionRating, setSessionRating] = useState(0); // Rating state for session complete screen
  const [difficultyRating, setDifficultyRating] = useState(0); // Difficulty rating: 0 = none, 1 = too easy, 2 = just fine, 3 = too hard
  const [showPrepScreen, setShowPrepScreen] = useState(true); // Start with prep screen visible
  const [prepCountdown, setPrepCountdown] = useState(Math.ceil(PREP_SCREEN_DURATION / 1000)); // Start with prep duration in seconds
  const [exerciseCountdown, setExerciseCountdown] = useState(0); // Current exercise countdown
  const [isExerciseActive, setIsExerciseActive] = useState(false); // Whether exercise countdown is running
  const [isScrolling, setIsScrolling] = useState(false); // Whether flat list is currently scrolling
  const [progressFill, setProgressFill] = useState(0); // Circular progress fill value
  const [userDifficulty, setUserDifficulty] = useState<'easy' | 'medium' | 'mediumPlus' | 'hard' | 'hardPlus' | 'extreme'>('easy');
  const [adjustedDurations, setAdjustedDurations] = useState(BASE_EXERCISE_DURATIONS);
  const [currentProgress, setCurrentProgress] = useState(0); // Track current progress for pause/resume
  const [exerciseStartTime, setExerciseStartTime] = useState(0); // When current exercise started (Date.now())
  const [pausedTime, setPausedTime] = useState(0); // Total time spent paused in current exercise (ms)
  const [pauseStartTime, setPauseStartTime] = useState(0); // When current pause started (Date.now())
  const [isAutomaticContractMode, setIsAutomaticContractMode] = useState(false); // Whether automatic contract cycling is active
  const [justCompletedPrepScreen, setJustCompletedPrepScreen] = useState(false); // Whether prep screen just ended (for text override)
  const [showSessionCompleteScreen, setShowSessionCompleteScreen] = useState(false); // Whether session complete screen is visible
  const [showDifficultyRateScreen, setShowDifficultyRateScreen] = useState(false); // Whether difficulty rate screen is visible
  const flatListRef = useRef<FlatList>(null);
  const circularProgressRef = useRef<AnimatedCircularProgress>(null);
  
  // Animated values
  const restGlowOpacity = useRef(new Animated.Value(1)).current;
  const contractGlowOpacity = useRef(new Animated.Value(0)).current;
  const contractGlowScale = useRef(new Animated.Value(1)).current;
  
  // Exercise glow animated values
  const shortHoldGlowOpacity = useRef(new Animated.Value(1)).current; // Start with first item active
  const restGlowExerciseOpacity = useRef(new Animated.Value(0)).current;
  const trembleGlowOpacity = useRef(new Animated.Value(0)).current;
  const rest2GlowOpacity = useRef(new Animated.Value(0)).current;
  const longHoldGlowOpacity = useRef(new Animated.Value(0)).current;
  const rest3GlowOpacity = useRef(new Animated.Value(0)).current;
  const shorthold2GlowOpacity = useRef(new Animated.Value(0)).current;
  
  // Preparation screen animated value
  const prepScreenOpacity = useRef(new Animated.Value(1)).current; // Start visible
  
  // Session complete screen animated value
  const sessionCompleteSlideX = useRef(new Animated.Value(width)).current; // Start off-screen right
  
  // Difficulty rate screen animated value
  const difficultyRateSlideX = useRef(new Animated.Value(width)).current; // Start off-screen right
  
  // Vibration animated values
  const contractGlowVibrationScale = useRef(new Animated.Value(1)).current;
  const contractGlowVibrationPosition = useRef(new Animated.ValueXY({x: 0, y: 0})).current;
  const vibrationAnimation = useRef<Animated.CompositeAnimation | null>(null);

  // Handle continue button press
  const handleContinuePress = () => {
    setShowDifficultyRateScreen(true);
    Animated.timing(difficultyRateSlideX, {
      toValue: 0,
      duration: 400,
      useNativeDriver: true,
    }).start(async () => {
      // After slide-in animation completes, show review if user rated 5 stars
      if (sessionRating === 5) {
        try {
          const hasAction = await StoreReview.hasAction();
          if (hasAction) {
            console.log('🌟 User rated 5 stars, showing App Store review prompt');
            StoreReview.requestReview();
          }
        } catch (error) {
          console.error('Error showing App Store review:', error);
        }
      }
    });
  };

  // Handle difficulty continue button press
  const handleDifficultyContinuePress = async () => {
    try {
      let newDifficulty;
      
      if (difficultyRating === 1) {
        // Too easy - increase difficulty
        console.log('💪 Session was too easy, increasing difficulty...');
        newDifficulty = await storageService.adjustDifficulty('increase');
        
        // Emit difficulty change event for instant synchronization
        if (newDifficulty) {
          emitDifficultyChanged(newDifficulty);
        }
      } else if (difficultyRating === 3) {
        // Too hard - decrease difficulty
        console.log('😅 Session was too hard, decreasing difficulty...');
        newDifficulty = await storageService.adjustDifficulty('decrease');
        
        // Emit difficulty change event for instant synchronization
        if (newDifficulty) {
          emitDifficultyChanged(newDifficulty);
        }
      } else {
        // Just fine - no adjustment needed
        console.log('👌 Session difficulty was just fine, no adjustment needed');
      }
      
    } catch (error) {
      console.error('❌ Error adjusting difficulty:', error);
    } finally {
      router.back();
    }
  };

  const handleClose = () => {
    router.back();
  };

  const togglePause = () => {
    if (!isExerciseActive || showPrepScreen) {
      return; // Don't pause if no exercise is active or prep screen is showing
    }
    
    if (!isPaused) {
      // Pausing - track pause start time
      setPauseStartTime(Date.now());
      
      // Calculate current progress based on real elapsed time
      const now = Date.now();
      const elapsed = (now - exerciseStartTime - pausedTime) / 1000;
      const currentExercise = exerciseTypes[selectedExerciseIndex];
      const totalDuration = adjustedDurations[currentExercise.id as keyof typeof adjustedDurations];
      const progress = (elapsed / totalDuration) * 100;
      setCurrentProgress(progress);
      
      // Stop animation instantly at current position with step easing
      if (circularProgressRef.current) {
        circularProgressRef.current.animate(progress, 1, Easing.step0); // Use step easing for instant stop
      }
      
      // Always stop vibration (safe even if not running)
      stopContractVibration();
    } else {
      // Resuming - add paused time and continue
      if (pauseStartTime > 0) {
        const pauseDuration = Date.now() - pauseStartTime;
        setPausedTime(prev => prev + pauseDuration);
        setPauseStartTime(0);
      }
      
      // Calculate remaining time and continue animation
      const now = Date.now();
      const elapsed = (now - exerciseStartTime - pausedTime - (pauseStartTime > 0 ? Date.now() - pauseStartTime : 0)) / 1000;
      const currentExercise = exerciseTypes[selectedExerciseIndex];
      const totalDuration = adjustedDurations[currentExercise.id as keyof typeof adjustedDurations];
      const remaining = Math.max(0, totalDuration - elapsed);
      const remainingTimeMs = remaining * 1000;
      
      if (circularProgressRef.current && remainingTimeMs > 0) {
        const progress = (elapsed / totalDuration) * 100;
        circularProgressRef.current.reAnimate(progress, 100, remainingTimeMs);
      }
      
      // Always start vibration (only visible when contract glow is shown)
      startContractVibration();
    }
    
    setIsPaused(!isPaused);
  };
  
  // Handle exercise type navigation
  const handleExerciseSwipe = (direction: 'left' | 'right') => {
    if (!flatListRef.current || isScrolling) return;
    
    let newIndex = selectedExerciseIndex;
    if (direction === 'right' && selectedExerciseIndex < exerciseTypes.length - 1) {
      newIndex = selectedExerciseIndex + 1;
    } else if (direction === 'left' && selectedExerciseIndex > 0) {
      newIndex = selectedExerciseIndex - 1;
    }
    
    if (newIndex !== selectedExerciseIndex) {
      // Set scrolling state
      setIsScrolling(true);
      
      // Reset progress when switching exercises (keep pause state)
      setCurrentProgress(0);
      
      // Set new exercise and reset its countdown
      const newExercise = exerciseTypes[newIndex];
      const duration = adjustedDurations[newExercise.id as keyof typeof adjustedDurations]; // Keep in seconds
      setExerciseCountdown(duration); // Store in seconds (24, 5, etc.)
      setExerciseStartTime(Date.now()); // Reset start time for new exercise
      setPausedTime(0); // Reset paused time for new exercise
      
      // Reset to relax state and configure automatic mode for new exercise
      setIsContractState(false); // Always start new exercise in relax state
      if (newExercise.id === 'shorthold' || newExercise.id === 'shorthold2' || newExercise.id === 'tremble' || newExercise.id === 'longhold') {
        setIsAutomaticContractMode(true);
      } else {
        setIsAutomaticContractMode(false);
      }
      
      // Handle pause state for new exercise
      if (isPaused) {
        setPauseStartTime(Date.now()); // Start fresh pause timer for new exercise
      } else {
        setPauseStartTime(0); // Clear any old pause timer
      }
      
      setSelectedExerciseIndex(newIndex);
      flatListRef.current.scrollToIndex({ index: newIndex, animated: true });
      
      // Reset and restart circular progress animation from 0 (only if not paused)
      if (circularProgressRef.current) {
        if (!isPaused) {
          circularProgressRef.current.reAnimate(0, 100, duration * 1000);
        } else {
          // If paused, just reset to 0 without starting animation
          circularProgressRef.current.animate(0, 0);
        }
      }
      
      // Reset scrolling state after animation completes
      setTimeout(() => {
        setIsScrolling(false);
      }, 400); // Adjust timing as needed for smooth animation
      
      // Ensure exercise is active after manual navigation
      if (!showPrepScreen && !isExerciseActive) {
        setIsExerciseActive(true);
      }
    }
  };
  
  // Render exercise type item
  const renderExerciseItem = ({ item, index }: { item: typeof exerciseTypes[0], index: number }) => {
    const IconComponent = item.icon;
    const isActive = index === selectedExerciseIndex;
    
    // Determine colors based on active state and item type
    let iconColor = '#3F444D'; // Inactive color
    let textColor = '#3F444D'; // Inactive color
    
    if (isActive) {
      if (item.id === 'rest' || item.id === 'rest2' || item.id === 'rest3') {
        iconColor = '#E5E5E5'; // Rest active color
        textColor = '#E5E5E5';
      } else {
        iconColor = '#ED0000'; // Short Hold, Tremble, Long Hold, and Short Hold 2 active color
        textColor = '#ED0000';
      }
    }
    
    return (
      <View style={[
        styles.exerciseItem,
        isActive && styles.activeExerciseItem
      ]}>
        {/* Glow background layer - always render with animated opacity */}
        {(item.id === 'shorthold' || item.id === 'tremble' || item.id === 'longhold' || item.id === 'shorthold2') && (
          <Animated.Image 
            source={ExerciseActiveGlow} 
            style={[
              styles.exerciseGlow, 
              { 
                opacity: item.id === 'shorthold' ? shortHoldGlowOpacity : 
                         item.id === 'tremble' ? trembleGlowOpacity : 
                         item.id === 'longhold' ? longHoldGlowOpacity :
                         shorthold2GlowOpacity
              }
            ]} 
          />
        )}
        {item.id === 'rest' && (
          <Animated.Image 
            source={RestActiveGlow} 
            style={[
              styles.exerciseGlow, 
              { opacity: restGlowExerciseOpacity }
            ]} 
          />
        )}
        {item.id === 'rest2' && (
          <Animated.Image 
            source={RestActiveGlow} 
            style={[
              styles.exerciseGlow, 
              { opacity: rest2GlowOpacity }
            ]} 
          />
        )}
        {item.id === 'rest3' && (
          <Animated.Image 
            source={RestActiveGlow} 
            style={[
              styles.exerciseGlow, 
              { opacity: rest3GlowOpacity }
            ]} 
          />
        )}
        
        {/* Icon layer */}
        {item.id === 'shorthold' && <ShortHoldIcon width={48} height={14} color={iconColor} />}
        {item.id === 'rest' && <RestIcon width={13} height={15} color={iconColor} />}
        {item.id === 'tremble' && <TrembleIcon width={48} height={15} color={iconColor} />}
        {item.id === 'rest2' && <RestIcon width={13} height={15} color={iconColor} />}
        {item.id === 'longhold' && <LongHoldIcon width={48} height={15} color={iconColor} />}
        {item.id === 'rest3' && <RestIcon width={13} height={15} color={iconColor} />}
        {item.id === 'shorthold2' && <ShortHoldIcon width={48} height={14} color={iconColor} />}
        
        {/* Text layer */}
        <Text style={[
          styles.exerciseText,
          { color: textColor }
        ]}>
          {item.name}
        </Text>
      </View>
    );
  };

  // Vibration control functions
  const startContractVibration = () => {
    vibrationAnimation.current = Animated.loop(
      Animated.parallel([
        // Scale vibration
        Animated.sequence([
          Animated.timing(contractGlowVibrationScale, {
            toValue: 1.01,
            duration: 120,
            useNativeDriver: true,
          }),
          Animated.timing(contractGlowVibrationScale, {
            toValue: 0.99,
            duration: 120,
            useNativeDriver: true,
          }),
          Animated.timing(contractGlowVibrationScale, {
            toValue: 1,
            duration: 100,
            useNativeDriver: true,
          }),
        ]),
        // Position vibration
        Animated.sequence([
          Animated.timing(contractGlowVibrationPosition, {
            toValue: {x: 0.4, y: 0.2},
            duration: 80,
            useNativeDriver: true,
          }),
          Animated.timing(contractGlowVibrationPosition, {
            toValue: {x: -0.2, y: -0.4},
            duration: 80,
            useNativeDriver: true,
          }),
          Animated.timing(contractGlowVibrationPosition, {
            toValue: {x: 0.2, y: 0.4},
            duration: 80,
            useNativeDriver: true,
          }),
          Animated.timing(contractGlowVibrationPosition, {
            toValue: {x: 0, y: 0},
            duration: 100,
            useNativeDriver: true,
          }),
        ]),
      ]),
      { iterations: -1 }
    );
    vibrationAnimation.current.start();
  };
  
  const stopContractVibration = () => {
    return new Promise<void>((resolve) => {
      if (vibrationAnimation.current) {
        vibrationAnimation.current.stop();
      }
      // Reset to original state
      Animated.parallel([
        Animated.timing(contractGlowVibrationScale, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(contractGlowVibrationPosition, {
          toValue: {x: 0, y: 0},
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start(() => resolve());
    });
  };
  
  // Load user's difficulty and calculate adjusted durations when component mounts
  useEffect(() => {
    const loadUserDifficulty = async () => {
      try {
        const difficulty = await storageService.getDifficulty();
        setUserDifficulty(difficulty);
        
        const multiplier = DIFFICULTY_MULTIPLIERS[difficulty];
        const adjusted = calculateAdjustedDurations(BASE_EXERCISE_DURATIONS, multiplier);
        setAdjustedDurations(adjusted);
        
        console.log(`🎯 Exercise difficulty set to ${difficulty} with multiplier ${multiplier}:`, adjusted);
      } catch (error) {
        console.error('Error loading user difficulty:', error);
      }
    };
    
    loadUserDifficulty();
  }, []);
  
  // Auto-pause when app goes to background
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextAppState) => {
      // Auto-pause when app goes to background/inactive and exercise is running
      if (nextAppState !== 'active' && isExerciseActive && !isPaused && !showPrepScreen) {
        console.log('📱 App went to background, auto-pausing exercise');
        togglePause();
      }
    });

    return () => {
      subscription?.remove();
    };
  }, [isExerciseActive, isPaused, showPrepScreen]);
  
  // Handle state transition animations
  useEffect(() => {
    if (isContractState) {
      // Animate to Contract state
      Animated.sequence([
        // Step 1: Opacity changes in parallel
        Animated.parallel([
          Animated.timing(restGlowOpacity, {
            toValue: 0,
            duration: 250,
            useNativeDriver: true,
          }),
          Animated.timing(contractGlowOpacity, {
            toValue: 1,
            duration: 250,
            useNativeDriver: true,
          }),
        ]),
        // Step 2: Scale after opacity is done
        Animated.timing(contractGlowScale, {
          toValue: 415 / 310, // Scale from 310 to 415
          duration: 400,
          useNativeDriver: true,
        }),
      ]).start(() => {
        // Step 3: Start vibration after scaling completes (only if not paused)
        if (!isPaused) {
          startContractVibration();
        }
      });
    } else {
      // Animate to Relax state
      // Step 1: Stop vibration first
      stopContractVibration().then(() => {
        // Step 2: Then run the rest of the animation
        Animated.sequence([
          // Scale first (contract glow scales back to normal size)
          Animated.timing(contractGlowScale, {
            toValue: 1,
            duration: 400,
            useNativeDriver: true,
          }),
          // Opacity changes in parallel (after scaling is done)
          Animated.parallel([
            Animated.timing(restGlowOpacity, {
              toValue: 1,
              duration: 250,
              useNativeDriver: true,
            }),
            Animated.timing(contractGlowOpacity, {
              toValue: 0,
              duration: 250,
              useNativeDriver: true,
            }),
          ]),
        ]).start();
      });
    }
  }, [isContractState]);

  // Handle exercise glow animations
  useEffect(() => {
    // Animate glow opacity based on selected exercise
    Animated.parallel([
      Animated.timing(shortHoldGlowOpacity, {
        toValue: selectedExerciseIndex === 0 ? 1 : 0,
        duration: 100,
        useNativeDriver: false,
      }),
      Animated.timing(restGlowExerciseOpacity, {
        toValue: selectedExerciseIndex === 1 ? 1 : 0,
        duration: 100,
        useNativeDriver: false,
      }),
      Animated.timing(trembleGlowOpacity, {
        toValue: selectedExerciseIndex === 2 ? 1 : 0,
        duration: 100,
        useNativeDriver: false,
      }),
      Animated.timing(rest2GlowOpacity, {
        toValue: selectedExerciseIndex === 3 ? 1 : 0,
        duration: 100,
        useNativeDriver: false,
      }),
      Animated.timing(longHoldGlowOpacity, {
        toValue: selectedExerciseIndex === 4 ? 1 : 0,
        duration: 100,
        useNativeDriver: false,
      }),
      Animated.timing(rest3GlowOpacity, {
        toValue: selectedExerciseIndex === 5 ? 1 : 0,
        duration: 100,
        useNativeDriver: false,
      }),
      Animated.timing(shorthold2GlowOpacity, {
        toValue: selectedExerciseIndex === 6 ? 1 : 0,
        duration: 100,
        useNativeDriver: false,
      }),
    ]).start();
  }, [selectedExerciseIndex]);

  // Handle preparation screen countdown
  useEffect(() => {
    if (showPrepScreen && prepCountdown > 0) {
      const countdownInterval = setInterval(() => {
        setPrepCountdown(prev => {
          if (prev <= 1) {
            // Countdown finished, hide prep screen and start exercise countdown
            prepScreenOpacity.setValue(0);
            setShowPrepScreen(false);
            // Start exercise countdown
            const currentExercise = exerciseTypes[selectedExerciseIndex];
            const duration = adjustedDurations[currentExercise.id as keyof typeof adjustedDurations]; // Keep in seconds
            setExerciseCountdown(duration); // Store in seconds (24, 5, etc.)
            setExerciseStartTime(Date.now()); // Set start time for real-time tracking
            setPausedTime(0); // Reset paused time
            setIsExerciseActive(true);
            
            // Start in relax state and enable automatic cycling for Short Hold, Tremble, and Long Hold exercises
            setIsContractState(false); // Always start in relax state
            if (currentExercise.id === 'shorthold' || currentExercise.id === 'shorthold2' || currentExercise.id === 'tremble' || currentExercise.id === 'longhold') {
              setIsAutomaticContractMode(true);
            } else {
              setIsAutomaticContractMode(false);
            }
            
            // Start circular progress animation
            if (circularProgressRef.current) {
              circularProgressRef.current.animate(100, duration * 1000);
            }
            
            // Set prep screen completion flag and clear it after 100ms
            setJustCompletedPrepScreen(true);
            setTimeout(() => setJustCompletedPrepScreen(false), 200);
            
            return 0;
          }
          return prev - 1;
        });
      }, 1000);

      return () => clearInterval(countdownInterval);
    }
  }, [showPrepScreen, prepCountdown, selectedExerciseIndex]);

  // Handle exercise countdown using real time
  useEffect(() => {
    if (isExerciseActive && exerciseStartTime > 0 && !isPaused) {
      const countdownInterval = setInterval(() => {
        const now = Date.now();
        const elapsed = (now - exerciseStartTime - pausedTime) / 1000; // Convert to seconds
        const currentExercise = exerciseTypes[selectedExerciseIndex];
        const totalDuration = adjustedDurations[currentExercise.id as keyof typeof adjustedDurations];
        const remaining = Math.max(0, totalDuration - elapsed);
        
        setExerciseCountdown(Math.ceil(remaining));
        
        if (remaining <= 0) {
          // Exercise countdown finished - immediately reset to relax state
          setIsContractState(false);
          setIsAutomaticContractMode(false);
          
          if (selectedExerciseIndex < exerciseTypes.length - 1) {
            // Auto-advance to next exercise (except for last item)
            const newIndex = selectedExerciseIndex + 1;
            const nextExercise = exerciseTypes[newIndex];
            const nextDuration = adjustedDurations[nextExercise.id as keyof typeof adjustedDurations];
            
            // Set scrolling state for auto-advance
            setIsScrolling(true);
            setSelectedExerciseIndex(newIndex);
            if (flatListRef.current) {
              flatListRef.current.scrollToIndex({ index: newIndex, animated: true });
            }
            
            // Reset time tracking for new exercise
            setExerciseStartTime(Date.now());
            setPausedTime(0);
            setExerciseCountdown(nextDuration);
            
            // Configure automatic mode for next exercise (state already reset above)
            if (nextExercise.id === 'shorthold' || nextExercise.id === 'shorthold2' || nextExercise.id === 'tremble' || nextExercise.id === 'longhold') {
              setIsAutomaticContractMode(true);
            }
            
            // Reset and restart circular progress animation
            if (circularProgressRef.current) {
              circularProgressRef.current.reAnimate(0, 100, nextDuration * 1000);
            }
            
            // Reset scrolling state after animation
            setTimeout(() => {
              setIsScrolling(false);
            }, 400);
          } else {
            // Last exercise finished, stop countdown (state already reset above)
            setIsExerciseActive(false);
            setExerciseCountdown(0);
            
            // Show session complete screen with slide-in animation
            setShowSessionCompleteScreen(true);
            
            // Increment workout count for today when session is completed
            (async () => {
              try {
                const today = storageService.getTodayDateString();
                await storageService.incrementWorkoutCount(today);
                console.log('Workout count incremented for:', today);
                
                // Award phase points with diminishing returns logic
                const todayWorkoutCount = await storageService.getWorkoutCount(today);
                let pointsToAward: number;
                if (todayWorkoutCount <= 2) {
                  pointsToAward = 2; // First and second workout: 2 points each
                } else {
                  pointsToAward = 1; // Third workout and beyond: 1 point each
                }
                
                const phaseResult = await storageService.addPhasePoints(pointsToAward);
                console.log(`🎯 Awarded ${pointsToAward} phase points (workout ${todayWorkoutCount} today). Current phase: ${phaseResult.newPhase}`);
                
                // Invalidate weeks cache so workout screen will refresh with new data
                await storageService.invalidateWeeksCache();
                console.log('Weeks cache invalidated for fresh data');
                
                // Emit workout completion event for real-time UI updates
                emitWorkoutCompleted(today);
                console.log('Workout completion event emitted for:', today);

                // Track workout completion conversion event
                trackEvent('Conversion', {
                  'Conversion Type': 'Workout Completed',
                  date: today,
                  workout_count: todayWorkoutCount
                });

                // TODO: Add email-based sync after workout completion
              } catch (error) {
                console.error('Error updating workout data:', error);
              }
            })();
            
            Animated.timing(sessionCompleteSlideX, {
              toValue: 0,
              duration: 400,
              useNativeDriver: true,
            }).start();
          }
        }
      }, 100); // Check every 100ms for smooth updates

      return () => clearInterval(countdownInterval);
    }
  }, [isExerciseActive, exerciseStartTime, pausedTime, selectedExerciseIndex, isPaused]);

  // Handle automatic contract/relax state cycling for Short Hold, Tremble, and Long Hold exercises
  useEffect(() => {
    if (isAutomaticContractMode && isExerciseActive && exerciseStartTime > 0 && !isPaused && !showPrepScreen) {
      const stateToggleInterval = setInterval(() => {
        const now = Date.now();
        const elapsed = (now - exerciseStartTime - pausedTime) / 1000; // Convert to seconds
        
        // Get current exercise to determine cycle pattern
        const currentExercise = exerciseTypes[selectedExerciseIndex];
        
        let shouldBeContract;
        if (currentExercise.id === 'longhold') {
          // Long Hold: 6s contract, 3s relax (9s cycle)
          const cycleTime = elapsed % 9; // Position within 9-second cycle
          shouldBeContract = cycleTime < 6; // First 6 seconds = contract, last 3 = relax
        } else {
          // Symmetric patterns for other exercises
          const cycleInterval = currentExercise.id === 'tremble' ? 1 : 3; // 1s for Tremble, 3s for Short Hold
          const segmentIndex = Math.floor(elapsed / cycleInterval);
          // Even segments (0, 2, 4, 6...) = contract, odd segments (1, 3, 5, 7...) = relax
          shouldBeContract = segmentIndex % 2 === 0;
        }
        
        if (shouldBeContract !== isContractState) {
          setIsContractState(shouldBeContract);
        }
      }, 100); // Check every 100ms for smooth state transitions

      return () => clearInterval(stateToggleInterval);
    }
  }, [isAutomaticContractMode, isExerciseActive, exerciseStartTime, pausedTime, isPaused, isContractState, showPrepScreen]);


  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      {/* Close button */}
      <TouchableOpacity 
        style={styles.closeButton}
        onPress={handleClose}
      >
        <Ionicons name="close" size={36} color="#E5E5E5" />
      </TouchableOpacity>

      {/* Main content */}
      <View style={styles.mainContent}>
        {/* Contract glow image (bottom layer) */}
        <Animated.Image 
          source={require('../assets/icons/GlowInCenterSessionContract.png')} 
          style={[
            styles.contractGlowImage,
            {
              opacity: contractGlowOpacity,
              transform: [
                { scale: contractGlowScale },
                { scale: contractGlowVibrationScale },
                { translateX: contractGlowVibrationPosition.x },
                { translateY: contractGlowVibrationPosition.y }
              ]
            }
          ]} 
        />
        
        {/* Rest glow image (second layer) */}
        <Animated.Image 
          source={require('../assets/icons/GlowInCenterSessionRest.png')} 
          style={[
            styles.restGlowImage,
            {
              opacity: restGlowOpacity
            }
          ]} 
        />
        
        {/* Circle background (second layer) */}
        <View style={styles.circleBackground} />
        
        {/* Glow image (third layer) */}
        <Image source={require('../assets/icons/GlowInCenterSession.png')} style={styles.glowImage} />
        
        {/* Circle stroke with tick (fourth layer) */}
        <View style={styles.circleStroke}>
          <View style={styles.tickMark} />
        </View>
        
        {/* Animated progress circle (fifth layer) */}
        <AnimatedCircularProgress
          ref={circularProgressRef}
          size={253.5}
          width={6}
          fill={0}
          tintColor="#E5E5E5"
          backgroundColor="transparent"
          rotation={180.2}
          padding={10}
          style={styles.animatedProgress}
          easing={Easing.linear}
          renderCap={({ center }) => 
            <Circle cx={center.x} cy={center.y} r={6} fill="#E5E5E5" />
          }
        />
        
        {/* Text container (top layer) */}
        <View style={styles.textContainer}>
          {showPrepScreen ? (
            <Text style={styles.prepCountdownNumber}>{prepCountdown}</Text>
          ) : (
            <>
              <Text style={styles.number}>{exerciseCountdown}</Text>
              <Text style={styles.instructionText}>
                {(showPrepScreen || justCompletedPrepScreen || isContractState) 
                  ? "Contract & hold" 
                  : "Relax"}
              </Text>
            </>
          )}
        </View>
      </View>

      {/* Exercise Type Selector */}
      <View style={styles.exerciseTypeContainer}>
        {/* Left Arrow */}
        <TouchableOpacity
          onPress={() => handleExerciseSwipe('left')}
          disabled={selectedExerciseIndex === 0}
          style={[styles.exerciseArrow, styles.exerciseArrowLeft]}
        >
          <Ionicons name="chevron-back" size={40} color={selectedExerciseIndex === 0 ? '#191E28' : '#E5E5E5'} />
        </TouchableOpacity>
        
        {/* Exercise Types FlatList */}
        <FlatList
          ref={flatListRef}
          data={exerciseTypes}
          renderItem={renderExerciseItem}
          keyExtractor={(item) => item.id}
          horizontal={true}
          scrollEnabled={false}
          showsHorizontalScrollIndicator={false}
          style={styles.exerciseFlatList}
          contentContainerStyle={styles.exerciseListContent}
          decelerationRate="fast"
          snapToInterval={EXERCISE_ITEM_WIDTH}
          snapToAlignment="center"
          initialScrollIndex={0}
          getItemLayout={(data, index) => ({
            length: EXERCISE_ITEM_WIDTH,
            offset: EXERCISE_ITEM_WIDTH * index,
            index,
          })}
        />
        
        {/* Right Arrow */}
        <TouchableOpacity
          onPress={() => handleExerciseSwipe('right')}
          disabled={selectedExerciseIndex === exerciseTypes.length - 1}
          style={[styles.exerciseArrow, styles.exerciseArrowRight]}
        >
          <Ionicons name="chevron-forward" size={40} color={selectedExerciseIndex === exerciseTypes.length - 1 ? '#191E28' : '#E5E5E5'} />
        </TouchableOpacity>
      </View>

      {/* Pause button */}
      <TouchableOpacity 
        style={[styles.pauseButton, isPaused && styles.pauseButtonResumeWrapper]}
        onPress={togglePause}
      >
        {isPaused ? (
          <LinearGradient
            colors={['#CC0000', '#840002']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.pauseButtonGradient}
          >
            <Text style={styles.playIcon}>▶</Text>
            <Text style={styles.pauseText}>Resume</Text>
          </LinearGradient>
        ) : (
          <>
            <PauseSessionIcon width={12} height={12} />
            <Text style={styles.pauseText}>Pause</Text>
          </>
        )}
      </TouchableOpacity>

      {/* Preparation Screen Overlay */}
      {showPrepScreen && (
        <Animated.View style={[
          styles.prepScreenOverlay,
          { opacity: prepScreenOpacity }
        ]}>
          <View style={styles.prepScreenContent}>
            <Text style={styles.prepScreenTitle}>Prepare for</Text>
            <Text style={styles.prepScreenExercise}>
              {exerciseTypes[selectedExerciseIndex].name}
            </Text>
          </View>
        </Animated.View>
      )}
      
      {/* Session Complete Screen Overlay */}
      {showSessionCompleteScreen && (
        <Animated.View style={[
          styles.sessionCompleteOverlay,
          { 
            transform: [{ translateX: sessionCompleteSlideX }]
          }
        ]}>
          {/* Background image layer */}
          <Image 
            source={SessionEndManPicture} 
            style={styles.sessionCompleteBackgroundImage}
            contentFit="contain"
          />
          {/* Text content layer */}
          <View style={styles.sessionCompleteContent}>
            {/* Session Progress Display */}
            <View style={styles.sessionProgressContainer}>
              <View style={styles.ellipseContainer}>
                {/* Background glow - behind ellipse */}
                <Image 
                  source={SessionCompleteBackgroundGlow} 
                  style={styles.sessionProgressBackgroundGlow}
                  contentFit="contain"
                />
                
                <SessionEllipse 
                  width={112} 
                  height={92} 
                  style={styles.ellipseSvg} 
                />
                
                {/* Session status images */}
                <Image 
                  source={sessionStatusImages['1']}
                  style={[
                    styles.sessionFillImage1,
                    { opacity: getTodaySessionCount() === 1 ? 1 : 0 }
                  ]}
                  contentFit="contain"
                  transition={0}
                />
                
                <Image 
                  source={sessionStatusImages['2']}
                  style={[
                    styles.sessionFillImage2,
                    { opacity: getTodaySessionCount() === 2 ? 1 : 0 }
                  ]}
                  contentFit="contain"
                  transition={0}
                />
                
                <Image 
                  source={sessionStatusImages['3']}
                  style={[
                    styles.sessionFillImage2,
                    { opacity: getTodaySessionCount() >= 3 ? 1 : 0 }
                  ]}
                  contentFit="contain"
                  transition={0}
                />
                
                <Text style={styles.sessionCounterText}>
                  {getTodaySessionCount()}/2
                </Text>
              </View>
            </View>
            
            <Text style={styles.sessionCompleteTitle}>Session Complete!</Text>
            <Text style={styles.sessionCompleteDescription}>
              Complete at least one more workout in a few hours to finish your training day
            </Text>
            
            {/* Rate Workout Card */}
            <View style={styles.sessionCompleteCard}>
              <LinearGradient
                colors={['#101625', '#0F1826', '#040509']}
                style={styles.sessionCompleteCardGradient}
                start={{ x: 0.3, y: 0 }}
                end={{ x: 0.7, y: 1 }}
              />
              <View style={styles.sessionCompleteCardContent}>
                <Text style={styles.sessionCompleteCardTitle}>Rate Workout Session</Text>
                <View style={styles.sessionCompleteStarsContainer}>
                  {[1, 2, 3, 4, 5].map((rating) => (
                    <TouchableOpacity 
                      key={rating} 
                      onPress={() => setSessionRating(rating)}
                      activeOpacity={1}
                    >
                      <SessionCompleteRateStar 
                        width={40} 
                        height={40} 
                        color={sessionRating >= rating ? '#DDA800' : '#3F444D'}
                      />
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            </View>
            
            {/* Continue Button */}
            {sessionRating > 0 ? (
              <TouchableOpacity style={styles.sessionContinueButtonActive} onPress={handleContinuePress}>
                <LinearGradient
                  colors={['#CC0000', '#840002']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.sessionContinueButtonGradient}
                >
                  <Text style={styles.sessionContinueButtonText}>Continue</Text>
                </LinearGradient>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity style={styles.sessionContinueButton} disabled={true}>
                <Text style={styles.sessionContinueButtonText}>Continue</Text>
              </TouchableOpacity>
            )}
          </View>
        </Animated.View>
      )}
      
      {/* Difficulty Rate Screen Overlay */}
      {showDifficultyRateScreen && (
        <Animated.View style={[
          styles.difficultyRateOverlay,
          { 
            transform: [{ translateX: difficultyRateSlideX }]
          }
        ]}>
          <View style={styles.difficultyRateContent}>
            <Text style={styles.difficultyRateTitle}>Rate the Difficulty of the{'\n'}Workout Session</Text>
            
            <View style={styles.difficultyButtonsContainer}>
              {/* Too easy button */}
              <TouchableOpacity 
                style={styles.difficultyButton}
                onPress={() => setDifficultyRating(1)}
                activeOpacity={1}
              >
                <LinearGradient
                  colors={difficultyRating === 1 ? ['#CC0000', '#840002'] : ['#101625', '#0F1826', '#040509']}
                  start={difficultyRating === 1 ? { x: 0, y: 0 } : { x: 0.3, y: 0 }}
                  end={difficultyRating === 1 ? { x: 1, y: 0 } : { x: 0.7, y: 1 }}
                  style={[styles.difficultyButtonGradient, { opacity: difficultyRating === 1 ? 1 : 0.8 }]}
                />
                <View style={styles.difficultyButtonContent}>
                  <Text style={styles.difficultyButtonEmoji}>👶</Text>
                  <Text style={styles.difficultyButtonText}>Too easy</Text>
                </View>
              </TouchableOpacity>

              {/* Just fine button */}
              <TouchableOpacity 
                style={styles.difficultyButton}
                onPress={() => setDifficultyRating(2)}
                activeOpacity={1}
              >
                <LinearGradient
                  colors={difficultyRating === 2 ? ['#CC0000', '#840002'] : ['#101625', '#0F1826', '#040509']}
                  start={difficultyRating === 2 ? { x: 0, y: 0 } : { x: 0.3, y: 0 }}
                  end={difficultyRating === 2 ? { x: 1, y: 0 } : { x: 0.7, y: 1 }}
                  style={[styles.difficultyButtonGradient, { opacity: difficultyRating === 2 ? 1 : 0.8 }]}
                />
                <View style={styles.difficultyButtonContent}>
                  <Text style={styles.difficultyButtonEmoji}>👌</Text>
                  <Text style={styles.difficultyButtonText}>Just fine</Text>
                </View>
              </TouchableOpacity>

              {/* Too hard button */}
              <TouchableOpacity 
                style={styles.difficultyButton}
                onPress={() => setDifficultyRating(3)}
                activeOpacity={1}
              >
                <LinearGradient
                  colors={difficultyRating === 3 ? ['#CC0000', '#840002'] : ['#101625', '#0F1826', '#040509']}
                  start={difficultyRating === 3 ? { x: 0, y: 0 } : { x: 0.3, y: 0 }}
                  end={difficultyRating === 3 ? { x: 1, y: 0 } : { x: 0.7, y: 1 }}
                  style={[styles.difficultyButtonGradient, { opacity: difficultyRating === 3 ? 1 : 0.8 }]}
                />
                <View style={styles.difficultyButtonContent}>
                  <Text style={styles.difficultyButtonEmoji}>🥵</Text>
                  <Text style={styles.difficultyButtonText}>Too hard</Text>
                </View>
              </TouchableOpacity>
            </View>
            
            {/* Continue Button */}
            {difficultyRating > 0 ? (
              <TouchableOpacity style={styles.difficultyContinueButtonActive} onPress={handleDifficultyContinuePress}>
                <LinearGradient
                  colors={['#CC0000', '#840002']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.difficultyContinueButtonGradient}
                >
                  <Text style={styles.difficultyContinueButtonText}>Continue</Text>
                </LinearGradient>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity style={styles.difficultyContinueButton} disabled={true}>
                <Text style={styles.difficultyContinueButtonText}>Continue</Text>
              </TouchableOpacity>
            )}
          </View>
        </Animated.View>
      )}
    </View>
  );
}

const exerciseTypeContainerMarginTop = isSmallScreen ? -20 : 15;
const exerciseTypeContainerMarginBottom = isSmallScreen ? -20 : -6;
const mainContentMarginTop = isSmallScreen ? 220 : 165+127.5;
const closeButtonTop = isSmallScreen ? 40 : 70;
const sessionCompleteBackgroundImageTop = isSmallScreen ? -180 : -200;
const sessionCompleteCardMarginTop = isSmallScreen ? 20 : 30;
const sessionContinueButtonMarginTop = isSmallScreen ? 20 : 35;
const sessionContinueButtonMarginBottom = isSmallScreen ? 30 : 0;
const prepScreenTitleMarginTop = isSmallScreen ? 40 : 0;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#030915',
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeButton: {
    position: 'absolute',
    top: closeButtonTop,
    right: 20,
    zIndex: 10,
    padding: 10,
  },
  mainContent: {
    alignItems: 'center',
    paddingBottom: 200,
    marginTop: mainContentMarginTop,
    marginBottom: -125.5,
    zIndex: 6, // Above prep screen to show circle, glow, stroke
  },
  number: {
    fontSize: 70,
    fontWeight: '700',
    color: '#E5E5E5',
  },
  prepCountdownNumber: {
    fontSize: 130, // Same size as regular number for now
    fontWeight: '700',
    color: '#E5E5E5',
    // User will customize this styling later
  },
  instructionText: {
    fontSize: 18,
    color: '#E5E5E5',
    fontWeight: '700',
    paddingBottom: 15,
  },
  pauseButton: {
    position: 'relative',
    backgroundColor: '#1F2632',
    width: width - 60,
    height: 60,
    borderRadius: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    marginBottom: 124,
  },
  pauseButtonResumeWrapper: {
    backgroundColor: 'transparent', // Remove gray background when resume mode
    padding: 0,
  },
  pauseButtonGradient: {
    width: '100%',
    height: '100%',
    borderRadius: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  circleBackground: {
    position: 'absolute',
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: '#0D1320',
    opacity: 0.35,
  },
  textContainer: {
    width: 200,
    height: 200,
    justifyContent: 'center',
    alignItems: 'center',
  },
  glowImage: {
    position: 'absolute',
    width: 400,
    height: 400,
    bottom: 100,
  },
  restGlowImage: {
    position: 'absolute',
    width: 350,
    height: 350,
    bottom: 125,
  },
  contractGlowImage: {
    position: 'absolute',
    width: 310,
    height: 310,
    bottom: 145,  //92.5 ideal for 415 415
  },
  circleStroke: {
    position: 'absolute',
    width: 240,
    height: 240,
    borderRadius: 200,
    borderWidth: 3,
    borderColor: '#282B32',
    alignItems: 'center',
    justifyContent: 'flex-end',
    bottom: 180,
  },
  tickMark: {
    width: 4,
    height: 16,
    backgroundColor: '#E5E5E5',
    position: 'absolute',
    bottom: -10,
  },
  animatedProgress: {
    position: 'absolute',
    bottom: 168.5,
  },
  playIcon: {
    fontSize: 18,
    color: '#E5E5E5',
  },
  pauseText: {
    fontSize: 20,
    color: '#E5E5E5',
    fontWeight: '600',
  },
  // Exercise Type Selector Styles
  exerciseTypeContainer: {
    position: 'relative',
    width: width,
    height: 200,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: exerciseTypeContainerMarginTop,
    marginBottom: exerciseTypeContainerMarginBottom,
  },
  exerciseFlatList: {
    flex: 1,
    maxWidth: 270, // CONFIGURABLE: Container width (accounts for arrows)
    top: 2,
  },
  exerciseListContent: {
    paddingLeft: 90,
    paddingRight: 90, // CONFIGURABLE: Centers the selected item
  },
  exerciseItem: {
    width: EXERCISE_ITEM_WIDTH, // CONFIGURABLE: Item width (defined at top of file)
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 0, // CONFIGURABLE: Vertical padding within items
    height: 200,
  },
  activeExerciseItem: {
    // Scale removed - no transformation needed
  },
  exerciseText: {
    fontSize: 15,
    fontWeight: '500',
    marginTop: 13, // CONFIGURABLE: Space between icon and text
    // Color is now handled dynamically in renderExerciseItem
  },
  exerciseGlow: {
    position: 'absolute',
    height: 200,
    width: 200,
    // User will adjust positioning as needed
  },
  exerciseArrow: {
    padding: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
  exerciseArrowLeft: {
    position: 'absolute',
    left: 21,
    zIndex: 4, // Below prep screen so not clickable during preparation
  },
  exerciseArrowRight: {
    position: 'absolute',
    right: 21,
    zIndex: 4, // Below prep screen so not clickable during preparation
  },
  // Preparation Screen Styles
  prepScreenOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.7)', // 65% opacity black
    zIndex: 5, // Below close button but above other elements
    justifyContent: 'center',
    alignItems: 'center',
  },
  prepScreenContent: {
    alignItems: 'center',
  },
  prepScreenTitle: {
    fontSize: 18,
    color: '#E5E5E5',
    fontWeight: '400',
    marginBottom: 7,
    marginTop: prepScreenTitleMarginTop,
    bottom: 290,
  },
  prepScreenExercise: {
    fontSize: 34,
    color: '#E5E5E5',
    fontWeight: '500',
    bottom: 290,
  },
  // Session Complete Screen Styles
  sessionCompleteOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#030915', // Black background
    zIndex: 10, // Above everything including close button
    justifyContent: 'center',
    alignItems: 'center',
  },
  sessionCompleteContent: {
    alignItems: 'center',
    marginBottom: 40,
  },
  sessionCompleteTitle: {
    fontSize: 22.5,
    fontWeight: '500',
    color: '#E5E5E5',
  },
  sessionCompleteDescription: {
    fontSize: 17,
    fontWeight: '400',
    color: '#9CA3AF',
    textAlign: 'center',
    marginTop: 10,
    paddingHorizontal: 30,
    lineHeight: 22,
  },
  sessionCompleteCard: {
    width: width - 60,
    marginTop: sessionCompleteCardMarginTop,
    borderRadius: 16,
    elevation: 2,
    height: 140,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    overflow: 'hidden',
  },
  sessionCompleteCardGradient: {
    opacity: 0.8,
    padding: 0,
    height: 200,
  },
  sessionCompleteCardContent: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sessionCompleteCardTitle: {
    fontSize: 18,
    fontWeight: '500',
    color: '#E5E5E5',
    textAlign: 'center',
    marginBottom: 20,
    top: -3,
  },
  sessionCompleteStarsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 15,
  },
  sessionCompleteBackgroundImage: {
    position: 'absolute',
    top: sessionCompleteBackgroundImageTop, // Extend above safe area
    left: 0,
    right: 0,
    width: '100%', // Full screen height + safe area extension
    height: '100%',
  },
  // Session Progress Styles (copied from workout screen)
  sessionProgressContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 0,
  },
  ellipseContainer: {
    marginTop: 285,
    width: 112,
    height: 112,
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
    width: 132,
    height: 132,
    top: -16.8,
    left: -10,
    zIndex: 1,
  },
  sessionFillImage2: {
    position: 'absolute',
    width: 132,
    height: 132,
    top: -16.8,
    left: -10,
    zIndex: 1,
  },
  sessionCounterText: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#FFFFFF',
    paddingBottom: 5,
  },
  sessionProgressBackgroundGlow: {
    position: 'absolute',
    width: 300,
    height: 300,
    top: -100,
    left: -100,
    zIndex: 0,
    opacity: 1,
  },
  sessionContinueButton: {
    backgroundColor: '#282B32',
    width: width - 60,
    height: 60,
    borderRadius: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    marginTop: sessionContinueButtonMarginTop,
    marginBottom: sessionContinueButtonMarginBottom,
    opacity: 0.5,
  },
  sessionContinueButtonText: {
    fontSize: 20,
    color: '#E5E5E5',
    fontWeight: '600',
  },
  sessionContinueButtonActive: {
    width: width - 60,
    height: 60,
    borderRadius: 20,
    marginTop: sessionContinueButtonMarginTop,
    marginBottom: sessionContinueButtonMarginBottom,
    overflow: 'hidden',
  },
  sessionContinueButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 60,
    gap: 12,
  },
  // Difficulty Rate Screen Styles
  difficultyRateOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#030915', // Dark blue background
    zIndex: 12, // Above session complete screen
    justifyContent: 'center',
    alignItems: 'center',
  },
  difficultyRateContent: {
    alignItems: 'center',
    paddingHorizontal: 30,
  },
  difficultyRateTitle: {
    fontSize: 27.5,
    fontWeight: '500',
    color: '#E5E5E5',
    textAlign: 'center',
    lineHeight: 40,
  },
  difficultyButtonsContainer: {
    marginTop: 40,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
  },
  difficultyButton: {
    borderRadius: 20,
    width: 96,
    height: 95,
    position: 'relative',
  },
  difficultyButtonGradient: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 20,
  },
  difficultyButtonContent: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
  },
  difficultyButtonEmoji: {
    paddingTop: 10,
    marginBottom: 5,
    fontSize: 40,
    textAlign: 'center',
  },
  difficultyButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#E5E5E5',
    textAlign: 'center',
    paddingBottom: 10,
  },
  difficultyContinueButton: {
    backgroundColor: '#282B32',
    width: width - 60,
    height: 60,
    borderRadius: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 50,
    opacity: 0.5,
  },
  difficultyContinueButtonText: {
    fontSize: 20,
    color: '#E5E5E5',
    fontWeight: '600',
  },
  difficultyContinueButtonActive: {
    width: width - 60,
    height: 60,
    borderRadius: 20,
    marginTop: 50,
    overflow: 'hidden',
  },
  difficultyContinueButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 60,
  },
});