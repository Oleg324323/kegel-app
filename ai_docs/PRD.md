# Kegel Doctor: Men's Health ED Coach
## Product Requirements Document (PRD)

**Version:** 1.0  
**Date:** June 30, 2025  
**Target Launch:** iOS MVP in 1 month  

---

## 1. Executive Summary

### Product Overview
Kegel Doctor is a privacy-focused iOS mobile application that helps men aged 40+ improve erectile dysfunction (ED) symptoms through clinically-proven pelvic floor exercises. The app provides guided Kegel exercise routines with progressive difficulty, personalized coaching, and discrete progress tracking.

### Value Proposition
- **70%+ clinically-proven improvement rate** through pelvic floor strengthening
- **Cost-effective alternative** to $700-$8,400 annual medication costs
- **First improvements in 6-8 weeks** with just 5-10 minutes daily
- **Privacy-first design** with discrete notifications and optional fake app icons
- **No side effects** unlike medication-based treatments

### Business Model
Freemium subscription app with pricing strategy:
- $9.99/week (7-day trial)
- $19.99/month (3-day trial)  
- $49.99/annual (7-day trial)

---

## 2. Target Audience

### Primary Users (ICP)
- **Demographics:** Men aged 40+ primarily in USA and Europe
- **Health Status:** Experiencing ED symptoms (40% of men in 40s, increasing 10% per decade)
- **Characteristics:** Privacy-conscious, seeking alternatives to medication, willing to invest in health improvement
- **Platform Preference:** iOS users (higher disposable income, privacy-focused)

### Market Size
- 40% of men in their 40s experience ED
- Market grows 10% per decade of life
- Targeting English-speaking markets initially

---

## 3. Core Features & Functionality

### 3.1 MVP Features (1-Month Launch)

#### Onboarding & Tutorial System
- **Three-part video tutorial** presented as Instagram-style stories
- **Progressive unlocking:** Videos unlock sequentially, with skip prevention
- **Instagram-style interface:** Right-side tap attempts to skip but shows "Can't skip tutorial" notification
- **Visual progress tracking:** 3 progress bars at top showing completion status
- **Tutorial content:**
  - Video 1: First method to locate pelvic floor muscles
  - Video 2: Second method to locate pelvic floor muscles  
  - Video 3: Third method to locate pelvic floor muscles
- **Card-based interface:** 3 cards with titles, text and pictures (images appear when available)
- **Automatic progression:** After completing all 3 videos, user automatically enters main workout screen
- **Optional email sign-in** for account sync (no sign-up in app)

**Acceptance Criteria:**
- Right-side screen tap shows skip prevention notification instead of advancing
- Videos must be watched to completion for progression
- Skip attempt triggers user-friendly "Can't skip tutorial" message
- Progress bars fill sequentially as videos are completed
- Cards unlock visually with images appearing when ready
- Completed cards remove images and mark as done
- App works fully without account (local data only)
- Email sign-in works passwordless for existing accounts
- Users can skip account sync and use app anonymously

#### Core Workout Experience
**Main Workout Screen Layout:**
- **Default landing screen** after onboarding completion and on app restart
- **Schedule notification button** in top-right corner leading to notification settings

**Week Selection Section:**
- **Week progression display** with descriptive titles ("First Steps to Kegel", "Mastering the Essentials", "Building Core Strength")
- **Horizontal swipe navigation** between weeks (cannot swipe left from Week 1)
- **Weekly calendar view** showing 7 days with completion indicators
- **Completion circles** above each day (0-3 circles indicating sessions completed that day)
- **Current day highlighting** with enlarged display and enlarged circles
- **Automatic day selection** based on system time/date

**Training Day Cards Section:**
- **Horizontal swipeable cards** (cannot swipe left from Day 1)
- **Session completion indicator:** Fancy circle showing 0/2, 1/2, 2/2, or 3/2 session status
- **Training day counter:** Sequential numbering starting from first app use (Day 1 to 99999)
- **Daily goal messaging:** "Complete 2 sessions a day to finish the training day"
- **Session duration indicator:** Always shows "3 min" with time icon
- **Primary CTA button:** Large "Start Session" button leading to exercise interface

