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
import { LinearGradient } from 'expo-linear-gradient';
import Video, { VideoRef } from 'react-native-video';
import * as Progress from 'react-native-progress';
import { storageService } from '../../services/storageService';
import VolumeOn from '../../assets/icons/VolumeOn';
import VolumeOff from '../../assets/icons/VolumeOff';
import { Colors } from '../../styles/theme';

const { width, height } = Dimensions.get('window');
const isSmallScreen = height < 700; // iPhone SE is 667pt

const videoSources = [
  require('../../assets/videos/tutorial_3_1.mov'),
  require('../../assets/videos/tutorial_3_2.mov'),
  require('../../assets/videos/tutorial_3_3.mov'),
];

export default function Tutorial3Screen() {
  const router = useRouter();
  const [isMuted, setIsMuted] = useState(false);
  const [currentVideoIndex, setCurrentVideoIndex] = useState(0);
  const [videoDurations, setVideoDurations] = useState<number[]>([0, 0, 0]); // Store video durations in seconds
  const [isPaused, setIsPaused] = useState(false); // Track pause state
  const [isTransitioning, setIsTransitioning] = useState(false); // Track video transitions to prevent white flash
  const [showButtons, setShowButtons] = useState(false); // Show buttons after video 2 and 3
  const videoRefs = useRef<(VideoRef | null)[]>([]);
  
  // Single animated value for current video progress (Instagram Stories pattern)
  const progressAnim = useRef(new Animated.Value(0)).current;
  const progressBarOpacity = useRef(new Animated.Value(1)).current; // For animating progress bar fade
  const pausedProgress = useRef(0); // Store progress when paused
  const currentAnimationRef = useRef<Animated.CompositeAnimation | null>(null);
  
  // Track completed videos
  const [completedVideos, setCompletedVideos] = useState<boolean[]>([false, false, false]);

  const handleClose = () => {
    
    router.back();
  };

  const handleMuteToggle = () => {
    setIsMuted(!isMuted);
  };

  // Calculate progress bar width based on video index (Instagram Stories pattern)
  const getProgressBarWidth = (videoIndex: number) => {
    if (completedVideos[videoIndex]) {
      // Completed videos show 100%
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
    // Only allow pause for video 1 (index 0)
    if (currentVideoIndex === 0) {
      // Stop animation and store current progress
      if (currentAnimationRef.current) {
        currentAnimationRef.current.stop();
        // Store current progress value
        progressAnim.stopAnimation((value) => {
          pausedProgress.current = value;
        });
      }
      setIsPaused(true);
    }
  };

  const handlePauseOut = () => {
    // Only allow unpause for video 1 (index 0)
    if (currentVideoIndex === 0) {
      setIsPaused(false);
      
      // Resume animation from stored progress
      if (videoDurations[currentVideoIndex] > 0) {
        runProgressAnimation(videoDurations[currentVideoIndex]);
      }
    }
  };

  const handleVideoEnd = (videoIndex: number) => {
    // Only handle end event for currently active video
    if (videoIndex !== currentVideoIndex) return;
    
    // Stop current animation immediately
    if (currentAnimationRef.current) {
      currentAnimationRef.current.stop();
    }
    
    if (videoIndex === 0) {
      // Video 1 ended, auto-advance to video 2
      moveToNextVideo(1);
      // Animate progress bars to opacity 0
      Animated.timing(progressBarOpacity, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }).start();
    } else if (videoIndex === 1 || videoIndex === 2) {
      // Video 2 or 3 ended, show buttons
      setShowButtons(true);
      
      // Mark video as completed
      setCompletedVideos(prev => {
        const newCompleted = [...prev];
        newCompleted[currentVideoIndex] = true;
        return newCompleted;
      });
    }
  };

  const handleIGotIt = async () => {
    setShowButtons(false);
    
    if (currentVideoIndex === 1) {
      // From video 2, start video 3
      moveToNextVideo(2);
    } else if (currentVideoIndex === 2) {
      // From video 3, mark tutorial as completed and navigate back
      await storageService.setTutorialCompleted(3, true);
      //router.back();
      router.replace('/workout');
    }
  };

  const handleRepeatTutorial = () => {
    setShowButtons(false);
    
    // Restart current video
    if (videoRefs.current[currentVideoIndex]) {
      videoRefs.current[currentVideoIndex].seek(0);
      // Don't run progress animation for videos 2 and 3
      if (currentVideoIndex === 0 && videoDurations[currentVideoIndex] > 0) {
        pausedProgress.current = 0;
        runProgressAnimation(videoDurations[currentVideoIndex]);
      }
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
                index === 1 && styles.videoPlayer2, // Styling for second video
                index === 2 && styles.videoPlayer3, // Styling for third video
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
              playInBackground={true}
              playWhenInactive={true}
            />
          ))}
        </View>
      </TouchableWithoutFeedback>

      {/* Progress Bars - Above touchable area */}
      <Animated.View style={[styles.progressContainer, { opacity: progressBarOpacity }]}>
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
      </Animated.View>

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

      {/* Button Container - Shows after video 2 and 3 */}
      {showButtons && (
        <View style={styles.buttonContainer}>
          {/* I got it Button */}
          <TouchableOpacity 
            style={styles.continueButton}
            onPress={handleIGotIt}
          >
            <LinearGradient
              colors={['#CC0000', '#840002']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.continueButtonGradient}
            >
              <Text style={styles.continueButtonText}>I got it!</Text>
            </LinearGradient>
          </TouchableOpacity>
          
          {/* Repeat Tutorial Button */}
          <TouchableOpacity 
            style={styles.repeatButton}
            onPress={handleRepeatTutorial}
          >
            <Text style={styles.repeatButtonText}>Repeat tutorial</Text>
          </TouchableOpacity>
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
    top: 10,
    left: 0,
    right: 0,
    zIndex: 10,
    paddingTop: safeZonePaddingTop,
  },
  progressBarBackground: {
    width: 115,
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
  videoPlayer2: {
    position: 'absolute',
    top: 40,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
  },
  videoPlayer3: {
    position: 'absolute',
    top: 40,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
  },
  buttonContainer: {
    position: 'absolute',
    bottom: 50,
    alignItems: 'center',
    width: '100%',
  },
  continueButton: {
    width: width - 110,
    height: 60,
    borderRadius: 20,
    overflow: 'hidden',
  },
  continueButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 60,
  },
  continueButtonText: {
    fontSize: 20,
    color: '#E5E5E5',
    fontWeight: '600',
  },
  repeatButton: {
    marginTop: 30,
  },
  repeatButtonText: {
    fontSize: 20,
    color: '#E5E5E5',
    fontWeight: '600',
  },
});