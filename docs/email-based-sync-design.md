# Email-Based Progress Sync - Design Document (MVP)

## Overview
This document outlines the redesigned Supabase integration for Kegel Power app. The new approach uses email as the primary identifier for progress tracking, removing the complexity of anonymous authentication and transaction-based account linking.

## Key Changes from Previous Approach

### What We're Removing
- ❌ Supabase anonymous authentication (`signInAnonymously()`)
- ❌ Transaction ID linking (`original_transaction_id`)
- ❌ `Superwall.identify()` calls
- ❌ Complex account migration based on purchase restoration
- ❌ `supabaseAuthService.ts`
- ❌ Email input on onboarding screen (saved for later)
- ❌ Periodic 6-hour sync (too complex for MVP)

### What We're Adding
- ✅ Simple email-based identification
- ✅ Direct Supabase client access (no auth layer)
- ✅ Email input ONLY on profile screen (MVP simplification)
- ✅ Simplified sync service (`emailSyncService.ts`)
- ✅ Sync only on: app launch, after workouts, after entering email

## Core Principle

**Email as Save Code**: Users enter their email on the profile screen to "save" their progress. No verification needed. Anyone with the email can access that progress - this is acceptable because workout data is not sensitive.

## Database Schema

### Fresh Schema (Drop & Recreate)

Since we only have test data, we'll drop existing tables and create fresh ones:

```sql
-- Drop existing tables
DROP TABLE IF EXISTS user_data CASCADE;
DROP TABLE IF EXISTS users CASCADE;

-- Create fresh users table (simplified)
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email TEXT UNIQUE NOT NULL,  -- normalized to lowercase
    created_at TIMESTAMPTZ DEFAULT NOW(),
    last_sync_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create fresh user_data table (no transaction_id)
CREATE TABLE user_data (
    user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,

    -- Workout data
    workout_history JSONB,
    first_workout_date DATE,
    last_workout_date DATE,
    total_workouts INTEGER DEFAULT 0,

    -- Settings
    main_goal TEXT CHECK (main_goal IN ('sexLife', 'health')),
    difficulty TEXT CHECK (difficulty IN ('easy', 'medium', 'mediumPlus', 'hard', 'hardPlus', 'extreme')),
    reminder_frequency INTEGER CHECK (reminder_frequency >= 0 AND reminder_frequency <= 3),
    onboarding_completed BOOLEAN DEFAULT false,

    -- Phase progress
    phase_1_points INTEGER DEFAULT 0 CHECK (phase_1_points >= 0 AND phase_1_points <= 28),
    phase_2_points INTEGER DEFAULT 0 CHECK (phase_2_points >= 0 AND phase_2_points <= 56),
    phase_3_points INTEGER DEFAULT 0 CHECK (phase_3_points >= 0 AND phase_3_points <= 84),
    phase_4_points INTEGER DEFAULT 0 CHECK (phase_4_points >= 0 AND phase_4_points <= 112),
    phase_5_points INTEGER DEFAULT 0 CHECK (phase_5_points >= 0 AND phase_5_points <= 112),
    current_phase INTEGER DEFAULT 1 CHECK (current_phase >= 1 AND current_phase <= 5),

    -- Tutorials
    tutorial_1_completed BOOLEAN DEFAULT false,
    tutorial_2_completed BOOLEAN DEFAULT false,
    tutorial_3_completed BOOLEAN DEFAULT false,

    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes
CREATE INDEX idx_users_email ON users(LOWER(email));
CREATE INDEX idx_users_last_sync ON users(last_sync_at);

-- Enable RLS
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_data ENABLE ROW LEVEL SECURITY;

-- Create permissive policies (public access)
CREATE POLICY "Public access to users"
ON users FOR ALL
USING (true);

CREATE POLICY "Public access to user_data"
ON user_data FOR ALL
USING (true);
```

### Key Differences from Old Schema
- `email` is unique and required (not nullable)
- No `original_transaction_id` column
- Email stored as lowercase for case-insensitive lookups
- Simple UUID-based user IDs (for internal referential integrity)
- Permissive RLS policies (public access - acceptable for non-sensitive workout data)

## User Flows (MVP)

### Flow 1: New User (No Email)

```
1. User opens app → Goes through onboarding
2. Purchases in-app (optional)
3. Uses app → All data stored LOCALLY only
4. User goes to Profile screen
5. Sees "Save Your Progress" section with email input
6. Enters email → Taps "Save"
7. App syncs local data to cloud
8. From now on, auto-sync happens on app launch & after workouts
```

### Flow 2: Returning User (Has Email)