**Pro Tips Section:**
- **Horizontal swipeable tip cards** (cannot swipe left from first tip)
- **Tip header:** "PRO TIP:" label on each card
- **Educational content:** Exercise technique and motivation tips
- **Card position indicator:** Circle indicators at bottom showing current tip position

**Exercise Session Interface:**
- **Four exercise types with progressive unlocking:**
  - Short Holding: 4-second contract, 3-second relax cycles (available from start)
  - Trembling: 1-second contract, 1-second relax cycles (available from start)
  - Long Holding: 8-second contract, 5-second relax cycles (unlocks after completing sessions)
  - Steady Trembling: 3-second hard contract, 2-second relax cycles (unlocks after completing sessions)
- **Progressive exercise unlocking** based on session completion milestones
- **Adaptive difficulty** based on user feedback (Too Easy/Fine/Too Hard)
- **Exercise instruction tooltips** with proper technique guidance for each exercise type

**Acceptance Criteria:**
- Workout sessions run without internet connection
- Timer accuracy within 100ms
- Difficulty automatically adjusts based on user rating
- Exercise instructions accessible during workout for all exercise types
- Progress saves locally and syncs to cloud
- Week progression unlocks based on completion
- Day selection reflects current system date
- Session completion properly updates circle indicators
- New exercise types unlock based on session completion milestones
- Exercise progression system tracks which exercises are available to each user

#### Basic Progress Tracking
- **Workout completion tracking** per day
- **Streak counter** with visual progress indicators
- **Weekly progress overview** 
- **Difficulty level display** with current progression status

**Acceptance Criteria:**
- Progress data persists across app sessions
- Streak calculations accurate across timezone changes
- Historical data viewable for current week
- Data syncs across user devices

#### Notification System (Basic)
- **Customizable workout reminders** 
- **Up to 3 daily notifications** with custom timing
- **Day-specific scheduling** (different times for different days)
- **Privacy-conscious messaging** ("Time for your daily routine")

**Acceptance Criteria:**
- Notifications work when app is closed
- Users can set different schedules per day of week
- Notification text remains discrete and private
- Settings persist across app updates

### 3.2 V2 Features (Future Releases)

#### Advanced Analytics
- **Detailed onboarding funnel analysis**
- **User behavior tracking** (exercise completion rates, drop-off points)
- **A/B testing infrastructure** for pricing and features

#### Enhanced Progress Tracking
- **Advanced streak management** with checkpoint system
- **Trophy/achievement system** with milestone rewards
- **Performance measurements** with graphical progress display
- **Detailed exercise history** with trend analysis for all four exercise types
- **Exercise unlock achievements** celebrating new exercise type availability
- **Cross-device sync** for users with accounts
- **Data export** options for personal tracking

#### Privacy & Customization
- **Fake app icon options** (Calculator, Phone, etc.)
- **Enhanced notification types** (streak warnings, re-engagement)
- **Goal customization** (improve sex life vs. general health)

#### Social Features
- **Anonymous progress comparison**
- **Community challenges** (maintaining privacy)

---

## 4. Technical Stack Recommendations

### 4.1 Frontend (Cross-Platform App)
**Recommended:** React Native with Expo
- **Rationale:** Single codebase for faster Android expansion while maintaining native performance
- **Benefits:** Excellent documentation, hot reloading, extensive library ecosystem, easy deployment
- **iOS-first approach:** Deploy to iOS App Store initially, Android release ready with minimal additional work
- **Native modules:** Access to iOS-specific features (custom app icons, precise timers, local notifications)

### 4.2 Backend Services
**Recommended:** Firebase Suite + Local-First Architecture
- **Authentication:** Simple email lookup (no passwords) + anonymous mode
- **Database:** Firestore for synced user profiles (optional)
- **Local Storage:** Primary data storage with optional cloud sync
- **Analytics:** Firebase Analytics for basic user behavior tracking
- **Hosting:** Firebase Hosting for landing page integration

**Benefits for Solo Developer:**
- Minimal authentication complexity
- Local-first approach reduces server dependencies
- Users can use app without accounts
- Built-in security and scaling for web subscriptions
- Strong documentation and community
- Cross-platform compatibility (iOS/Android ready)

