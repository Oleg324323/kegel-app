// User and Account Models
export interface User {
  id: string;
  email?: string;
  isAnonymous: boolean;
  accountSource: 'web' | 'app_local';
  createdAt: Date;
  subscription: SubscriptionStatus;
  preferences: UserPreferences;
}

export interface UserPreferences {
  mainGoal: 'sexLife' | 'generalHealth';
  difficultyLevel: number; // 1-6
  notificationSettings: NotificationConfig;
  privacySettings: PrivacyConfig;
  dataSync: boolean;
}

export interface SubscriptionStatus {
  isActive: boolean;
  plan: 'free' | 'weekly' | 'monthly' | 'annual';
  expiresAt?: Date;
  trialEndsAt?: Date;
}

// Workout and Exercise Models
export interface ExerciseType {
  id: string;
  name: string;
  contractTime: number; // seconds
  relaxTime: number; // seconds
  description: string;
  isUnlocked: boolean;
  unlockRequirement?: number; // sessions needed to unlock
}

export interface WorkoutSession {
  id: string;
  userId: string;
  date: Date;
  weekNumber: number;
  dayNumber: number; // sequential from first app use
  exerciseType: ExerciseTypeId;
  duration: number; // seconds
  difficultyRating: 'tooEasy' | 'fine' | 'tooHard';
  completed: boolean;
  sessionOfDay: number; // 1, 2, or 3
}

export type ExerciseTypeId = 'shortHolding' | 'trembling' | 'longHolding' | 'steadyTrembling';

// Progress Tracking Models
export interface UserProgress {
  userId: string;
  currentWeek: number;
  currentDay: number; // sequential counter from Day 1
  currentDifficulty: number;
  streakCount: number;
  totalWorkouts: number;
  lastWorkoutDate: Date;
  onboardingCompleted: boolean;
  completedVideoTutorials: number[]; // array of completed tutorial indices
  unlockedExercises: ExerciseTypeId[];
}

export interface WeekProgress {
  weekNumber: number;
  weekTitle: string;
  isUnlocked: boolean;
  dailyCompletions: DayCompletion[];
}

export interface DayCompletion {
  dayOfWeek: number; // 1-7
  dayNumber: number; // sequential from first app use
  sessionsCompleted: number; // 0-3
  date: Date;
  isToday: boolean;
}

// Tutorial System Models
export interface OnboardingState {
  userId: string;
  isCompleted: boolean;
  currentVideoIndex: number; // 0-2
  completedVideos: boolean[]; // 3 booleans for each tutorial video
  progressBarStates: boolean[]; // 3 progress bars completion status
  skipAttempts: number; // tracking user skip attempts for analytics
  lastAccessedDate: Date;
}

export interface TutorialVideo {
  id: number; // 1, 2, 3
  title: string;
  description: string;
  videoUrl?: string; // local bundle path
  isUnlocked: boolean;
  watchedToCompletion: boolean;
  skipPreventionMessage: string;
}

export interface ProTip {
  id: string;
  title: string;
  content: string;
  orderIndex: number;
  isActive: boolean;
}

// Notification Models
export interface NotificationConfig {
  enabled: boolean;
  dailySchedules: DaySchedule[];
  motivationalMessages: boolean;
  progressUpdates: boolean;
}

export interface DaySchedule {
  dayOfWeek: number; // 1-7
  timeSlots: string[]; // max 3, format: "HH:MM"
  enabled: boolean;
}

// Privacy Models
export interface PrivacyConfig {
  anonymousMode: boolean;
  dataSync: boolean;
  analytics: boolean;
  crashReports: boolean;
}

// Achievement Models
export interface Achievement {
  id: string;
  title: string;
  description: string;
  icon: string;
  unlocked: boolean;
  progress: number;
  total: number;
  unlockedAt?: Date;
}

// Mock Data
export const mockExerciseTypes: ExerciseType[] = [
  {
    id: 'shortHolding',
    name: 'Short Holding',
    contractTime: 4,
    relaxTime: 3,
    description: '4-second contract, 3-second relax cycles',
    isUnlocked: true,
  },
  {
    id: 'trembling',
    name: 'Trembling',
    contractTime: 1,
    relaxTime: 1,
    description: '1-second contract, 1-second relax cycles',
    isUnlocked: true,
  },
  {
    id: 'longHolding',
    name: 'Long Holding',
    contractTime: 8,
    relaxTime: 5,
    description: '8-second contract, 5-second relax cycles',
    isUnlocked: false,
    unlockRequirement: 5,
  },
  {
    id: 'steadyTrembling',
    name: 'Steady Trembling',
    contractTime: 3,
    relaxTime: 2,
    description: '3-second hard contract, 2-second relax cycles',
    isUnlocked: false,
    unlockRequirement: 10,
  },
];

