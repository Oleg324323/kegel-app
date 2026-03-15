# Supabase User Identity Strategy Implementation Plan

## ✅ Already Complete
- Supabase project created ("Kegel Power" - us-west-1)
- Database tables created with correct schema (users, user_data)
- RLS policies configured (auth.uid() based access control)
- Indexes created (idx_users_transaction, idx_users_last_sync)
- Dependencies installed (@supabase/supabase-js, react-native-url-polyfill)

---

## Phase 1: Supabase Client & Auth Service ✅

### 1.1 Create `services/supabaseClient.ts`
- Initialize Supabase client with project URL and anon key
- Use environment variables for credentials
- Export singleton instance

**Implementation Notes:**
- ✅ AsyncStorage works directly with Supabase v2 - no expo-sqlite needed
- ✅ No polyfill required for anonymous authentication
- ✅ No module-level AppState listeners (causes crashes in React Native)
- ✅ Simple configuration with environment variables from `.env`

### 1.2 Create `services/supabaseAuthService.ts`
- **`initializeUser()`** - Sign in anonymously or get existing session
- **`getCurrentUserId()`** - Get current Supabase user ID
- **`getSession()`** - Get current session
- Handle session persistence and token refresh

**Implementation Details:**
- Uses `supabase.auth.getSession()` to check for existing sessions
- Creates anonymous user with `supabase.auth.signInAnonymously()` if no session
- Returns consistent user ID for both new and existing sessions

**Status:** ✅ Complete

---

## Phase 2: Superwall.identify() Integration ✅

### 2.1 Supabase Initialization in `app/_layout.tsx`
Add Supabase authentication to app launch:
1. Initialize Supabase anonymous auth during splash screen
2. Get/create Supabase user ID
3. Continue with normal routing logic

**Implementation:**
```typescript
// In checkOnboardingAndRoute() useEffect:
console.log('🔐 Initializing Supabase authentication...');
const supabaseUserId = await supabaseAuthService.initializeUser();
console.log('✅ Supabase user ID:', supabaseUserId);
```

### 2.2 Call `Superwall.identify()` in Paywall Screens
**Why This Approach:**
- `useSuperwall()` hook cannot be used in `RootLayout` component (it renders the `SuperwallProvider`)
- Calling `identify()` in paywall screens is cleaner and happens right before user sees paywall
- No complex component restructuring needed

**Files Modified:**
- `app/onboarding/onboarding8.tsx` - Added identify() on mount (lines 48-57)
- `app/tutorial/index.tsx` - Added identify() on mount (lines 32-41)
- `app/(tabs)/workout.tsx` - Added identify() on mount (lines 84-93)

**Implementation Pattern:**
```typescript
const { identify } = useSuperwall();

useEffect(() => {
  const identifyUser = async () => {
    const userId = await supabaseAuthService.getCurrentUserId();
    if (userId) {
      await identify(userId);
      console.log('✅ User identified with Superwall:', userId);
    }
  };
  identifyUser();
}, [identify]);
```

**Status:** ✅ Complete

---

## Phase 3: Data Sync Service

### 3.1 Create `services/supabaseSyncService.ts`

**Data Mapping Functions:**
```typescript
mapLocalToSupabase(localData) → {
  user_data: {
    workout_history: JSONB,
    first_workout_date: DATE,
    phase_1_points...phase_5_points: INTEGER,
    current_phase: INTEGER,
    tutorial_1/2/3_completed: BOOLEAN,
    main_goal, difficulty, reminder_frequency,
    onboarding_completed,
    updated_at: NOW()
  }
}

mapSupabaseToLocal(supabaseData) → AsyncStorage format
```

**Sync Operations:**
- `syncLocalToCloud(userId)` - Upsert local data to Supabase (normal operation)
- `syncCloudToLocal(userId)` - Pull cloud data to AsyncStorage (restoration only)
- `migrateFromMostRecentAccount(transactionId)` - Query most recent account and migrate

**Two-Mode Operation:**
```typescript
if (await storageService.getFirstWorkoutDate()) {
  // Mode 1: Has local data → Sync local to cloud
  await syncLocalToCloud(currentUserId);
} else {
  // Mode 2: Empty device → Wait for restore, don't auto-pull
  console.log('Waiting for user action');
}
```

**Sync Triggers (Only These):**
1. **App launch** - If local data exists
2. **After workout completion** - Handles regular usage
3. **After successful purchase** - Store transaction_id and sync
4. **After purchase restoration** - Migrate and sync

### 3.2 Initialize Sync on App Launch

Add sync initialization logic to `app/_layout.tsx` after Supabase initialization:

```typescript
// After Supabase user initialization:
const supabaseUserId = await supabaseAuthService.initializeUser();
console.log('✅ Supabase user ID:', supabaseUserId);

// Check if local data exists and trigger initial sync
const firstWorkoutDate = await storageService.getFirstWorkoutDate();
if (firstWorkoutDate) {
  console.log('📊 Local data found, syncing to cloud...');
  await supabaseSyncService.syncLocalToCloud(supabaseUserId);
} else {
  console.log('⏳ No local data - waiting for workout or restoration');
}
```