### 4.3 Subscription Management
**Recommended:** RevenueCat
- **iOS subscriptions:** Complete App Store integration
- **Analytics:** Built-in subscription analytics
- **Webhook integration:** Sync with Firebase for subscription status
- **Future expansion:** Easy Android integration when ready

### 4.4 Payment Processing (Web)
**Recommended:** Stripe
- **Landing page subscriptions:** Handle web-based sign-ups
- **Webhook integration:** Sync subscription status with RevenueCat/Firebase
- **International support:** Multi-currency for USA/Europe markets

### 4.5 Video Content Storage
**Recommended:** Local App Bundle Storage
- **Content volume:** 6-10 minutes of 1080p video (optimized)
- **Delivery method:** Bundle with app installation
- **Benefits:** Offline access, privacy, simple architecture
- **Optimization:** H.264 compression for size efficiency

### 4.6 Local Data Storage & User Identification
**Recommended:** SQLite + AsyncStorage + iOS Keychain
- **Anonymous User ID:** Custom UUID generated on first launch, stored in iOS Keychain
- **Local storage:** SQLite for workout data, AsyncStorage for preferences
- **Data persistence:** UUID survives app deletion/reinstall (no user consent required)
- **Cloud sync:** Optional Firebase sync using anonymous UUID as identifier
- **Cross-platform:** UUID approach works for both iOS and future Android expansion

---

## 5. Data Architecture

### 5.1 User Profile Schema
```
User {
  id: UUID
  email: String (unique, optional)
  isAnonymous: Boolean
  accountSource: Enum (web, app_local)
  createdAt: Date
  subscription: SubscriptionStatus
  preferences: UserPreferences
}

UserPreferences {
  mainGoal: Enum (sexLife, generalHealth)
  difficultyLevel: Int (1-6)
  notificationSettings: NotificationConfig
  privacySettings: PrivacyConfig
  dataSync: Boolean (user choice to sync with cloud)
}
```

### 5.2 Progress Tracking Schema
```
WorkoutSession {
  id: UUID
  userId: UUID
  date: Date
  weekNumber: Int
  dayNumber: Int (sequential from first app use)
  exerciseType: Enum (shortHolding, trembling, longHolding, steadyTrembling)
  duration: Int (seconds)
  difficultyRating: Enum (tooEasy, fine, tooHard)
  completed: Boolean
  sessionOfDay: Int (1, 2, or 3 - which session of the day)
}

UserProgress {
  userId: UUID
  currentWeek: Int
  currentDay: Int (sequential counter from Day 1)
  currentDifficulty: Int
  streakCount: Int
  totalWorkouts: Int
  lastWorkoutDate: Date
  onboardingCompleted: Boolean
  completedVideoTutorials: [Int] (array of completed tutorial indices)
  unlockedExercises: [ExerciseType] (tracks which exercises user has unlocked)
}

ExerciseUnlock {
  exerciseType: Enum (shortHolding, trembling, longHolding, steadyTrembling)
  isUnlocked: Boolean
  unlockRequirement: Int (number of sessions needed to unlock)
  unlockedAt: Date (when exercise was unlocked)
}

WeekProgress {
  weekNumber: Int
  weekTitle: String ("First Steps to Kegel", "Mastering the Essentials", etc.)
  isUnlocked: Boolean
  dailyCompletions: [DayCompletion] (7 days)
}

DayCompletion {
  dayOfWeek: Int (1-7)
  sessionsCompleted: Int (0-3)
  date: Date
}
```

### 5.4 Tutorial System Schema
```
OnboardingState {
  userId: UUID
  isCompleted: Boolean
  currentVideoIndex: Int (0-2)
  completedVideos: [Boolean] (3 booleans for each tutorial video)
  progressBarStates: [Boolean] (3 progress bars completion status)
  skipAttempts: Int (tracking user skip attempts for analytics)
  lastAccessedDate: Date
}

TutorialVideo {
  id: Int (1, 2, 3)
  title: String
  description: String
  videoUrl: String (local bundle path)
  isUnlocked: Boolean
  watchedToCompletion: Boolean
  skipPreventionMessage: String ("Can't skip tutorial")
}

ProTip {
  id: UUID
  title: String ("PRO TIP:")
  content: String
  orderIndex: Int
  isActive: Boolean
}
```
### 5.5 Notification Configuration
```
NotificationConfig {
  enabled: Boolean
  dailySchedules: [DaySchedule]
}

DaySchedule {
  dayOfWeek: Int (1-7)
  timeSlots: [Time] (max 3)
  enabled: Boolean
}
```