export const mockTutorialVideos: TutorialVideo[] = [
  {
    id: 1,
    title: "First Method",
    description: "First method to locate your pelvic floor muscles. Focus on the muscles you use to stop urination midstream.",
    isUnlocked: true,
    watchedToCompletion: false,
    skipPreventionMessage: "Can't skip tutorial",
  },
  {
    id: 2,
    title: "Second Method",
    description: "Second method to locate your pelvic floor muscles. Imagine trying to prevent passing gas by tightening your muscles.",
    isUnlocked: false,
    watchedToCompletion: false,
    skipPreventionMessage: "Can't skip tutorial",
  },
  {
    id: 3,
    title: "Third Method",
    description: "Third method to locate your pelvic floor muscles. Tighten the muscles around your anus as if holding in gas.",
    isUnlocked: false,
    watchedToCompletion: false,
    skipPreventionMessage: "Can't skip tutorial",
  },
];

export const mockProTips: ProTip[] = [
  {
    id: 'tip1',
    title: "PRO TIP:",
    content: "Don't hold your breath during exercises. Breathe normally and focus on the muscle contractions.",
    orderIndex: 1,
    isActive: true,
  },
  {
    id: 'tip2',
    title: "PRO TIP:",
    content: "Start with shorter holds and gradually increase duration. Quality over quantity is key.",
    orderIndex: 2,
    isActive: true,
  },
  {
    id: 'tip3',
    title: "PRO TIP:",
    content: "Practice at the same times daily to build a consistent routine. Set reminders if needed.",
    orderIndex: 3,
    isActive: true,
  },
  {
    id: 'tip4',
    title: "PRO TIP:",
    content: "If you feel pain, stop immediately. Kegel exercises should never cause discomfort.",
    orderIndex: 4,
    isActive: true,
  },
];

export const mockWeekProgress: WeekProgress[] = [
  {
    weekNumber: 1,
    weekTitle: "First Steps to Kegel",
    isUnlocked: true,
    dailyCompletions: [
      { dayOfWeek: 1, dayNumber: 1, sessionsCompleted: 2, date: new Date('2025-01-01'), isToday: false },
      { dayOfWeek: 2, dayNumber: 2, sessionsCompleted: 1, date: new Date('2025-01-02'), isToday: false },
      { dayOfWeek: 3, dayNumber: 3, sessionsCompleted: 0, date: new Date('2025-01-03'), isToday: true },
      { dayOfWeek: 4, dayNumber: 4, sessionsCompleted: 0, date: new Date('2025-01-04'), isToday: false },
      { dayOfWeek: 5, dayNumber: 5, sessionsCompleted: 0, date: new Date('2025-01-05'), isToday: false },
      { dayOfWeek: 6, dayNumber: 6, sessionsCompleted: 0, date: new Date('2025-01-06'), isToday: false },
      { dayOfWeek: 7, dayNumber: 7, sessionsCompleted: 0, date: new Date('2025-01-07'), isToday: false },
    ],
  },
  {
    weekNumber: 2,
    weekTitle: "Mastering the Essentials",
    isUnlocked: false,
    dailyCompletions: [
      { dayOfWeek: 1, dayNumber: 8, sessionsCompleted: 0, date: new Date('2025-01-08'), isToday: false },
      { dayOfWeek: 2, dayNumber: 9, sessionsCompleted: 0, date: new Date('2025-01-09'), isToday: false },
      { dayOfWeek: 3, dayNumber: 10, sessionsCompleted: 0, date: new Date('2025-01-10'), isToday: false },
      { dayOfWeek: 4, dayNumber: 11, sessionsCompleted: 0, date: new Date('2025-01-11'), isToday: false },
      { dayOfWeek: 5, dayNumber: 12, sessionsCompleted: 0, date: new Date('2025-01-12'), isToday: false },
      { dayOfWeek: 6, dayNumber: 13, sessionsCompleted: 0, date: new Date('2025-01-13'), isToday: false },
      { dayOfWeek: 7, dayNumber: 14, sessionsCompleted: 0, date: new Date('2025-01-14'), isToday: false },
    ],
  },
  {
    weekNumber: 3,
    weekTitle: "Building Core Strength",
    isUnlocked: false,
    dailyCompletions: [
      { dayOfWeek: 1, dayNumber: 15, sessionsCompleted: 0, date: new Date('2025-01-15'), isToday: false },
      { dayOfWeek: 2, dayNumber: 16, sessionsCompleted: 0, date: new Date('2025-01-16'), isToday: false },
      { dayOfWeek: 3, dayNumber: 17, sessionsCompleted: 0, date: new Date('2025-01-17'), isToday: false },
      { dayOfWeek: 4, dayNumber: 18, sessionsCompleted: 0, date: new Date('2025-01-18'), isToday: false },
      { dayOfWeek: 5, dayNumber: 19, sessionsCompleted: 0, date: new Date('2025-01-19'), isToday: false },
      { dayOfWeek: 6, dayNumber: 20, sessionsCompleted: 0, date: new Date('2025-01-20'), isToday: false },
      { dayOfWeek: 7, dayNumber: 21, sessionsCompleted: 0, date: new Date('2025-01-21'), isToday: false },
    ],
  },
];

