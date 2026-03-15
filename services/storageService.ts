import AsyncStorage from '@react-native-async-storage/async-storage';

// Centralized storage keys
export const STORAGE_KEYS = {
  // Tutorial completion status
  TUTORIAL_1_COMPLETED: 'tutorial1Completed',
  TUTORIAL_2_COMPLETED: 'tutorial2Completed',
  TUTORIAL_3_COMPLETED: 'tutorial3Completed',
  
  // User preferences
  USER_MAIN_GOAL: 'userMainGoal',
  USER_DIFFICULTY: 'userDifficulty',
  
  // Phase system
  CURRENT_PHASE: 'currentPhase',
  PHASE_PROGRESS: 'phaseProgress',
  
  // Workout tracking
  FIRST_WORKOUT_DATE: 'firstWorkoutDate',
 
  LAST_CHECKED_DATE: 'lastCheckedDate',
  WORKOUT_HISTORY: 'workoutHistory',
  
  // Onboarding completion
  ONBOARDING_COMPLETED: 'onboardingCompleted',

  // Stripe subscription status (for users who signed in via Stripe, not in-app purchase)
  STRIPE_SUBSCRIPTION_STATUS: 'stripeSubscriptionStatus',

  // Signed-in user email (tied to subscription status)
  SIGNED_IN_EMAIL: 'signedInEmail',
  
  // Week data caching
  CACHED_WEEKS_DATA: 'cachedWeeksData',
  WEEKS_CACHE_DATE: 'weeksCacheDate',
  
  // Workout data preloading
  
  // Reminder settings
  REMINDER_FREQUENCY: 'reminderFrequency',
  
  // User profile (future additions)
  // USER_NAME: 'userName',
  // USER_AGE: 'userAge',
  // USER_EXPERIENCE: 'userExperience',
} as const;

// Type definitions
export interface TutorialStatuses {
  tutorial1Completed: boolean;
  tutorial2Completed: boolean;
  tutorial3Completed: boolean;
}

export type DifficultyType = 'easy' | 'medium' | 'mediumPlus' | 'hard' | 'hardPlus' | 'extreme';

export type MainGoalType = 'sexLife' | 'health';

export type ReminderFrequency = 0 | 1 | 2 | 3;

export interface PhaseProgress {
  [phaseId: number]: number; // phaseId -> points earned
}

export interface WorkoutHistory {
  [date: string]: number; // date in YYYY-MM-DD format, value is workout count
}

export interface DayData {
  dayOfWeek: number;
  dayNumber: number;
  dayName: string;
  sessionsCompleted: number;
  isToday: boolean;
}

export interface WeekData {
  week: number;
  title: string;
  isUnlocked: boolean;
  days: DayData[];
}


export type TutorialNumber = 1 | 2 | 3;

// Storage Service Class
class StorageService {
  // Tutorial Methods
  async getTutorialStatus(tutorialNumber: TutorialNumber): Promise<boolean> {
    try {
      const key = this.getTutorialKey(tutorialNumber);
      const value = await AsyncStorage.getItem(key);
      return value === 'true';
    } catch (error) {
      console.error(`Error getting tutorial ${tutorialNumber} status:`, error);
      return false;
    }
  }

  async setTutorialCompleted(tutorialNumber: TutorialNumber, completed: boolean = true): Promise<void> {
    try {
      const key = this.getTutorialKey(tutorialNumber);
      await AsyncStorage.setItem(key, completed.toString());
    } catch (error) {
      console.error(`Error setting tutorial ${tutorialNumber} status:`, error);
      throw error;
    }
  }

  async getAllTutorialStatuses(): Promise<TutorialStatuses> {
    try {
      const keys = [
        STORAGE_KEYS.TUTORIAL_1_COMPLETED,
        STORAGE_KEYS.TUTORIAL_2_COMPLETED,
        STORAGE_KEYS.TUTORIAL_3_COMPLETED,
      ];
      
      const values = await AsyncStorage.multiGet(keys);
      
      return {
        tutorial1Completed: values[0][1] === 'true',
        tutorial2Completed: values[1][1] === 'true',
        tutorial3Completed: values[2][1] === 'true',
      };
    } catch (error) {
      console.error('Error getting all tutorial statuses:', error);
      return {
        tutorial1Completed: false,
        tutorial2Completed: false,
        tutorial3Completed: false,
      };
    }
  }