---

## 6. User Experience Design Principles

### 6.1 Privacy-First Design
- **Anonymous by default** - app works fully without account creation
- **Passwordless access** for existing accounts (email lookup only)
- **Local data storage** as primary option with optional cloud sync
- **Discrete app appearance** with professional, medical-focused branding
- **Private notifications** using euphemistic language
- **No forced registration** - users choose when/if to sync data

### 6.2 Simplicity & Focus
- **Single primary action** per screen (large "Start Training" button)
- **Minimal navigation** with 3-tab structure (Workout, Progress, Profile)
- **Clear visual hierarchy** with exercise timing prominently displayed
- **Progressive disclosure** of advanced features

### 6.3 Motivation & Engagement
- **Immediate feedback** during and after workouts
- **Streak visualization** to encourage consistency
- **Adaptive difficulty** to maintain challenge without frustration
- **Professional credibility** through doctor-led content

### 6.4 Accessibility Considerations
- **Large touch targets** for 40+ demographic
- **High contrast design** for readability
- **Audio cues** for exercise timing (optional)
- **Simple navigation patterns** familiar to iOS users

---

## 7. Security & Privacy Requirements

### 7.1 Data Protection
- **HIPAA-compliant data handling** for health information
- **End-to-end encryption** for sensitive user data
- **Local storage preference** with opt-in cloud sync
- **Automatic data deletion** upon account closure

### 7.2 Authentication Security
- **Passwordless email authentication** for existing accounts only
- **Email validation** to check if account exists in system
- **Anonymous mode** as default (no authentication required)
- **Local data encryption** for anonymous users
- **Optional cloud sync** with user consent
- **Session management** with automatic timeout for signed-in users

### 7.3 Privacy Compliance
- **GDPR compliance** for European users
- **Clear privacy policy** with plain language explanations
- **Granular data permissions** with user control
- **Anonymous analytics** with opt-out capability

---

## 8. Development Phases & Timeline

### 8.1 Week 1: Foundation & Setup
**Days 1-2: Project Setup**
- React Native with Expo initialization
- Firebase project configuration
- RevenueCat integration setup
- Anonymous UUID generation and Keychain storage setup
- Local storage setup (AsyncStorage + SQLite)

**Days 3-7: Core UI Framework**
- Main navigation structure (3 tabs) using React Navigation
- Instagram-style story onboarding with 3 sequential video tutorials
- Skip prevention system with notification feedback ("Can't skip tutorial")
- Progressive video unlocking system with visual progress bars
- Card-based tutorial interface with dynamic image loading
- Basic workout timer interface
- Week selection with horizontal swiping and completion indicators
- Training day cards with session tracking (0/2, 1/2, 2/2, 3/2)
- Pro tips carousel with swipeable cards
- Optional email sign-in flow (passwordless)
- Anonymous mode setup (default experience with Keychain UUID)

### 8.2 Week 2: Core Workout Functionality
**Days 8-10: Exercise Engine**
- Workout session management for four exercise types
- Timer functionality with precision for different exercise patterns
- Exercise progression logic with unlocking system
- Progressive exercise availability based on session completion
- Difficulty adjustment algorithm across all exercise types

**Days 11-14: User Interface Polish**
- Instagram-style video player for onboarding tutorials
- Week progression interface with descriptive titles and completion tracking
- Training day cards with animated completion circles
- Pro tips carousel with smooth horizontal scrolling
- Weekly calendar view with day highlighting and circle indicators
- Session completion state management (0/2, 1/2, 2/2, 3/2)
- Responsive design optimization for different screen sizes

### 8.3 Week 3: Data & Sync
**Days 15-17: Data Management**
- SQLite database implementation with react-native-sqlite-storage
- Anonymous UUID system with iOS Keychain storage (react-native-keychain)
- Local-first data architecture (works without internet)
- Optional Firebase integration for cloud sync using anonymous UUID
- Account linking for web subscribers via email lookup