**Two-Mode Operation Logic:**
- **Mode 1 (Active User):** If `firstWorkoutDate` exists → Sync local data to cloud
- **Mode 2 (New Device):** If no local data → Wait (don't auto-pull from cloud)

This ensures:
- Users with existing data automatically back up to cloud
- New installations don't pull empty data
- Restoration is explicit through purchase restore flow

---

## Phase 4: Purchase Management

### 4.1 Create `services/purchaseManager.ts`
- **`extractTransactionId(event)`** - Get original_transaction_id (iOS) or purchaseToken (Android) from Superwall events
- **`storePurchaseTransaction(transactionId, userId)`** - Update users table with transaction_id and last_sync_at
- **`handlePurchaseRestoration(transactionId)`** - Execute full restoration flow

### 4.2 Modify Purchase Event Handlers
Update these files to track purchases:

**`app/onboarding/onboarding8.tsx`:**
- Hook into existing `useSuperwallEvents`
- On `transactionComplete`: Extract transaction_id, store in Supabase, sync data

**`app/tutorial/index.tsx`:**
- Add `useSuperwallEvents` hook
- On `transactionComplete`: Store transaction_id, sync data

**`app/(tabs)/workout.tsx`:**
- Add `useSuperwallEvents` hook
- On `transactionComplete`: Store transaction_id, sync data

---

## Phase 5: Purchase Restoration Flow

### 5.1 Restoration Handler Implementation

**When Superwall detects a restored purchase:**
1. Extract `original_transaction_id` from restoration event
2. Get current Supabase user ID
3. Query: `SELECT * FROM users WHERE original_transaction_id = ? ORDER BY last_sync_at DESC LIMIT 1`
4. If found → Migrate data from that account to current user:
   - Copy all user_data fields
   - Update current user's original_transaction_id
   - Update last_sync_at
5. Sync migrated data to local AsyncStorage
6. **Call `Superwall.identify(currentUserId)`** with CURRENT user ID (not old one)
7. Grant access to features

**Multi-Device Scenario (Device Hopping):**
- Day 1: Device A → UUID_A → Purchase → Sync
- Day 5: Device B → UUID_B → Restore → Migrate A→B
- Day 10: Device C → UUID_C → Restore → Migrate B→C (most recent, not A)

System automatically selects B because it has the highest `last_sync_at`.

---

## Phase 6: Integration Points

### 6.1 Environment Setup
Verify `.env` has:
```
EXPO_PUBLIC_SUPABASE_URL=https://ufhuynskhrqtcgkfskyg.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
```

### 6.2 Update `services/storageService.ts`
Add helper methods:
- `getAllDataForSync()` - Gather all local data for cloud sync
- `writeAllDataFromCloud(data)` - Write cloud data to local storage

---

## Phase 7: Error Handling

### Critical Edge Cases:
- **Network offline:** Queue syncs, retry when online
- **Transaction ID not available:** Log warning, retry on next sync
- **No matching account on restore:** First purchase (no migration)
- **Session expiration:** Auto-refresh Supabase token
- **Partial migration failure:** Rollback and log error
- **Race conditions:** Debounce sync operations

### Safety Measures:
- Never overwrite local data except during explicit restoration
- Log all sync operations
- Use upsert (not insert) for idempotency
- Preserve old accounts for audit trail

---

## Implementation Order

1. ✅ **Phase 1: Supabase Client & Auth Service** - Create services/supabaseClient.ts and services/supabaseAuthService.ts
2. ✅ **Phase 2: Superwall.identify() Integration** - Add Supabase init to _layout.tsx and identify() to paywall screens
3. **Phase 3: Data Sync Service** - Create services/supabaseSyncService.ts and add sync initialization to _layout.tsx
4. **Phase 4: Purchase Management** - Create services/purchaseManager.ts and hook into purchase events
5. **Phase 5: Purchase Restoration Flow** - Implement restoration handler with migration logic
6. **Phase 6: Integration Points** - Update storageService.ts with sync helper methods
7. **Phase 7: Error Handling** - Add network handling, edge cases, and safety measures

---

## Testing Checklist
- [ ] Fresh install creates anonymous Supabase user
- [ ] Superwall.identify() called with correct user ID on launch
- [ ] Purchase stores original_transaction_id
- [ ] Local data syncs to cloud after workout completion
- [ ] Purchase restoration finds most recent account
- [ ] Data migration works (most recent → current)
- [ ] Superwall.identify() called after restore with NEW ID
- [ ] Device hopping (A→B→C) migrates from B (most recent)
- [ ] RLS prevents cross-user access
- [ ] Offline mode queues syncs for later

---

## Files to Create
- `services/supabaseClient.ts`
- `services/supabaseAuthService.ts`
- `services/supabaseSyncService.ts`
- `services/purchaseManager.ts`

## Files to Modify
- `app/_layout.tsx` - ✅ Add Supabase init + sync initialization (Phase 1 & 3)
- `app/onboarding/onboarding8.tsx` - ✅ Add Superwall.identify() (Phase 2) + purchase tracking (Phase 4)
- `app/tutorial/index.tsx` - ✅ Add Superwall.identify() (Phase 2) + purchase tracking (Phase 4)
- `app/(tabs)/workout.tsx` - ✅ Add Superwall.identify() (Phase 2) + purchase tracking (Phase 4)
- `services/storageService.ts` - Add sync helper methods (Phase 3)

---

## Key Principles

1. **Local-First:** Active device data always has priority during normal operation
2. **Two-Mode Operation:**
   - Has local data → Sync local to cloud
   - Empty device → Wait for restoration
3. **Most Recent Wins:** During restoration, migrate from account with highest last_sync_at
4. **Superwall.identify():** Always call with CURRENT user ID (not old account)
5. **Purchase Linking:** Use original_transaction_id to link accounts across devices
