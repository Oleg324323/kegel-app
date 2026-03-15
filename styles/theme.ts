// Dark Mode Color palette for Kegel Doctor app
export const Colors = {
  // ===========================================
  // PRIMARY BRAND COLORS
  // ===========================================
  primary: '#B11F1F',        // Main brand blue - primary buttons, active nav items, primary actions
  primaryDark: '#2980b9',    // Darker blue variant - hover states, pressed buttons
  primaryLight: '#5dade2',   // Lighter blue variant - secondary actions, highlights
  
  // ===========================================
  // BACKGROUND COLORS
  // ===========================================
  background: '#030915',     // Main app background - all screen backgrounds
  backgroundDark: '#0a0a0a', // Deepest dark - gradient starts, modal overlays
  backgroundLight: '#2d2d2d', // Lighter dark sections - exercise selectors, video placeholders, input backgrounds
  
  // ===========================================
  // TEXT COLORS
  // ===========================================
  textPrimary: '#E5E5E5',    // Primary text - main headings, important text, active states
  textSecondary: '#9CA3AF',  // Secondary text - descriptions, labels, inactive nav text
  textLight: '#707070',      // Light text - placeholder text, disabled states, very secondary info
  textDark: '#2c3e50',       // Dark text - for light backgrounds (not used in dark mode)
  textWhite: '#E5E5E5',      // White text - button text, contrast text
  
  // ===========================================
  // BORDER & DIVIDER COLORS
  // ===========================================
  border: '#333333',         // Standard borders - card borders, navigation borders, dividers
  borderDark: '#404040',     // Lighter border variant - hover states, active borders
  borderLight: '#252525',    // Darker border variant - subtle dividers
  
  // ===========================================
  // SEMANTIC COLORS
  // ===========================================
  // Success & Progress Colors
  success: '#2ecc71',        // Success states - completed exercises, progress fills, positive actions
  successLight: '#58d68d',   // Light success - hover states, secondary success indicators
  
  // Warning & Alert Colors
  warning: '#f39c12',        // Warning states - caution indicators, pending actions
  warningLight: '#f8c471',   // Light warning - hover states, secondary warnings
  
  // Error & Accent Colors
  accent: '#e74c3c',         // Error/alert states - contract phase, delete actions, errors
  accentLight: '#ec7063',    // Light accent - hover states, secondary alerts
  
  // ===========================================
  // EXERCISE-SPECIFIC COLORS
  // ===========================================
  exerciseContract: '#e74c3c',  // Contract phase indicator - timer backgrounds, contract buttons
  exerciseRelax: '#2ecc71',     // Relax phase indicator - timer backgrounds, relax buttons
  
  // ===========================================
  // PROGRESS & STREAK COLORS
  // ===========================================
  streakPrimary: '#e74c3c',     // Streak flame color - main streak indicators
  streakSecondary: '#c0392b',   // Darker streak color - gradient endings, secondary streak elements
  
  // ===========================================
  // GRADIENT COLORS
  // ===========================================
  gradientStart: '#1a1a1a',  // Gradient start - onboarding backgrounds, modal backgrounds
  gradientEnd: '#B11F1F',    // Gradient end - onboarding backgrounds, hero sections
  gradientDark: '#0a0a0a',   // Deep gradient - exercise screen backgrounds, overlay backgrounds
  
  // ===========================================
  // NAVIGATION & UI ELEMENT COLORS
  // ===========================================
  navActive: '#B11F1F',      // Active navigation item - active tab icons and text
  navInactive: '#b0b0b0',    // Inactive navigation item - inactive tab icons and text
  navBorder: '#282B32',      // Navigation borders - bottom navigation borders
  
  // ===========================================
  // BUTTON COLORS
  // ===========================================
  buttonPrimary: '#B11F1F',     // Primary buttons - start workout, complete actions
  buttonSecondary: '#2d2d2d',   // Secondary buttons - cancel, back, neutral actions
  buttonSuccess: '#2ecc71',     // Success buttons - start exercise, positive actions
  buttonDanger: '#e74c3c',      // Danger buttons - pause, stop, delete actions
  
  // ===========================================
  // FORM & INPUT COLORS
  // ===========================================
  inputBackground: '#2d2d2d',   // Input field backgrounds - text inputs, selectors
  inputBorder: '#333333',       // Input field borders - default state borders
  inputBorderFocus: '#B11F1F',  // Input field focus borders - active input borders
  inputPlaceholder: '#707070',  // Input placeholder text - placeholder and hint text
  
  // ===========================================
  // PROGRESS & INDICATOR COLORS
  // ===========================================
  progressTrack: '#2d2d2d',     // Progress bar track - background of progress bars
  progressFill: '#B11F1F',      // Progress bar fill - active progress fill
  progressComplete: '#2ecc71',  // Completed progress - finished sessions, achievements
  
  // ===========================================
  // CALENDAR & DAY COLORS
  // ===========================================
  dayWithThreeSessions: '#0095E0',        // 
  dayWithTwoSessions: '#00D14B',          // 
  dayWithOneSession: '#DDA800',      // 
  dayText: '#6B7280',           // Day text color - day numbers in calendar
  
  // ===========================================
  // ACHIEVEMENT & UNLOCK COLORS
  // ===========================================
  achievementLocked: '#1e1e1e',    // Locked achievement background - unearned achievements
  achievementUnlocked: '#fff9e6',  // Unlocked achievement background - earned achievements
  achievementBorder: '#f39c12',    // Achievement border - unlocked achievement borders
  
  // ===========================================
  // MODAL & OVERLAY COLORS
  // ===========================================
  modalBackground: 'rgba(0, 0, 0, 0.8)',  // Modal overlay background - modal backgrounds
  modalContent: '#1e1e1e',                 // Modal content background - modal card backgrounds
  
  // ===========================================
  // SHADOW & ELEVATION COLORS
  // ===========================================
  shadowColor: '#000',          // Shadow color - all card and element shadows
  shadowDark: '#000',           // Dark shadow - elevated elements, modals
  
  // ===========================================
  // SPECIAL INDICATOR COLORS
  // ===========================================
  dotDefault: '#2d2d2d',        // Default dot color - progress dots, pagination dots
  dotActive: '#B11F1F',         // Active dot color - active progress dots
  dotCompleted: '#2ecc71',      // Completed dot color - finished session dots
  
  // ===========================================
  // SWITCH & TOGGLE COLORS
  // ===========================================
  switchTrack: '#2d2d2d',       // Switch track background - toggle switch backgrounds
  switchThumb: '#B11F1F',       // Switch thumb color - toggle switch handles
  switchActive: '#B11F1F',      // Active switch color - enabled toggle switches
  
  // ===========================================
  // ICON COLORS
  // ===========================================
  iconPrimary: '#E5E5E5',       // Primary icon color - main icons, active icons
  iconSecondary: '#b0b0b0',     // Secondary icon color - inactive icons, secondary actions
  iconAccent: '#B11F1F',        // Accent icon color - highlighted icons, active states
  iconDisabled: '#707070',      // Disabled icon color - disabled state icons
  
  // ===========================================
  // EXERCISE CARD COLORS
  // ===========================================
  cardSelected: 'rgba(255, 255, 255, 0.2)',  // Selected exercise card - active exercise selection
  cardUnselected: 'rgba(255, 255, 255, 0.1)', // Unselected exercise card - inactive exercise options
  cardLocked: 'rgba(255, 255, 255, 0.05)',    // Locked exercise card - unavailable exercises
  
  // ===========================================
  // ONBOARDING COLORS
  // ===========================================
  onboardingProgress: '#333333',     // Onboarding progress track - tutorial progress background
  onboardingProgressFill: '#B11F1F', // Onboarding progress fill - tutorial progress fill
  
  // ===========================================
  // STATISTICS COLORS
  // ===========================================
  statsPrimary: '#B11F1F',      // Primary stats color - main statistics
  statsSecondary: '#2ecc71',    // Secondary stats color - secondary statistics
  statsBackground: '#1e1e1e',   // Stats card background - statistics card backgrounds
};

