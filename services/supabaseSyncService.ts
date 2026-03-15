import { supabase } from './supabaseClient';
import { storageService, PhaseProgress, WorkoutHistory } from './storageService';

// Type definitions for sync operations
interface SyncResult {
  success: boolean;
  error?: string;
}

interface SupabaseUserData {
  user_id: string;
  workout_history: WorkoutHistory;
  first_workout_date: string | null;
  last_workout_date: string | null;
  total_workouts: number;
  phase_1_points: number;
  phase_2_points: number;
  phase_3_points: number;
  phase_4_points: number;
  phase_5_points: number;
  current_phase: number;
  tutorial_1_completed: boolean;
  tutorial_2_completed: boolean;
  tutorial_3_completed: boolean;
  main_goal: string;
  difficulty: string;
  reminder_frequency: number;
  onboarding_completed: boolean;
  updated_at?: string;
}

interface LocalData {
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
}

class SupabaseSyncService {
  /**
   * Calculates derived workout statistics from workout history
   * @param workoutHistory Object with dates as keys and workout counts as values
   * @returns { lastWorkoutDate, totalWorkouts }
   */
  private calculateWorkoutStats(workoutHistory: WorkoutHistory): {
    lastWorkoutDate: string | null;
    totalWorkouts: number;
  } {
    const dates = Object.keys(workoutHistory);

    if (dates.length === 0) {
      return {
        lastWorkoutDate: null,
        totalWorkouts: 0,
      };
    }

    // Find the most recent date (dates are in YYYY-MM-DD format, sortable)
    const sortedDates = dates.sort((a, b) => b.localeCompare(a)); // Descending
    const lastWorkoutDate = sortedDates[0];

    // Calculate total workouts across all dates
    const totalWorkouts = Object.values(workoutHistory).reduce(
      (sum, count) => sum + count,
      0
    );

    return { lastWorkoutDate, totalWorkouts };
  }

  /**
   * Maps local AsyncStorage data to Supabase user_data table format
   */
  private mapLocalToSupabase(userId: string, localData: LocalData): SupabaseUserData {
    // Calculate derived workout statistics
    const workoutStats = this.calculateWorkoutStats(localData.workoutHistory);

    return {
      user_id: userId,
      workout_history: localData.workoutHistory || {},
      first_workout_date: localData.firstWorkoutDate,
      last_workout_date: workoutStats.lastWorkoutDate,
      total_workouts: workoutStats.totalWorkouts,
      phase_1_points: localData.phaseProgress[1] || 0,
      phase_2_points: localData.phaseProgress[2] || 0,
      phase_3_points: localData.phaseProgress[3] || 0,
      phase_4_points: localData.phaseProgress[4] || 0,
      phase_5_points: localData.phaseProgress[5] || 0,
      current_phase: localData.currentPhase,
      tutorial_1_completed: localData.tutorial1Completed,
      tutorial_2_completed: localData.tutorial2Completed,
      tutorial_3_completed: localData.tutorial3Completed,
      main_goal: localData.mainGoal,
      difficulty: localData.difficulty,
      reminder_frequency: localData.reminderFrequency,
      onboarding_completed: localData.onboardingCompleted,
      updated_at: new Date().toISOString(),
    };
  }

  /**
   * Maps Supabase user_data to local AsyncStorage format
   */
  private mapSupabaseToLocal(supabaseData: SupabaseUserData): LocalData {
    return {
      workoutHistory: supabaseData.workout_history || {},
      firstWorkoutDate: supabaseData.first_workout_date,
      phaseProgress: {
        1: supabaseData.phase_1_points || 0,
        2: supabaseData.phase_2_points || 0,
        3: supabaseData.phase_3_points || 0,
        4: supabaseData.phase_4_points || 0,
        5: supabaseData.phase_5_points || 0,
      },
      currentPhase: supabaseData.current_phase || 1,
      tutorial1Completed: supabaseData.tutorial_1_completed || false,
      tutorial2Completed: supabaseData.tutorial_2_completed || false,
      tutorial3Completed: supabaseData.tutorial_3_completed || false,
      mainGoal: supabaseData.main_goal || 'sexLife',
      difficulty: supabaseData.difficulty || 'easy',
      reminderFrequency: supabaseData.reminder_frequency || 0,
      onboardingCompleted: supabaseData.onboarding_completed || false,
    };
  }