**Days 18-21: Subscription Integration**
- RevenueCat setup with anonymous UUID as App User ID
- Anonymous user subscription handling (no account required)
- Web-to-app account linking via email lookup
- Subscription status persistence using Keychain UUID
- Trial period handling for both anonymous and registered users

### 8.4 Week 4: Polish & Launch Prep
**Days 22-24: Notifications & Final Features**
- React Native push notifications (react-native-push-notification)
- Local notification scheduling for both platforms
- Privacy-conscious messaging
- User preferences management
- Final UI/UX polish

**Days 25-28: Testing & Deployment**
- Comprehensive testing across iOS devices and simulators
- iOS App Store submission preparation
- Android Play Store preparation (ready for quick deployment)
- Landing page integration testing
- Beta testing with target users

---

## 9. Technical Challenges & Solutions

### 9.1 Challenge: Precise Exercise Timing Across Platforms
**Problem:** Need millisecond accuracy for exercise intervals on both iOS and Android
**Solution:** Use React Native's InteractionManager and setTimeout with background timer handling via react-native-background-timer

### 9.2 Challenge: Cross-Platform Local Data Storage
**Problem:** Need reliable offline data storage that works on both platforms
**Solution:** SQLite with react-native-sqlite-storage for structured data, AsyncStorage for preferences, automatic cloud sync when available

### 9.3 Challenge: Persistent Anonymous User Identification
**Problem:** Need to remember user data after app deletion/reinstall without requiring accounts
**Solution:** Generate UUID on first launch, store in iOS Keychain (persists through uninstall), use as RevenueCat App User ID

### 9.4 Challenge: Anonymous User Subscriptions
**Problem:** Handle subscriptions for users without traditional accounts
**Solution:** Use Keychain UUID as RevenueCat App User ID, subscription status tied to persistent anonymous identity

### 9.5 Challenge: Web-to-App Account Linking
**Problem:** Users subscribe on web then want to access premium features in app
**Solution:** Email lookup system that links web subscription to anonymous UUID, RevenueCat alias management

### 9.6 Challenge: Subscription Sync Across Platforms
**Problem:** Anonymous users may subscribe in-app, web users may want app access
**Solution:** RevenueCat handles both anonymous UUID (app) and email (web) identities, webhook sync between platforms

### 9.7 Challenge: Cross-Platform Data Persistence
**Problem:** Need persistent user identity that works across iOS and future Android
**Solution:** Keychain UUID for iOS, equivalent secure storage for Android, both sync to Firebase with same identifier

### 9.8 Challenge: Cross-Platform Offline Functionality
**Problem:** App must work without internet connection and without accounts
**Solution:** Local-first architecture with SQLite, AsyncStorage for all user data, Keychain UUID for persistence, optional cloud sync

### 9.7 Challenge: Cross-Platform Notification Scheduling
**Problem:** Different notification systems and scheduling capabilities between iOS and Android
**Solution:** react-native-push-notification library with platform-specific handling, local notification management for complex scheduling

### 9.8 Challenge: Privacy-Conscious Analytics
**Problem:** Need user behavior insights while respecting privacy for anonymous users
**Solution:** Anonymous event tracking via Firebase Analytics, opt-in analytics, no personally identifiable information, anonymous user ID tracking

---

## 10. Success Metrics & KPIs

### 10.1 MVP Success Criteria (Month 1)
- **App Store approval** within first submission
- **User acquisition:** 100+ downloads in first week
- **Technical stability:** <1% crash rate
- **User engagement:** 60%+ complete onboarding tutorial
- **Subscription conversion:** 15%+ trial-to-paid conversion

### 10.2 Business Metrics (3-Month Horizon)
- **Monthly Recurring Revenue (MRR):** $10,000
- **Customer Acquisition Cost (CAC):** <$50
- **Lifetime Value (LTV):** >$150
- **Retention:** 40%+ weekly active users
- **User satisfaction:** 4.5+ App Store rating