// Typography scales
export const Typography = {
  // Font sizes
  fontSize: {
    xs: 10,
    sm: 12,
    md: 14,
    lg: 16,
    xl: 18,
    xxl: 20,
    xxxl: 24,
    heading: 28,
    title: 32,
    display: 48,
  },
  
  // Font weights
  fontWeight: {
    normal: '400',
    medium: '500',
    semibold: '600',
    bold: '700',
  },
  
  // Line heights
  lineHeight: {
    xs: 12,
    sm: 16,
    md: 20,
    lg: 24,
    xl: 28,
    xxl: 32,
  },
};

// Spacing system
export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  huge: 48,
  giant: 64,
};

// Border radius
export const BorderRadius = {
  sm: 4,
  md: 8,
  lg: 12,
  xl: 16,
  xxl: 20,
  round: 50,
};

// Shadows
export const Shadows = {
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 1,
  },
  md: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  lg: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  xl: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 8,
  },
};

// Common styles
export const CommonStyles = {
  // Cards
  card: {
    borderRadius: BorderRadius.xl,
    padding: Spacing.xl,
    ...Shadows.md,
  },
  
  // Buttons
  buttonPrimary: {
    backgroundColor: Colors.primary,
    borderRadius: BorderRadius.lg,
    paddingVertical: Spacing.lg,
    paddingHorizontal: Spacing.xl,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  
  buttonSecondary: {
    backgroundColor: Colors.background,
    borderRadius: BorderRadius.lg,
    paddingVertical: Spacing.lg,
    paddingHorizontal: Spacing.xl,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  
  // Text styles
  textHeading: {
    fontSize: Typography.fontSize.heading,
    fontWeight: Typography.fontWeight.bold,
    color: Colors.textPrimary,
    lineHeight: Typography.lineHeight.xl,
  },
  
  textTitle: {
    fontSize: Typography.fontSize.title,
    fontWeight: Typography.fontWeight.bold,
    color: Colors.textPrimary,
    lineHeight: Typography.lineHeight.xxl,
  },
  
  textBody: {
    fontSize: Typography.fontSize.lg,
    fontWeight: Typography.fontWeight.normal,
    color: Colors.textPrimary,
    lineHeight: Typography.lineHeight.lg,
  },
  
  textSecondary: {
    fontSize: Typography.fontSize.md,
    fontWeight: Typography.fontWeight.normal,
    color: Colors.textSecondary,
    lineHeight: Typography.lineHeight.md,
  },
  
  textSmall: {
    fontSize: Typography.fontSize.sm,
    fontWeight: Typography.fontWeight.normal,
    color: Colors.textSecondary,
    lineHeight: Typography.lineHeight.sm,
  },
  
  // Input styles
  input: {
    borderRadius: BorderRadius.lg,
    paddingVertical: Spacing.lg,
    paddingHorizontal: Spacing.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    fontSize: Typography.fontSize.lg,
    color: Colors.textPrimary,
  },
  
  // Container styles
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  
  // Navigation styles
  navItem: {
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    paddingVertical: Spacing.sm,
  },
  
  navText: {
    fontSize: Typography.fontSize.sm,
    fontWeight: Typography.fontWeight.medium,
    color: Colors.textSecondary,
    marginTop: Spacing.xs,
  },
  
  navTextActive: {
    color: Colors.primary,
  },
};

// Exercise specific styles
export const ExerciseStyles = {
  // Timer styles
  timerContainer: {
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    marginVertical: Spacing.xxxl,
  },
  
  timerCircle: {
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  
  timerText: {
    fontSize: Typography.fontSize.display,
    fontWeight: Typography.fontWeight.bold,
    color: Colors.textWhite,
  },
  
  // Exercise button styles
  exerciseButton: {
    backgroundColor: Colors.primary,
    borderRadius: BorderRadius.lg,
    paddingVertical: Spacing.lg,
    paddingHorizontal: Spacing.xl,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    flexDirection: 'row' as const,
  },
  
  exerciseButtonText: {
    fontSize: Typography.fontSize.xl,
    fontWeight: Typography.fontWeight.semibold,
    color: Colors.textWhite,
    marginLeft: Spacing.sm,
  },
  
  // Phase indicators
  contractPhase: {
    backgroundColor: Colors.exerciseContract,
  },
  
  relaxPhase: {
    backgroundColor: Colors.exerciseRelax,
  },
};

// Progress specific styles
export const ProgressStyles = {
  // Streak card
  streakCard: {
    borderRadius: BorderRadius.xl,
    ...Shadows.lg,
  },
  
  streakGradient: {
    borderRadius: BorderRadius.xl,
    padding: Spacing.xl,
  },
  
  streakNumber: {
    fontSize: Typography.fontSize.display,
    fontWeight: Typography.fontWeight.bold,
    color: Colors.textWhite,
  },
  
  // Progress bars
  progressBar: {
    height: 8,
    backgroundColor: Colors.background,
    borderRadius: BorderRadius.sm,
    overflow: 'hidden' as const,
  },
  
  progressFill: {
    height: '100%',
    backgroundColor: Colors.primary,
    borderRadius: BorderRadius.sm,
  },
  
  // Completion indicators
  completionCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.background,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  
  completionCircleActive: {
    backgroundColor: Colors.primary,
  },
  
  completionCircleToday: {
    backgroundColor: Colors.primary,
    transform: [{ scale: 1.2 }],
  },
};

// Accessibility improvements
export const AccessibilityStyles = {
  // High contrast mode support
  highContrast: {
    borderWidth: 2,
    borderColor: Colors.textPrimary,
  },
  
  // Focus indicators
  focusIndicator: {
    borderWidth: 2,
    borderColor: Colors.primary,
  },
  
  // Minimum touch target size (44px)
  minTouchTarget: {
    minWidth: 44,
    minHeight: 44,
  },
};

// Animation durations
export const AnimationDurations = {
  fast: 150,
  medium: 300,
  slow: 500,
  veryslow: 1000,
};

// Responsive breakpoints
export const Breakpoints = {
  sm: 576,
  md: 768,
  lg: 992,
  xl: 1200,
};

// Export theme object
export const Theme = {
  Colors,
  Typography,
  Spacing,
  BorderRadius,
  Shadows,
  CommonStyles,
  ExerciseStyles,
  ProgressStyles,
  AccessibilityStyles,
  AnimationDurations,
  Breakpoints,
};

export default Theme; 