  /**
   * Syncs local AsyncStorage data to Supabase cloud
   * This is the primary sync operation for active users
   */
  async syncLocalToCloud(userId: string): Promise<SyncResult> {
    try {
      console.log('🔄 Starting sync: Local → Cloud for user:', userId);

      // Gather all local data
      const localData = await storageService.getAllDataForSync();
      console.log('📦 Local data collected for sync');

      // Map to Supabase format
      const supabaseData = this.mapLocalToSupabase(userId, localData);

      // Upsert to user_data table (idempotent operation)
      const { error: upsertError } = await supabase
        .from('user_data')
        .upsert(supabaseData, { onConflict: 'user_id' });

      if (upsertError) {
        console.error('❌ Error upserting user_data:', upsertError);
        return { success: false, error: upsertError.message };
      }

      // Update last_sync_at in users table
      const { error: syncTimeError } = await supabase
        .from('users')
        .update({ last_sync_at: new Date().toISOString() })
        .eq('id', userId);

      if (syncTimeError) {
        console.error('⚠️ Error updating last_sync_at:', syncTimeError);
        // Don't fail the entire sync for this
      }

      console.log('✅ Sync complete: Local → Cloud');
      return { success: true };
    } catch (error) {
      console.error('❌ Sync failed (Local → Cloud):', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Syncs cloud data from Supabase to local AsyncStorage
   * Used during restoration flow (Phase 5)
   */
  async syncCloudToLocal(userId: string): Promise<SyncResult> {
    try {
      console.log('🔄 Starting sync: Cloud → Local for user:', userId);

      // Query user_data from Supabase
      const { data, error } = await supabase
        .from('user_data')
        .select('*')
        .eq('user_id', userId)
        .single();

      if (error) {
        console.error('❌ Error fetching user_data:', error);
        return { success: false, error: error.message };
      }

      if (!data) {
        console.log('⚠️ No cloud data found for user:', userId);
        return { success: false, error: 'No data found' };
      }

      // Map to local format
      const localData = this.mapSupabaseToLocal(data as SupabaseUserData);

      // Write all data to AsyncStorage
      await storageService.writeAllDataFromCloud(localData);

      console.log('✅ Sync complete: Cloud → Local');
      return { success: true };
    } catch (error) {
      console.error('❌ Sync failed (Cloud → Local):', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Gets the last sync timestamp for a user
   * Useful for debugging and UI display
   */
  async getLastSyncTimestamp(userId: string): Promise<string | null> {
    try {
      const { data, error } = await supabase
        .from('users')
        .select('last_sync_at')
        .eq('id', userId)
        .single();

      if (error) {
        console.error('❌ Error fetching last_sync_at:', error);
        return null;
      }

      return data?.last_sync_at || null;
    } catch (error) {
      console.error('❌ Error getting last sync timestamp:', error);
      return null;
    }
  }

  /**
   * Checks if cloud data exists for a user
   * Useful before attempting restoration
   */
  async hasCloudData(userId: string): Promise<boolean> {
    try {
      const { data, error } = await supabase
        .from('user_data')
        .select('user_id')
        .eq('user_id', userId)
        .single();

      if (error && error.code !== 'PGRST116') {
        // PGRST116 is "not found" error, which is expected
        console.error('❌ Error checking cloud data:', error);
        return false;
      }

      return !!data;
    } catch (error) {
      console.error('❌ Error checking cloud data:', error);
      return false;
    }
  }
}

// Export singleton instance
export const supabaseSyncService = new SupabaseSyncService();

// Export default for convenience
export default supabaseSyncService;
