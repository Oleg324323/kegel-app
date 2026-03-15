import React, { useState, useRef, useEffect } from 'react';
import { 
  View, 
  Text,
  StyleSheet,
  TouchableOpacity,
  TouchableWithoutFeedback,
  Animated,
  Dimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Video, { VideoRef } from 'react-native-video';
import * as Progress from 'react-native-progress';
import { storageService } from '../../services/storageService';
import VolumeOn from '../../assets/icons/VolumeOn';
import VolumeOff from '../../assets/icons/VolumeOff';
import { Colors } from '../../styles/theme';

const { width, height } = Dimensions.get('window');
const isSmallScreen = height < 700; // iPhone SE is 667pt

const videoSources = [
  require('../../assets/videos/tutorial_1_1.mov'),
  require('../../assets/videos/tutorial_1_2.mov'),
  require('../../assets/videos/tutorial_1_3.mov'),
  require('../../assets/videos/tutorial_1_4.mov'),
  require('../../assets/videos/tutorial_1_5.mov'),
  require('../../assets/videos/tutorial_1_6.mov'),
  require('../../assets/videos/tutorial_1_7.mov'),
];

export default function Tutorial1Screen() {
  const router = useRouter();
  const [isMuted, setIsMuted] = useState(false);
  const [currentVideoIndex, setCurrentVideoIndex] = useState(0);
  const [videoDurations, setVideoDurations] = useState<number[]>([0, 0, 0, 0, 0, 0, 0]); // Store video durations in seconds
  const [isPaused, setIsPaused] = useState(false); // Track pause state
  const [isTransitioning, setIsTransitioning] = useState(false); // Track video transitions to prevent white flash
  const videoRefs = useRef<(VideoRef | null)[]>([]);
  
  // Single animated value for current video progress (Instagram Stories pattern)
  const progressAnim = useRef(new Animated.Value(0)).current;
  const pausedProgress = useRef(0); // Store progress when paused
  const currentAnimationRef = useRef<Animated.CompositeAnimation | null>(null);
  
  // Track completed videos
  const [completedVideos, setCompletedVideos] = useState<boolean[]>([false, false, false, false, false, false, false]);

  // Skip warning popup state and animation
  const [showSkipWarning, setShowSkipWarning] = useState(false);
  const popupTranslateY = useRef(new Animated.Value(-100)).current;
  const popupOpacity = useRef(new Animated.Value(0)).current;
  const popupAnimationInProgress = useRef(false);
  const popupTimeoutRef = useRef<number | null>(null);

  const handleClose = () => {

    router.back();
  };

  const handleMuteToggle = () => {
    setIsMuted(!isMuted);
  };

  const handleClinicalStudies = () => {
    router.push('/onboarding/clinical_studies');
  };

  // Show skip warning popup with animation
  const showSkipWarningPopup = () => {
    // Prevent multiple simultaneous animations
    if (popupAnimationInProgress.current) {
      return;
    }

    // Clear any pending timeout
    if (popupTimeoutRef.current) {
      clearTimeout(popupTimeoutRef.current);
    }

    // Mark animation as in progress
    popupAnimationInProgress.current = true;

    setShowSkipWarning(true);
    popupTranslateY.setValue(-100);
    popupOpacity.setValue(0);

    // Slide down + fade in
    Animated.parallel([
      Animated.timing(popupTranslateY, {
        toValue: 20,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.timing(popupOpacity, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start(() => {
      // Wait 2 seconds, then slide up + fade out
      popupTimeoutRef.current = setTimeout(() => {
        Animated.parallel([
          Animated.timing(popupTranslateY, {
            toValue: -100,
            duration: 300,
            useNativeDriver: true,
          }),
          Animated.timing(popupOpacity, {
            toValue: 0,
            duration: 300,
            useNativeDriver: true,
          }),
        ]).start(() => {
          setShowSkipWarning(false);
          // Mark animation as complete
          popupAnimationInProgress.current = false;
          popupTimeoutRef.current = null;
        });
      }, 2000);
    });
  };

  // Handle left tap (go back)
  const handleLeftTap = () => {
    if (currentVideoIndex > 0) {
      const prevIndex = currentVideoIndex - 1;

      // Stop current animation immediately
      if (currentAnimationRef.current) {
        currentAnimationRef.current.stop();
      }

      // Reset progress immediately
      progressAnim.setValue(0);
      pausedProgress.current = 0;

      // Update video index
      setCurrentVideoIndex(prevIndex);

      // Seek and animate
      if (videoRefs.current[prevIndex]) {
        videoRefs.current[prevIndex].seek(0);
        if (videoDurations[prevIndex] > 0) {
          runProgressAnimation(videoDurations[prevIndex]);
        }
      }
    }
  };

  // Handle right tap (go forward or show warning)
  const handleRightTap = () => {
    const nextIndex = currentVideoIndex + 1;

    // Check if next video exists
    if (nextIndex >= videoSources.length) {
      return; // Already at last video
    }

    // Check if current video is completed
    if (completedVideos[currentVideoIndex]) {
      // Stop current animation immediately
      if (currentAnimationRef.current) {
        currentAnimationRef.current.stop();
      }

      // Reset progress immediately
      progressAnim.setValue(0);
      pausedProgress.current = 0;

      // Update video index
      setCurrentVideoIndex(nextIndex);

      // Seek and animate
      if (videoRefs.current[nextIndex]) {
        videoRefs.current[nextIndex].seek(0);
        if (videoDurations[nextIndex] > 0) {
          runProgressAnimation(videoDurations[nextIndex]);
        }
      }
    } else {
      // Show skip warning
      showSkipWarningPopup();
    }
  };

  // Calculate progress bar width based on video index (Instagram Stories pattern)
  const getProgressBarWidth = (videoIndex: number) => {
    if (completedVideos[videoIndex] && videoIndex < currentVideoIndex) {
      // Completed videos BEFORE current video show 100%
      return '100%';
    } else if (currentVideoIndex === videoIndex && !isTransitioning) {
      // Current video shows animated progress (only when not transitioning)
      return progressAnim.interpolate({
        inputRange: [0, 1],
        outputRange: ['0%', '100%'],
      });
    } else {
      // Future videos or transitioning videos show 0%
      return '0%';
    }
  };

  // Move to next video with proper control
  const moveToNextVideo = (nextIndex: number) => {
    // Start transition to prevent white flash
    setIsTransitioning(true);
    
    // Mark current video as completed
    setCompletedVideos(prev => {
      const newCompleted = [...prev];
      newCompleted[currentVideoIndex] = true;
      return newCompleted;
    });

    // Move to next video
    setCurrentVideoIndex(nextIndex);
    
    // Reset progress and end transition in next tick
    setTimeout(() => {
      progressAnim.setValue(0);
      pausedProgress.current = 0;
      setIsTransitioning(false); // End transition, allow progress animation
      
      // Start the next video
      if (videoRefs.current[nextIndex]) {
        videoRefs.current[nextIndex].seek(0);
        if (videoDurations[nextIndex] > 0) {
          runProgressAnimation(videoDurations[nextIndex]);
        }
      }
    }, 0);
  };

  const handlePauseIn = () => {
    // Stop animation and store current progress
    if (currentAnimationRef.current) {
      currentAnimationRef.current.stop();
      // Store current progress value
      progressAnim.stopAnimation((value) => {
        pausedProgress.current = value;
      });
    }
    setIsPaused(true);
  };

  const handlePauseOut = () => {
    setIsPaused(false);
    
    // Resume animation from stored progress
    if (videoDurations[currentVideoIndex] > 0) {
      runProgressAnimation(videoDurations[currentVideoIndex]);
    }
  };

  const handleVideoEnd = async (videoIndex: number) => {
    // Only handle end event for currently active video
    if (videoIndex !== currentVideoIndex) return;
    
    // Stop current animation immediately
    if (currentAnimationRef.current) {
      currentAnimationRef.current.stop();
    }
    
    // Move to next video
    const nextIndex = videoIndex + 1;
    if (nextIndex < videoSources.length) {
      moveToNextVideo(nextIndex);
    } else {
      // All videos completed, mark final video as completed
      setCompletedVideos(prev => {
        const newCompleted = [...prev];
        newCompleted[currentVideoIndex] = true;
        return newCompleted;
      });
      // Mark tutorial as completed using centralized storage service
      await storageService.setTutorialCompleted(1, true);
      // All videos finished
      router.back();
    }
  };

  const handleVideoLoad = (videoIndex: number, data: any) => {
    // Store video duration
    if (data && data.duration) {
      setVideoDurations(prev => {
        const newDurations = [...prev];
        newDurations[videoIndex] = data.duration;
        return newDurations;
      });
    }
    
    // Start animation for first video when it loads
    if (videoIndex === 0 && videoRefs.current[videoIndex] && data.duration) {
      setTimeout(() => {
        if (videoRefs.current[videoIndex]) {
          videoRefs.current[videoIndex].seek(0);
          pausedProgress.current = 0;
          runProgressAnimation(data.duration);
        }
      }, 100);
    }
  };

  const runProgressAnimation = (duration: number) => {
    // Start from current paused progress (or 0 if not paused)
    progressAnim.setValue(pausedProgress.current);
    
    // Stop any existing animation
    if (currentAnimationRef.current) {
      currentAnimationRef.current.stop();
    }
    
    // Animate to completion over remaining duration
    currentAnimationRef.current = Animated.timing(progressAnim, {
      toValue: 1,
      duration: (1 - pausedProgress.current) * duration * 1000, // Remaining duration in ms
      useNativeDriver: false,
    });
    
    currentAnimationRef.current.start();
  };

  return (
    <View style={styles.container}>
      {/* TouchableWithoutFeedback for pause functionality - covers entire screen */}
      <TouchableWithoutFeedback
        onPressIn={handlePauseIn}
        onPressOut={handlePauseOut}
      >
        <View style={styles.touchableArea}>
          {/* Video Players - All preloaded, only current one visible */}
          {videoSources.map((source, index) => (
            <Video
              key={index}
              ref={(ref) => { videoRefs.current[index] = ref; }}
              source={source}
              style={[
                styles.videoPlayer,
                { 
                  opacity: currentVideoIndex === index ? 1 : 0,
                  zIndex: currentVideoIndex === index ? 1 : 0
                }
              ]}
              muted={isMuted}
              resizeMode="cover"
              repeat={false}
              paused={index !== currentVideoIndex || isPaused} // Pause if not current or manually paused
              onEnd={() => handleVideoEnd(index)}
              onLoad={(data) => handleVideoLoad(index, data)}
              controls={false}
              playInBackground={false}
              playWhenInactive={false}
            />
          ))}
        </View>
      </TouchableWithoutFeedback>

      {/* Progress Bars - Above touchable area */}
      <View style={styles.progressContainer}>
        {videoSources.map((_, index) => (
          <View key={index} style={styles.progressBarBackground}>
            <Animated.View
              style={[
                styles.progressBarFill,
                {
                  width: getProgressBarWidth(index),
                }
              ]}
            />
          </View>
        ))}
      </View>

      {/* Close Button (Top Right) - Above touchable area */}
      <TouchableOpacity 
        style={styles.closeButton}
        onPress={handleClose}
      >
        <Ionicons name="close" size={36} color="#E5E5E5" />
      </TouchableOpacity>

      {/* Mute Button (Top Left) - Above touchable area */}
      <TouchableOpacity
        style={styles.muteButton}
        onPress={handleMuteToggle}
      >
        {isMuted ? (
          <VolumeOff width={26} height={26} />
        ) : (
          <VolumeOn width={26} height={26} />
        )}
      </TouchableOpacity>

      {/* Left Tap Zone - Go Back */}
      <TouchableOpacity
        style={styles.leftTapZone}
        onPress={handleLeftTap}
        activeOpacity={1}
      />

      {/* Right Tap Zone - Go Forward or Show Warning */}
      <TouchableOpacity
        style={styles.rightTapZone}
        onPress={handleRightTap}
        activeOpacity={1}
      />

      {/* Skip Warning Popup */}
      {showSkipWarning && (
        <Animated.View
          style={[
            styles.skipWarningPopup,
            {
              transform: [{ translateY: popupTranslateY }],
              opacity: popupOpacity,
            },
          ]}
        >
          <Text style={styles.skipWarningText}>You can't skip tutorial</Text>
        </Animated.View>
      )}

      {/* Info Banner - Only show on third video */}
      {currentVideoIndex === 2 && (
        <View style={styles.infoContainer}>
          <Ionicons name="information-circle-outline" size={24} color="#E5E5E5" style={styles.infoIcon} />
          <View style={styles.infoTextContainer}>
            <TouchableOpacity onPress={handleClinicalStudies} activeOpacity={0.7}>
              <View style={styles.infoTextWrapper}>
                <Text style={styles.infoText}>
                  This is not medical advice.{'\n'}
                  <Text style={styles.infoLink}>More info about clinical studies here.</Text>
                </Text>
              </View>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </View>
  );
}

const safeZonePaddingTop = isSmallScreen ? 15 : 55;
const safeZonePaddingTopButtons = isSmallScreen ? 29 : 69;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  touchableArea: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  progressContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 10,
    position: 'absolute',
    paddingTop: safeZonePaddingTop,
    top: 10,
    left: 0,
    right: 0,
    zIndex: 10,
  },
  progressBarBackground: {
    width: 43,
    height: 6,
    backgroundColor: '#3F444D',
    borderRadius: 30,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: '#E5E5E5',
    borderRadius: 30,
  },
  closeButton: {
    position: 'absolute',
    top: 20,
    right: 5,
    zIndex: 10,
    padding: 10,
    paddingTop: safeZonePaddingTopButtons,
  },
  muteButton: {
    position: 'absolute',
    top: 24,
    left: 10,
    zIndex: 10,
    padding: 10,
    paddingTop: safeZonePaddingTopButtons,
  },
  videoPlayer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
  },
  infoContainer: {
    position: 'absolute',
    bottom: 80,
    left: 40,
    right: 40,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#282B32',
    opacity: 0.85,
    borderRadius: 12,
    padding: 15,
    zIndex: 15,
  },
  infoIcon: {
    marginRight: 10,
  },
  infoTextContainer: {
    flex: 1,
  },
  infoTextWrapper: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  infoText: {
    fontSize: 14,
    fontWeight: '400',
    color: '#E5E5E5',
    lineHeight: 20,
  },
  infoLink: {
    fontSize: 14,
    fontWeight: '400',
    color: '#E5E5E5',
    textDecorationLine: 'underline',
  },
  leftTapZone: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: '20%',
    zIndex: 5,
    backgroundColor: 'transparent',
  },
  rightTapZone: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    width: '20%',
    zIndex: 5,
    backgroundColor: 'transparent',
  },
  skipWarningPopup: {
    position: 'absolute',
    top: 70,
    left: 90,
    right: 90,
    backgroundColor: '#282B32',
    opacity: 0.85,
    borderRadius: 12,
    padding: 15,
    zIndex: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  skipWarningText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#E5E5E5',
    textAlign: 'center',
  },
});