  async clearTutorialStatuses(): Promise<void> {
    try {
      const keys = [
        STORAGE_KEYS.TUTORIAL_1_COMPLETED,
        STORAGE_KEYS.TUTORIAL_2_COMPLETED,
        STORAGE_KEYS.TUTORIAL_3_COMPLETED,
      ];
      await AsyncStorage.multiRemove(keys);
    } catch (error) {
      console.error('Error clearing tutorial statuses:', error);
      throw error;
    }
  }

  // Workout Tracking Methods
  async getFirstWorkoutDate(): Promise<string | null> {
    try {
      return await AsyncStorage.getItem(STORAGE_KEYS.FIRST_WORKOUT_DATE);
    } catch (error) {
      console.error('Error getting first workout date:', error);
      return null;
    }
  }

  async setFirstWorkoutDate(date: string): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.FIRST_WORKOUT_DATE, date);
    } catch (error) {
      console.error('Error setting first workout date:', error);
      throw error;
    }
  }


  async getTrainingDayForDate(dateString: string): Promise<number> {
    try {
      const firstWorkoutDateStr = await this.getFirstWorkoutDate();
      
      // If no first workout date is set, return 0 (user hasn't started yet)
      if (!firstWorkoutDateStr) {
        return 0;
      }
      
      // Calculate days difference from first workout date
      const daysDifference = this.calculateDaysDifference(dateString, firstWorkoutDateStr);
      
      // If selected date is before first workout date, return 0
      if (daysDifference < 0) {
        return 0;
      }
      
      // Training day starts at 1 for first workout date, then increments
      return daysDifference + 1;
    } catch (error) {
      console.error('Error getting training day for date:', error);
      return 0;
    }
  }

  async getLastCheckedDate(): Promise<string | null> {
    try {
      return await AsyncStorage.getItem(STORAGE_KEYS.LAST_CHECKED_DATE);
    } catch (error) {
      console.error('Error getting last checked date:', error);
      return null;
    }
  }

  async setLastCheckedDate(date: string): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.LAST_CHECKED_DATE, date);
    } catch (error) {
      console.error('Error setting last checked date:', error);
      throw error;
    }
  }

  async getWorkoutHistory(): Promise<WorkoutHistory> {
    try {
      const value = await AsyncStorage.getItem(STORAGE_KEYS.WORKOUT_HISTORY);
      return value ? JSON.parse(value) : {};
    } catch (error) {
      console.error('Error getting workout history:', error);
      return {};
    }
  }

  async setWorkoutHistory(history: WorkoutHistory): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.WORKOUT_HISTORY, JSON.stringify(history));
    } catch (error) {
      console.error('Error setting workout history:', error);
      throw error;
    }
  }

  async getWorkoutCount(date: string): Promise<number> {
    try {
      const history = await this.getWorkoutHistory();
      return history[date] || 0;
    } catch (error) {
      console.error(`Error getting workout count for ${date}:`, error);
      return 0;
    }
  }

  async incrementWorkoutCount(date: string): Promise<void> {
    try {
      const history = await this.getWorkoutHistory();
      history[date] = (history[date] || 0) + 1;
      await this.setWorkoutHistory(history);
    } catch (error) {
      console.error(`Error incrementing workout count for ${date}:`, error);
      throw error;
    }
  }

  // Utility method to get today's date string in local timezone
  getTodayDateString(): string {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  // Utility method to calculate difference in days between two date strings
  calculateDaysDifference(currentDateString: string, lastDateString: string): number {
    try {
      const currentDate = new Date(currentDateString);
      const lastDate = new Date(lastDateString);
      
      // Calculate difference in milliseconds
      const diffInMs = currentDate.getTime() - lastDate.getTime();
      
      // Convert to days (round to handle any time zone edge cases)
      const diffInDays = Math.round(diffInMs / (24 * 60 * 60 * 1000));
      
      // Return actual difference (can be negative for dates before reference date)
      return diffInDays;
    } catch (error) {
      console.error('Error calculating days difference:', error);
      return 0;
    }
  }

  // Week Data Caching Methods
  async getCachedWeeksData(): Promise<WeekData[]> {
    try {
      const value = await AsyncStorage.getItem(STORAGE_KEYS.CACHED_WEEKS_DATA);
      return value ? JSON.parse(value) : [];
    } catch (error) {
      console.error('Error getting cached weeks data:', error);
      return [];
    }
  }

  async setCachedWeeksData(weeks: WeekData[]): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.CACHED_WEEKS_DATA, JSON.stringify(weeks));
    } catch (error) {
      console.error('Error setting cached weeks data:', error);
      throw error;
    }
  }

  async getWeeksCacheDate(): Promise<string | null> {
    try {
      return await AsyncStorage.getItem(STORAGE_KEYS.WEEKS_CACHE_DATE);
    } catch (error) {
      console.error('Error getting weeks cache date:', error);
      return null;
    }
  }

  async setWeeksCacheDate(date: string): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.WEEKS_CACHE_DATE, date);
    } catch (error) {
      console.error('Error setting weeks cache date:', error);
      throw error;
    }
  }

  async isWeeksCacheValid(): Promise<boolean> {
    try {
      const cacheDate = await this.getWeeksCacheDate();
      if (!cacheDate) return false;
      
      const today = this.getTodayDateString();
      return cacheDate === today;
    } catch (error) {
      console.error('Error checking weeks cache validity:', error);
      return false;
    }
  }

  async clearWeeksCache(): Promise<void> {
    try {
      await AsyncStorage.multiRemove([
        STORAGE_KEYS.CACHED_WEEKS_DATA,
        STORAGE_KEYS.WEEKS_CACHE_DATE
      ]);
    } catch (error) {
      console.error('Error clearing weeks cache:', error);
      throw error;
    }
  }

  async invalidateWeeksCache(): Promise<void> {
    try {
      // Clear the cache date to force regeneration next time
      await AsyncStorage.removeItem(STORAGE_KEYS.WEEKS_CACHE_DATE);
    } catch (error) {
      console.error('Error invalidating weeks cache:', error);
      throw error;
    }
  }

  // Generic Storage Methods
  async setItem(key: string, value: any): Promise<void> {
    try {
      const stringValue = typeof value === 'string' ? value : JSON.stringify(value);
      await AsyncStorage.setItem(key, stringValue);
    } catch (error) {
      console.error(`Error setting item ${key}:`, error);
      throw error;
    }
  }

  async getItem<T = string>(key: string, parseJson: boolean = false): Promise<T | null> {
    try {
      const value = await AsyncStorage.getItem(key);
      if (value === null) return null;
      
      if (parseJson) {
        return JSON.parse(value) as T;
      }
      return value as T;
    } catch (error) {
      console.error(`Error getting item ${key}:`, error);
      return null;
    }
  }

  async removeItem(key: string): Promise<void> {
    try {
      await AsyncStorage.removeItem(key);
    } catch (error) {
      console.error(`Error removing item ${key}:`, error);
      throw error;
    }
  }

  // Utility Methods
  async clearAllData(): Promise<void> {
    try {
      await AsyncStorage.clear();
    } catch (error) {
      console.error('Error clearing all data:', error);
      throw error;
    }
  }

  async clearProgressData(): Promise<void> {
    try {
      // Get all keys from AsyncStorage
      const allKeys = await AsyncStorage.getAllKeys();

      // Define keys to PRESERVE (tutorial and onboarding completion)
      const keysToPreserve = [
        STORAGE_KEYS.TUTORIAL_1_COMPLETED,
        STORAGE_KEYS.TUTORIAL_2_COMPLETED,
        STORAGE_KEYS.TUTORIAL_3_COMPLETED,
        STORAGE_KEYS.ONBOARDING_COMPLETED,
      ];

      // Filter out keys we want to keep
      const keysToRemove = allKeys.filter(key => !keysToPreserve.includes(key as any));

      // Remove all keys except preserved ones
      if (keysToRemove.length > 0) {
        await AsyncStorage.multiRemove(keysToRemove);
      }

      console.log('✅ Progress data cleared, preserved tutorial/onboarding completion');
    } catch (error) {
      console.error('Error clearing progress data:', error);
      throw error;
    }
  }

  async getAllKeys(): Promise<readonly string[]> {
    try {
      return await AsyncStorage.getAllKeys();
    } catch (error) {
      console.error('Error getting all keys:', error);
      return [];
    }
  }

  // Debug method for development
  async debugPrintAllStorage(): Promise<void> {
    try {
      const keys = await AsyncStorage.getAllKeys();
      const stores = await AsyncStorage.multiGet(keys);
      
      console.log('=== All AsyncStorage Data ===');
      stores.forEach(([key, value]) => {
        console.log(`${key}: ${value}`);
      });
      console.log('=============================');
      
      return;
    } catch (error) {
      console.error('Error printing storage:', error);
    }
  }

  // Difficulty Management Methods
  async getDifficulty(): Promise<DifficultyType> {
    try {
      const difficulty = await AsyncStorage.getItem(STORAGE_KEYS.USER_DIFFICULTY);
      if (difficulty && ['easy', 'medium', 'mediumPlus', 'hard', 'hardPlus', 'extreme'].includes(difficulty)) {
        return difficulty as DifficultyType;
      }
      return 'easy'; // Default difficulty
    } catch (error) {
      console.error('Error getting difficulty:', error);
      return 'easy';
    }
  }

  async setDifficulty(difficulty: DifficultyType): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.USER_DIFFICULTY, difficulty);
    } catch (error) {
      console.error('Error setting difficulty:', error);
      throw error;
    }
  }

  async adjustDifficulty(direction: 'increase' | 'decrease'): Promise<DifficultyType> {
    try {
      const currentDifficulty = await this.getDifficulty();
      let newDifficulty: DifficultyType;

      if (direction === 'increase') {
        newDifficulty = this.increaseDifficulty(currentDifficulty);
      } else {
        newDifficulty = this.decreaseDifficulty(currentDifficulty);
      }

      await this.setDifficulty(newDifficulty);
      console.log(`✅ Difficulty adjusted from ${currentDifficulty} to ${newDifficulty}`);
      return newDifficulty;
    } catch (error) {
      console.error('Error adjusting difficulty:', error);
      throw error;
    }
  }

  private increaseDifficulty(current: DifficultyType): DifficultyType {
    switch (current) {
      case 'easy': return 'medium';
      case 'medium': return 'mediumPlus';
      case 'mediumPlus': return 'hard';
      case 'hard': return 'hardPlus';
      case 'hardPlus': return 'extreme';
      case 'extreme': return 'extreme'; // Can't go higher
      default: return 'medium';
    }
  }

  private decreaseDifficulty(current: DifficultyType): DifficultyType {
    switch (current) {
      case 'extreme': return 'hardPlus';
      case 'hardPlus': return 'hard';
      case 'hard': return 'mediumPlus';
      case 'mediumPlus': return 'medium';
      case 'medium': return 'easy';
      case 'easy': return 'easy'; // Can't go lower
      default: return 'medium';
    }
  }

  // Main Goal Management Methods
  async getMainGoal(): Promise<MainGoalType> {
    try {
      const goal = await AsyncStorage.getItem(STORAGE_KEYS.USER_MAIN_GOAL);
      if (goal && ['sexLife', 'health'].includes(goal)) {
        return goal as MainGoalType;
      }
      return 'sexLife'; // Default main goal
    } catch (error) {
      console.error('Error getting main goal:', error);
      return 'sexLife';
    }
  }

  async setMainGoal(goal: MainGoalType): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.USER_MAIN_GOAL, goal);
    } catch (error) {
      console.error('Error setting main goal:', error);
      throw error;
    }
  }

  // Phase System Configuration
  private readonly PHASE_CONFIG = {
    maxPoints: { 1: 28, 2: 56, 3: 84, 4: 112, 5: 112 },
    titles: {
      1: "Phase 1: First Steps to Kegel",
      2: "Phase 2: Mastering the Essentials", 
      3: "Phase 3: Advanced Strength Training",
      4: "Phase 4: Peak Performance Training",
      5: "Last Phase: Maintaining the Strength"
    }
  };

  // Phase Management Methods
  async getCurrentPhase(): Promise<number> {
    try {
      const phase = await AsyncStorage.getItem(STORAGE_KEYS.CURRENT_PHASE);
      return phase ? parseInt(phase) : 1; // Default to phase 1
    } catch (error) {
      console.error('Error getting current phase:', error);
      return 1;
    }
  }

  async setCurrentPhase(phase: number): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.CURRENT_PHASE, phase.toString());
    } catch (error) {
      console.error('Error setting current phase:', error);
      throw error;
    }
  }

  async getPhaseProgress(): Promise<PhaseProgress> {
    try {
      const progress = await AsyncStorage.getItem(STORAGE_KEYS.PHASE_PROGRESS);
      return progress ? JSON.parse(progress) : { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    } catch (error) {
      console.error('Error getting phase progress:', error);
      return { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    }
  }

  async setPhaseProgress(progress: PhaseProgress): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.PHASE_PROGRESS, JSON.stringify(progress));
    } catch (error) {
      console.error('Error setting phase progress:', error);
      throw error;
    }
  }

  async addPhasePoints(points: number): Promise<{ newPhase: number; progress: PhaseProgress }> {
    try {
      const currentPhase = await this.getCurrentPhase();
      const currentProgress = await this.getPhaseProgress();
      
      let remainingPoints = points;
      let lastPhaseWithProgress = currentPhase;
      const newProgress = { ...currentProgress };
      
      // Get ordered phase IDs
      const phaseIds = Object.keys(this.PHASE_CONFIG.maxPoints).map(Number).sort((a, b) => a - b);
      
      // Distribute points across phases starting from current phase
      for (const phaseId of phaseIds) {
        if (phaseId < currentPhase || remainingPoints <= 0) continue;
        
        const currentPhasePoints = newProgress[phaseId] || 0;
        const maxPhasePoints = this.PHASE_CONFIG.maxPoints[phaseId as keyof typeof this.PHASE_CONFIG.maxPoints];
        const availableSpace = maxPhasePoints - currentPhasePoints;
        
        if (availableSpace > 0) {
          const pointsToAddToPhase = Math.min(remainingPoints, availableSpace);
          newProgress[phaseId] = currentPhasePoints + pointsToAddToPhase;
          remainingPoints -= pointsToAddToPhase;
          
          if (pointsToAddToPhase > 0) {
            lastPhaseWithProgress = phaseId;
          }
        }
      }
      
      // Save updated progress
      await this.setPhaseProgress(newProgress);
      
      // Update current phase if needed
      if (lastPhaseWithProgress !== currentPhase) {
        await this.setCurrentPhase(lastPhaseWithProgress);
      }
      
      console.log(`🎯 Added ${points} phase points. Current phase: ${lastPhaseWithProgress}`);
      
      return {
        newPhase: lastPhaseWithProgress,
        progress: newProgress
      };
    } catch (error) {
      console.error('Error adding phase points:', error);
      throw error;
    }
  }

  async subtractPhasePoints(points: number): Promise<{ newPhase: number; progress: PhaseProgress }> {
    try {
      const currentPhase = await this.getCurrentPhase();
      const currentProgress = await this.getPhaseProgress();
      
      // Only subtract points if in Phase 5
      if (currentPhase !== 5) {
        console.log('⚠️ Point deduction only applies to Phase 5');
        return {
          newPhase: currentPhase,
          progress: currentProgress
        };
      }
      
      // Calculate new points for Phase 5 (ensure >= 0)
      const currentPhase5Points = currentProgress[5] || 0;
      const newPhase5Points = Math.max(0, currentPhase5Points - points);
      
      // Update progress
      const newProgress = { ...currentProgress };
      newProgress[5] = newPhase5Points;
      
      // Save updated progress
      await this.setPhaseProgress(newProgress);
      
      // Phase stays at 5 (no regression)
      console.log(`📉 Deducted ${points} points from Phase 5. New total: ${newPhase5Points}`);
      
      return {
        newPhase: 5, // Always stays at Phase 5
        progress: newProgress
      };
    } catch (error) {
      console.error('Error subtracting phase points:', error);
      throw error;
    }
  }

  async resetPhaseData(): Promise<void> {
    try {
      await AsyncStorage.multiRemove([
        STORAGE_KEYS.CURRENT_PHASE,
        STORAGE_KEYS.PHASE_PROGRESS
      ]);
      console.log('✅ Phase data reset to defaults');
    } catch (error) {
      console.error('Error resetting phase data:', error);
      throw error;
    }
  }

  getPhaseConfig() {
    return this.PHASE_CONFIG;
  }

  // Phase animation flag methods removed - phase progress now auto-syncs like other data

  // Reminder Frequency Methods
  async getReminderFrequency(): Promise<ReminderFrequency> {
    try {
      const frequency = await AsyncStorage.getItem(STORAGE_KEYS.REMINDER_FREQUENCY);
      if (frequency && ['0', '1', '2', '3'].includes(frequency)) {
        return parseInt(frequency) as ReminderFrequency;
      }
      return 0; // Default to no reminders
    } catch (error) {
      console.error('Error getting reminder frequency:', error);
      return 0;
    }
  }

  async setReminderFrequency(frequency: ReminderFrequency): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.REMINDER_FREQUENCY, frequency.toString());
      console.log(`✅ Reminder frequency set to: ${frequency}`);
    } catch (error) {
      console.error('Error setting reminder frequency:', error);
      throw error;
    }
  }

  // Onboarding Completion Methods
  async getOnboardingCompleted(): Promise<boolean> {
    try {
      const value = await AsyncStorage.getItem(STORAGE_KEYS.ONBOARDING_COMPLETED);
      return value === 'true';
    } catch (error) {
      console.error('Error getting onboarding completion status:', error);
      return false;
    }
  }

  async setOnboardingCompleted(completed: boolean = true): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.ONBOARDING_COMPLETED, completed.toString());
      console.log(`✅ Onboarding completion status set to: ${completed}`);
    } catch (error) {
      console.error('Error setting onboarding completion status:', error);
      throw error;
    }
  }

  // Stripe Subscription Status Methods
  // Used to persist subscription status for users who signed in via Stripe (not in-app purchase)
  async setStripeSubscriptionActive(): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.STRIPE_SUBSCRIPTION_STATUS, 'active');
      console.log('✅ Stripe subscription storage status set to active');
    } catch (error) {
      console.error('Error setting Stripe subscription status:', error);
      throw error;
    }
  }

  async getStripeSubscriptionStatus(): Promise<string | null> {
    try {
      return await AsyncStorage.getItem(STORAGE_KEYS.STRIPE_SUBSCRIPTION_STATUS);
    } catch (error) {
      console.error('Error getting Stripe subscription status:', error);
      return null;
    }
  }

  async clearStripeSubscriptionStatus(): Promise<void> {
    try {
      await AsyncStorage.removeItem(STORAGE_KEYS.STRIPE_SUBSCRIPTION_STATUS);
      console.log('✅ Stripe subscription status cleared');
    } catch (error) {
      console.error('Error clearing Stripe subscription status:', error);
      throw error;
    }
  }

  // Signed-in Email Methods
  // Used to track which email the user signed in with (tied to subscription status)
  async setSignedInEmail(email: string): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.SIGNED_IN_EMAIL, email);
      console.log('✅ Signed-in email saved:', email);
    } catch (error) {
      console.error('Error saving signed-in email:', error);
      throw error;
    }
  }

  async getSignedInEmail(): Promise<string | null> {
    try {
      return await AsyncStorage.getItem(STORAGE_KEYS.SIGNED_IN_EMAIL);
    } catch (error) {
      console.error('Error getting signed-in email:', error);
      return null;
    }
  }

  async clearSignedInEmail(): Promise<void> {
    try {
      await AsyncStorage.removeItem(STORAGE_KEYS.SIGNED_IN_EMAIL);
      console.log('✅ Signed-in email cleared');
    } catch (error) {
      console.error('Error clearing signed-in email:', error);
      throw error;
    }
  }

  // Sync Helper Methods (for Phase 3)
  async getAllDataForSync(): Promise<{
    workoutHistory: WorkoutHistory;
    firstWorkoutDate: string | null;
    phaseProgress: PhaseProgress;
    currentPhase: number;
    tutorial1Completed: boolean;
    tutorial2Completed: boolean;
    tutorial3Completed: boolean;
    mainGoal: string;
    difficulty: string;
    reminderFrequency: number;
    onboardingCompleted: boolean;
  }> {
    try {
      const [
        workoutHistory,
        firstWorkoutDate,
        phaseProgress,
        currentPhase,
        tutorialStatuses,
        mainGoal,
        difficulty,
        reminderFrequency,
        onboardingCompleted,
      ] = await Promise.all([
        this.getWorkoutHistory(),
        this.getFirstWorkoutDate(),
        this.getPhaseProgress(),
        this.getCurrentPhase(),
        this.getAllTutorialStatuses(),
        this.getMainGoal(),
        this.getDifficulty(),
        this.getReminderFrequency(),
        this.getOnboardingCompleted(),
      ]);

      return {
        workoutHistory,
        firstWorkoutDate,
        phaseProgress,
        currentPhase,
        tutorial1Completed: tutorialStatuses.tutorial1Completed,
        tutorial2Completed: tutorialStatuses.tutorial2Completed,
        tutorial3Completed: tutorialStatuses.tutorial3Completed,
        mainGoal,
        difficulty,
        reminderFrequency,
        onboardingCompleted,
      };
    } catch (error) {
      console.error('Error gathering data for sync:', error);
      throw error;
    }
  }

  async writeAllDataFromCloud(data: {
    workoutHistory: WorkoutHistory;
    firstWorkoutDate: string | null;
    phaseProgress: PhaseProgress;
    currentPhase: number;
    tutorial1Completed: boolean;
    tutorial2Completed: boolean;
    tutorial3Completed: boolean;
    mainGoal: string;
    difficulty: string;
    reminderFrequency: number;
    onboardingCompleted: boolean;
  }): Promise<void> {
    try {
      console.log('📥 Writing cloud data to local storage...');

      // Write all data to AsyncStorage
      await Promise.all([
        this.setWorkoutHistory(data.workoutHistory || {}),
        data.firstWorkoutDate ? this.setFirstWorkoutDate(data.firstWorkoutDate) : Promise.resolve(),
        this.setPhaseProgress(data.phaseProgress || { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }),
        this.setCurrentPhase(data.currentPhase || 1),
        this.setTutorialCompleted(1, data.tutorial1Completed || false),
        this.setTutorialCompleted(2, data.tutorial2Completed || false),
        this.setTutorialCompleted(3, data.tutorial3Completed || false),
        this.setMainGoal((data.mainGoal as MainGoalType) || 'sexLife'),
        this.setDifficulty((data.difficulty as DifficultyType) || 'easy'),
        this.setReminderFrequency((data.reminderFrequency as ReminderFrequency) || 0),
        this.setOnboardingCompleted(data.onboardingCompleted || false),
      ]);

      console.log('✅ All cloud data written to local storage');
    } catch (error) {
      console.error('Error writing cloud data to local storage:', error);
      throw error;
    }
  }

  // Private helper methods
  private getTutorialKey(tutorialNumber: TutorialNumber): string {
    switch (tutorialNumber) {
      case 1:
        return STORAGE_KEYS.TUTORIAL_1_COMPLETED;
      case 2:
        return STORAGE_KEYS.TUTORIAL_2_COMPLETED;
      case 3:
        return STORAGE_KEYS.TUTORIAL_3_COMPLETED;
      default:
        throw new Error(`Invalid tutorial number: ${tutorialNumber}`);
    }
  }
}

// Export singleton instance
export const storageService = new StorageService();

// Export default for convenience
export default storageService;