```
1. User opens app on SAME device
2. App detects email in AsyncStorage
3. Auto-sync on launch (compare timestamps, sync if needed)
4. User does workouts → Auto-sync after each workout
```

### Flow 3: New Device - Restore Progress

```
1. Fresh install on new device
2. User goes through onboarding
3. Navigates to Profile screen
4. Enters their email in "Save Your Progress" section
5. App detects cloud data exists for this email
6. Downloads and merges with local (cloud wins if newer)
7. User continues with restored progress
```

## Sync Strategy

### "Most Recent Data Wins" Logic

```typescript
// Compare timestamps to decide sync direction
if (localTimestamp > cloudTimestamp) {
  // Local is newer → Upload to cloud
  uploadToCloud(email, localData)
} else if (cloudTimestamp > localTimestamp) {
  // Cloud is newer → Download to local
  downloadToLocal(cloudData)
} else {
  // First sync or same timestamp → Upload
  uploadToCloud(email, localData)
}
```

### Sync Triggers (MVP - Only 3)

1. **After entering email** (initial sync)
2. **On app launch** (if email is set in AsyncStorage)
3. **After each workout** (incremental sync)

**Note:** Never sync during a workout to avoid interruptions.

### Supabase Operations

Using Supabase client directly (no auth layer):

```typescript
// 1. Find or create user by email
const { data: user, error } = await supabase
  .from('users')
  .select('id, last_sync_at')
  .eq('email', email.toLowerCase())
  .single()

if (error && error.code === 'PGRST116') {
  // User doesn't exist - create new
  const { data: newUser } = await supabase
    .from('users')
    .insert({ email: email.toLowerCase() })
    .select('id')
    .single()
}

// 2. Get cloud data
const { data: cloudData } = await supabase
  .from('user_data')
  .select('*')
  .eq('user_id', user.id)
  .single()

// 3. Compare timestamps and sync accordingly
// ... (implement most recent wins logic)

// 4. Upsert data
await supabase
  .from('user_data')
  .upsert({
    user_id: user.id,
    workout_history: syncedData.workoutHistory,
    first_workout_date: syncedData.firstWorkoutDate,
    // ... all other fields
    updated_at: new Date().toISOString()
  })

// 5. Update last_sync_at
await supabase
  .from('users')
  .update({ last_sync_at: new Date().toISOString() })
  .eq('id', user.id)
```

## Services Architecture

### New Service: `emailSyncService.ts`

```typescript
class EmailSyncService {
  // Email management
  async setUserEmail(email: string): Promise<void>
  async getUserEmail(): Promise<string | null>
  async hasEmail(): Promise<boolean>

  // Main sync function (bidirectional with timestamp comparison)
  async sync(email: string): Promise<SyncResult>

  // Helper functions
  private async findOrCreateUser(email: string): Promise<User>
  private async getCloudData(userId: string): Promise<UserData | null>
  private async uploadToCloud(userId: string, localData: UserData): Promise<void>
  private async downloadToLocal(cloudData: UserData): Promise<void>
  private shouldUpload(localTimestamp: Date, cloudTimestamp: Date): boolean
}
```

### Modified Service: `storageService.ts`

Add timestamp tracking:

```typescript
// New methods
async getLastSyncTimestamp(): Promise<string | null>
async setLastSyncTimestamp(timestamp: string): Promise<void>

// Expose for sync service
async getAllDataForSync(): Promise<UserData>
async writeAllDataFromCloud(data: UserData): Promise<void>
```

### Simplified: `supabaseClient.ts`

Remove authentication initialization:

```typescript
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!

export const supabase = createClient(supabaseUrl, supabaseAnonKey)
```

## UI Changes (MVP - Profile Screen Only)

### Profile Screen

Add "Save Progress" section:

```tsx
<View style={styles.saveProgressSection}>
  <Text style={styles.sectionTitle}>Save Your Progress</Text>
  <Text style={styles.description}>
    Enter your email to backup your data to the cloud
  </Text>

  {savedEmail ? (
    <View>
      <Text style={styles.currentEmail}>Current email: {savedEmail}</Text>
      <TextInput
        placeholder="Enter new email"
        keyboardType="email-address"
        autoCapitalize="none"
        onChangeText={setNewEmail}
        value={newEmail}
      />
      <Button title="Update Email" onPress={handleUpdateEmail} />
    </View>
  ) : (
    <View>
      <TextInput
        placeholder="your@email.com"
        keyboardType="email-address"
        autoCapitalize="none"
        onChangeText={setEmail}
        value={email}
      />
      <Button title="Save Progress" onPress={handleSaveEmail} />
    </View>
  )}

  {isSyncing && <ActivityIndicator />}
  {syncStatus && <Text>{syncStatus}</Text>}
</View>
```