export const mockAchievements: Achievement[] = [
  {
    id: 'first_session',
    title: 'First Steps',
    description: 'Complete your first session',
    icon: 'play-circle',
    unlocked: true,
    progress: 1,
    total: 1,
    unlockedAt: new Date('2025-01-01'),
  },
  {
    id: 'week_streak',
    title: 'Week Warrior',
    description: 'Complete 7 days in a row',
    icon: 'flame',
    unlocked: false,
    progress: 3,
    total: 7,
  },
  {
    id: 'consistency',
    title: 'Consistency King',
    description: 'Complete 30 sessions',
    icon: 'trophy',
    unlocked: false,
    progress: 13,
    total: 30,
  },
  {
    id: 'all_exercises',
    title: 'Exercise Master',
    description: 'Try all 4 exercise types',
    icon: 'fitness',
    unlocked: false,
    progress: 2,
    total: 4,
  },
];

export const mockUserProgress: UserProgress = {
  userId: 'anonymous_user_123',
  currentWeek: 1,
  currentDay: 3,
  currentDifficulty: 1,
  streakCount: 3,
  totalWorkouts: 13,
  lastWorkoutDate: new Date('2025-01-02'),
  onboardingCompleted: true,
  completedVideoTutorials: [1, 2, 3],
  unlockedExercises: ['shortHolding', 'trembling'],
};

export const mockUser: User = {
  id: 'anonymous_user_123',
  isAnonymous: true,
  accountSource: 'app_local',
  createdAt: new Date('2025-01-01'),
  subscription: {
    isActive: false,
    plan: 'free',
  },
  preferences: {
    mainGoal: 'sexLife',
    difficultyLevel: 1,
    notificationSettings: {
      enabled: true,
      dailySchedules: [
        {
          dayOfWeek: 1,
          timeSlots: ['09:00', '13:00', '19:00'],
          enabled: true,
        },
        {
          dayOfWeek: 2,
          timeSlots: ['09:00', '13:00', '19:00'],
          enabled: true,
        },
        {
          dayOfWeek: 3,
          timeSlots: ['09:00', '13:00', '19:00'],
          enabled: true,
        },
        {
          dayOfWeek: 4,
          timeSlots: ['09:00', '13:00', '19:00'],
          enabled: true,
        },
        {
          dayOfWeek: 5,
          timeSlots: ['09:00', '13:00', '19:00'],
          enabled: true,
        },
        {
          dayOfWeek: 6,
          timeSlots: ['09:00', '13:00', '19:00'],
          enabled: true,
        },
        {
          dayOfWeek: 7,
          timeSlots: ['09:00', '13:00', '19:00'],
          enabled: true,
        },
      ],
      motivationalMessages: false,
      progressUpdates: true,
    },
    privacySettings: {
      anonymousMode: true,
      dataSync: false,
      analytics: true,
      crashReports: true,
    },
    dataSync: false,
  },
}; 