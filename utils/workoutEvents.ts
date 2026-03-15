/**
 * Event system for workout completion, data refresh, and difficulty change notifications
 * Provides real-time communication between components for various app events
 */

import { DifficultyType } from '../services/storageService';

type WorkoutEventCallback = (date: string) => void;
type DataRefreshCallback = (reason: string) => void;
type DifficultyChangeCallback = (difficulty: DifficultyType) => void;
type EventCallback = WorkoutEventCallback | DataRefreshCallback | DifficultyChangeCallback;

class WorkoutEventEmitter {
  private workoutListeners: WorkoutEventCallback[] = [];
  private dataRefreshListeners: DataRefreshCallback[] = [];
  private difficultyChangeListeners: DifficultyChangeCallback[] = [];

  /**
   * Subscribe to workout completion events
   * @param callback - Function to call when workout is completed
   * @returns Cleanup function to remove the listener
   */
  subscribeToWorkouts(callback: WorkoutEventCallback): () => void {
    this.workoutListeners.push(callback);
    
    // Return cleanup function
    return () => {
      const index = this.workoutListeners.indexOf(callback);
      if (index > -1) {
        this.workoutListeners.splice(index, 1);
      }
    };
  }
  
  /**
   * Subscribe to data refresh events
   * @param callback - Function to call when data refresh is needed
   * @returns Cleanup function to remove the listener
   */
  subscribeToDataRefresh(callback: DataRefreshCallback): () => void {
    this.dataRefreshListeners.push(callback);
    
    // Return cleanup function
    return () => {
      const index = this.dataRefreshListeners.indexOf(callback);
      if (index > -1) {
        this.dataRefreshListeners.splice(index, 1);
      }
    };
  }
  
  /**
   * Subscribe to difficulty change events
   * @param callback - Function to call when difficulty is changed
   * @returns Cleanup function to remove the listener
   */
  subscribeToDifficultyChanges(callback: DifficultyChangeCallback): () => void {
    this.difficultyChangeListeners.push(callback);
    
    // Return cleanup function
    return () => {
      const index = this.difficultyChangeListeners.indexOf(callback);
      if (index > -1) {
        this.difficultyChangeListeners.splice(index, 1);
      }
    };
  }

  /**
   * Emit workout completion event to all subscribers
   * @param date - Date when workout was completed (YYYY-MM-DD format)
   */
  emitWorkout(date: string): void {
    this.workoutListeners.forEach(callback => {
      try {
        callback(date);
      } catch (error) {
        console.error('Error in workout event callback:', error);
      }
    });
  }
  
  /**
   * Emit data refresh event to all subscribers
   * @param reason - Reason for data refresh
   */
  emitDataRefresh(reason: string): void {
    this.dataRefreshListeners.forEach(callback => {
      try {
        callback(reason);
      } catch (error) {
        console.error('Error in data refresh event callback:', error);
      }
    });
  }
  
  /**
   * Emit difficulty change event to all subscribers
   * @param difficulty - New difficulty level
   */
  emitDifficultyChange(difficulty: DifficultyType): void {
    this.difficultyChangeListeners.forEach(callback => {
      try {
        callback(difficulty);
      } catch (error) {
        console.error('Error in difficulty change event callback:', error);
      }
    });
  }

  /**
   * Get current number of workout subscribers (for debugging)
   */
  getWorkoutListenerCount(): number {
    return this.workoutListeners.length;
  }
  
  /**
   * Get current number of data refresh subscribers (for debugging)
   */
  getDataRefreshListenerCount(): number {
    return this.dataRefreshListeners.length;
  }
  
  /**
   * Get current number of difficulty change subscribers (for debugging)
   */
  getDifficultyChangeListenerCount(): number {
    return this.difficultyChangeListeners.length;
  }
}

// Create singleton instance
const workoutEventEmitter = new WorkoutEventEmitter();

/**
 * Subscribe to workout completion events
 * @param callback - Function called when workout is completed
 * @returns Cleanup function to remove subscription
 */
export const subscribeToWorkoutEvents = (callback: WorkoutEventCallback): (() => void) => {
  return workoutEventEmitter.subscribeToWorkouts(callback);
};

/**
 * Subscribe to data refresh events
 * @param callback - Function called when data refresh is needed
 * @returns Cleanup function to remove subscription
 */
export const subscribeToDataRefreshEvents = (callback: DataRefreshCallback): (() => void) => {
  return workoutEventEmitter.subscribeToDataRefresh(callback);
};

/**
 * Emit workout completion event
 * Call this after successfully updating workout count in storage
 * @param date - Date of completed workout (YYYY-MM-DD format)
 */
export const emitWorkoutCompleted = (date: string): void => {
  console.log(`🔥 Emitting workout completed event for ${date}`);
  workoutEventEmitter.emitWorkout(date);
};

/**
 * Emit data refresh needed event
 * Call this when app data needs to be refreshed due to external changes
 * @param reason - Reason for refresh ('appActivation', 'dateChange', 'timezoneChange')
 */
export const emitDataRefreshNeeded = (reason: 'appActivation' | 'dateChange' | 'timezoneChange'): void => {
  console.log(`🔄 Emitting data refresh needed event: ${reason}`);
  workoutEventEmitter.emitDataRefresh(reason);
};

/**
 * Get number of active workout listeners (for debugging)
 */
export const getWorkoutEventListenerCount = (): number => {
  return workoutEventEmitter.getWorkoutListenerCount();
};

/**
 * Get number of active data refresh listeners (for debugging)
 */
export const getDataRefreshListenerCount = (): number => {
  return workoutEventEmitter.getDataRefreshListenerCount();
};

/**
 * Subscribe to difficulty change events
 * @param callback - Function called when difficulty is changed
 * @returns Cleanup function to remove subscription
 */
export const subscribeToDifficultyChanges = (callback: DifficultyChangeCallback): (() => void) => {
  return workoutEventEmitter.subscribeToDifficultyChanges(callback);
};

/**
 * Emit difficulty change event
 * Call this when user changes difficulty in settings
 * @param difficulty - New difficulty level
 */
export const emitDifficultyChanged = (difficulty: DifficultyType): void => {
  console.log(`💪 Emitting difficulty changed event: ${difficulty}`);
  workoutEventEmitter.emitDifficultyChange(difficulty);
};

/**
 * Get number of active difficulty change listeners (for debugging)
 */
export const getDifficultyChangeListenerCount = (): number => {
  return workoutEventEmitter.getDifficultyChangeListenerCount();
};

export default workoutEventEmitter;