## Code Changes Required

### 1. Delete Old Files
- ❌ `services/supabaseAuthService.ts` (delete completely)

### 2. Modify Existing Files

**`services/supabaseClient.ts`** - Simplify (remove auth init)
**`services/storageService.ts`** - Add sync helper methods
**`app/_layout.tsx`** - Remove Supabase auth initialization
**`app/onboarding/onboarding8.tsx`** - Remove Superwall.identify()
**`app/tutorial/index.tsx`** - Remove Superwall.identify()
**`app/(tabs)/workout.tsx`** - Remove Superwall.identify() + Add sync after workout

### 3. Create New Files

**`services/emailSyncService.ts`** - New sync service

### 4. Update Profile Screen

**`app/(tabs)/profile.tsx`** - Add email input section

## Implementation Checklist

### Phase 1: Database Setup
- [ ] Connect to Supabase project
- [ ] Run DROP TABLE commands (test data only)
- [ ] Run CREATE TABLE commands with new schema
- [ ] Verify RLS policies are set

### Phase 2: Services
- [ ] Create `emailSyncService.ts`
- [ ] Update `storageService.ts` with sync helpers
- [ ] Simplify `supabaseClient.ts`
- [ ] Delete `supabaseAuthService.ts`

### Phase 3: Remove Old Integration
- [ ] Remove Superwall.identify() from onboarding8.tsx
- [ ] Remove Superwall.identify() from tutorial/index.tsx
- [ ] Remove Superwall.identify() from workout.tsx
- [ ] Remove Supabase init from _layout.tsx

### Phase 4: Add New Sync Logic
- [ ] Add email input UI to profile screen
- [ ] Add sync call after workout completion
- [ ] Add sync call on app launch (if email exists)

### Phase 5: Testing
- [ ] Test fresh install (no email, local-only mode)
- [ ] Test entering email and initial sync
- [ ] Test sync after workout
- [ ] Test sync on app relaunch
- [ ] Test new device restore with email
- [ ] Test "most recent wins" conflict resolution
- [ ] Test offline mode (queue operations)

## Edge Cases

### 1. User Changes Email

```
Old email: user@old.com (has progress in cloud)
User enters new email: user@new.com

Result: Creates NEW account with current local data
Solution: This is acceptable for MVP. User loses old cloud data but keeps local.
```

### 2. Email Typo

```
User types: usr@exmaple.com (typo)
Later realizes mistake

Solution: User can update email in profile. New correct email will be used for future syncs.
```

### 3. No Email Entered

```
User never enters email

Result: App works normally with local-only storage
If app is deleted, data is lost (acceptable - user's choice)
```

### 4. Offline Mode

```
User has no internet when trying to sync

Solution: Show error message "Could not sync. Check your internet connection."
Data remains local until next sync attempt.
```

## Security & Privacy

### What We're NOT Protecting Against
- Email enumeration
- Progress data access by email
- Account "hijacking"

### Why This is Acceptable
1. **No sensitive data** - Workout counts are not PII
2. **User's willing disclosure** - They choose to share email
3. **No financial data** - Payment handled by platform stores
4. **UX > Security** - For this use case, simplicity wins

## Testing Checklist

- [ ] Fresh install without email works (local-only)
- [ ] Entering email creates user in Supabase
- [ ] First sync uploads local data
- [ ] New device with email downloads data
- [ ] Most recent data wins in conflicts
- [ ] Sync after workout
- [ ] Sync on app launch (if email set)
- [ ] Offline error handling
- [ ] Email normalization (CAPS → lowercase)
- [ ] Duplicate email handled by unique constraint
- [ ] Profile shows current saved email
- [ ] Updating email works

## Success Metrics

- **Sync Success Rate**: > 95%
- **Sync Speed**: < 2 seconds
- **Email Adoption**: Track % of users who save email
- **Data Loss**: 0 reports for users with email
- **Error Rate**: < 1%

## Future Enhancements (Post-MVP)

1. Email input on onboarding screen (for web purchasers)
2. Email verification (send OTP)
3. Account merging UI
4. Export progress feature
5. Periodic background sync (6 hours)

## Conclusion

This MVP email-based approach:
- ✅ Removes authentication complexity
- ✅ Eliminates transaction linking
- ✅ Simplifies sync to 3 triggers only
- ✅ Profile screen only (no onboarding changes)
- ✅ Clean slate database (drop & recreate)
- ✅ Prioritizes simplicity and UX over complex security
