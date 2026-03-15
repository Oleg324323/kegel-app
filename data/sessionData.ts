/**
 * Shared session data module for workout and exercise screens
 * Single source of truth for session progress data
 */

// Session data for specific days (keeping existing progress)
export const sessionData: { [key: number]: number } = {
  1: 1,  // Day 1 has 1 session
  2: 3,  // Day 2 has 3 sessions  
  30: 2, // Day 30 has 2 sessions
  4: 4,  // Day 4 has 4 sessions
  19: 1, // Day 19 has 1 session
};

/**
 * Get session count for today's date
 * @returns Number of sessions completed today (0 if no data)
 */
export const getTodaySessionCount = (): number => {
  const today = new Date();
  const dayNumber = today.getDate();
  return sessionData[dayNumber] || 0;
};

/**
 * Get session count for a specific day number
 * @param dayNumber - Day of the month (1-31)
 * @returns Number of sessions completed for that day (0 if no data)
 */
export const getSessionCountForDay = (dayNumber: number): number => {
  return sessionData[dayNumber] || 0;
};