### 10.3 Health Outcome Metrics (6-Month Horizon)
- **User-reported improvements:** 70%+ report symptom improvement
- **Exercise consistency:** 50%+ maintain 14-day streaks
- **Program completion:** 30%+ complete 6-month progression
- **Recommendation rate:** 60%+ would recommend to others

---

## 11. Risk Assessment & Mitigation

### 11.1 Technical Risks
**Risk:** App Store rejection due to sensitive content
**Mitigation:** Follow Apple's health app guidelines, professional medical content, avoid explicit imagery

**Risk:** Performance issues with video content
**Mitigation:** Optimize video compression, test on older devices, progressive loading

### 11.2 Business Risks
**Risk:** High customer acquisition costs in health market
**Mitigation:** Content marketing strategy, SEO optimization, influencer partnerships

**Risk:** Competition from established health apps
**Mitigation:** Focus on specific ED niche, superior UX, privacy differentiation

### 11.3 Regulatory Risks
**Risk:** Health claims regulation (FDA, medical advice)
**Mitigation:** Evidence-based claims only, medical disclaimers, doctor-reviewed content

**Risk:** Privacy regulation compliance (GDPR, CCPA)
**Mitigation:** Privacy-by-design architecture, legal review, clear consent flows

---

## 12. Future Expansion Roadmap

### 12.1 Platform Expansion (Months 2-3)
- **Android version** deployment using existing React Native codebase
- **Platform-specific optimizations** (Material Design for Android, iOS Human Interface Guidelines)
- **Google Play Store submission** and optimization
- **Cross-platform testing** and performance optimization

### 12.2 Feature Expansion (Months 4-6)
- **Apple Watch integration** for workout reminders and tracking
- **iPad/Android tablet optimization** with enhanced progress visualizations
- **Advanced analytics dashboard** for users
- **Telehealth integration** with certified professionals

### 12.3 Market Expansion (Year 2)
- **Localization** for European markets (German, French, Spanish)
- **Healthcare partnerships** with clinics and providers
- **Insurance integration** for covered digital therapeutics
- **Women's health version** targeting pelvic floor issues

---

## 13. Technical Documentation References

### 13.1 React Native Development
- [React Native Documentation](https://reactnative.dev/docs/getting-started)
- [Expo Documentation](https://docs.expo.dev/)
- [React Navigation](https://reactnavigation.org/docs/getting-started)
- [React Native Firebase](https://rnfirebase.io/)

### 13.3 Cross-Platform Libraries
- [react-native-push-notification](https://github.com/zo0r/react-native-push-notification)
- [react-native-sqlite-storage](https://github.com/andpor/react-native-sqlite-storage)
- [react-native-background-timer](https://github.com/ocetnik/react-native-background-timer)
- [react-native-keychain](https://github.com/oblador/react-native-keychain) (for UUID storage)
- [AsyncStorage](https://react-native-async-storage.github.io/async-storage/)

### 13.4 Backend Services
- [Firebase iOS Setup Guide](https://firebase.google.com/docs/ios/setup)
- [Firebase Android Setup Guide](https://firebase.google.com/docs/android/setup)
- [RevenueCat React Native Integration](https://docs.revenuecat.com/docs/reactnative)
- [React Native Keychain Documentation](https://github.com/oblador/react-native-keychain)
- [Stripe React Native SDK](https://github.com/stripe/stripe-react-native)

### 13.4 App Store Guidelines
- [App Store Review Guidelines - Health](https://developer.apple.com/app-store/review/guidelines/#health-and-health-research)
- [Google Play Policy - Health](https://support.google.com/googleplay/android-developer/answer/9877032)
- [Cross-Platform Privacy Guidelines](https://developer.apple.com/privacy/)

---

## Conclusion

Kegel Doctor represents a unique opportunity to address a significant health concern for millions of men through a privacy-focused, clinically-backed cross-platform mobile solution. The 1-month MVP timeline is ambitious but achievable with React Native and the recommended technology stack, providing a clear path to rapid Android expansion.

The key to success will be maintaining laser focus on the core workout experience while ensuring the highest levels of user privacy and professional credibility across both iOS and Android platforms. This PRD provides a clear roadmap for building a sustainable, scalable health technology business with efficient cross-platform development.