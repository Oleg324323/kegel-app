# Supabase Database Schema Documentation

## Overview
Simplified database schema for Kegel Power app optimized for backup/restore functionality. Uses JSON storage for workout history while maintaining structured columns for smaller datasets.

## Database Tables Structure

### 1. users
Primary user identification and metadata table.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID (PK) | Supabase anonymous auth user ID |
| original_transaction_id | TEXT | Apple/Google transaction ID for purchase recovery |
| last_reset_at | TIMESTAMPTZ | When user last reset progress (if ever) |
| created_at | TIMESTAMPTZ | Account creation time |
| last_sync_at | TIMESTAMPTZ | Last successful sync (determines data freshness) |
| updated_at | TIMESTAMPTZ | Last modification time |

### 2. user_data
Complete user data including settings, progress, and workout history.

| Column | Type | Description |
|--------|------|-------------|
| user_id | UUID (PK, FK) | References users.id |
| **Workout Data** | | |
| workout_history | JSONB | Complete history {"2024-01-15": 3, "2024-01-16": 2, ...} |
| first_workout_date | DATE | Date of first workout |
| last_workout_date | DATE | Date of most recent workout |
| total_workouts | INTEGER | Total workout count |
| **User Settings** | | |
| main_goal | TEXT | 'sexLife' or 'health' |
| difficulty | TEXT | 'easy', 'medium', 'mediumPlus', 'hard', 'hardPlus', 'extreme' |
| reminder_frequency | INTEGER | 0-3 (none to 3x daily) |
| onboarding_completed | BOOLEAN | Whether onboarding is done |
| **Phase Progress** | | |
| phase_1_points | INTEGER | Points in Phase 1 (max: 28) |
| phase_2_points | INTEGER | Points in Phase 2 (max: 56) |
| phase_3_points | INTEGER | Points in Phase 3 (max: 84) |
| phase_4_points | INTEGER | Points in Phase 4 (max: 112) |
| phase_5_points | INTEGER | Points in Phase 5 (max: 112) |
| current_phase | INTEGER | Current active phase (1-5) |
| **Tutorial Progress** | | |
| tutorial_1_completed | BOOLEAN | Tutorial 1 status |
| tutorial_2_completed | BOOLEAN | Tutorial 2 status |
| tutorial_3_completed | BOOLEAN | Tutorial 3 status |
| **Metadata** | | |
| updated_at | TIMESTAMPTZ | Last modification time |

## SQL Schema Definition

```sql
-- Users table
CREATE TABLE users (
    id UUID PRIMARY KEY,
    original_transaction_id TEXT,
    last_reset_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    last_sync_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- User data table
CREATE TABLE user_data (
    user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,

    -- Workout data (JSON)
    workout_history JSONB,
    first_workout_date DATE,
    last_workout_date DATE,
    total_workouts INTEGER DEFAULT 0,

    -- User settings
    main_goal TEXT CHECK (main_goal IN ('sexLife', 'health')),
    difficulty TEXT CHECK (difficulty IN ('easy', 'medium', 'mediumPlus', 'hard', 'hardPlus', 'extreme')),
    reminder_frequency INTEGER CHECK (reminder_frequency >= 0 AND reminder_frequency <= 3),
    onboarding_completed BOOLEAN DEFAULT false,

    -- Phase progress (individual columns)
    phase_1_points INTEGER DEFAULT 0 CHECK (phase_1_points >= 0 AND phase_1_points <= 28),
    phase_2_points INTEGER DEFAULT 0 CHECK (phase_2_points >= 0 AND phase_2_points <= 56),
    phase_3_points INTEGER DEFAULT 0 CHECK (phase_3_points >= 0 AND phase_3_points <= 84),
    phase_4_points INTEGER DEFAULT 0 CHECK (phase_4_points >= 0 AND phase_4_points <= 112),
    phase_5_points INTEGER DEFAULT 0 CHECK (phase_5_points >= 0 AND phase_5_points <= 112),
    current_phase INTEGER DEFAULT 1 CHECK (current_phase >= 1 AND current_phase <= 5),

    -- Tutorial progress (individual columns)
    tutorial_1_completed BOOLEAN DEFAULT false,
    tutorial_2_completed BOOLEAN DEFAULT false,
    tutorial_3_completed BOOLEAN DEFAULT false,

    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_users_transaction ON users(original_transaction_id);
CREATE INDEX idx_users_last_sync ON users(last_sync_at);
```

## Data Storage Strategy

### JSON Workout History
All workout data stored in a single JSONB field for efficient sync:

```json
// workout_history field example:
{
  "2024-01-15": 3,
  "2024-01-16": 2,
  "2024-01-17": 1,
  "2024-01-18": 2,
  // ... continues for all workout days
}
```

### Benefits of This Approach
- **Single row per user** - extremely fast sync
- **No complex queries needed** - data only used for backup/restore
- **Simple implementation** - one read/write operation
- **Efficient storage** - JSON compression by Postgres

## Conflict Resolution Strategy

### Smart Sync Detection
The system operates in two distinct modes based on device state:

```typescript
function determineOperationMode(localData) {
  if (localData.firstWorkoutDate) {
    // Mode 1: Normal Operation
    // Active device with data → Sync local to cloud
    return "LOCAL_TO_CLOUD"
  } else {
    // Mode 2: Empty Device
    // New/reinstalled device → Wait for purchase restoration
    // Then migrate: Most Recent Cloud → Local
    return "AWAITING_RESTORATION"
  }
}
```

### Sync Rules

| Scenario | Local State | Cloud State | Action |
|----------|-------------|-------------|--------|
| Fresh Install | Empty | No account | Create new anonymous user |
| Purchase Restore | Empty | Multiple accounts | Migrate from most recent (highest last_sync_at) |
| Normal Operation | Has data | Any | **Local → Cloud** (active device wins) |
| Multi-Device | Empty → Restored | Previous devices | **Most Recent → Current** (newest data wins) |

### Key Principles
- **Local-first during active use**: Current device data always has priority
- **Most recent wins during restoration**: Migration uses account with newest last_sync_at
- **Keep all accounts**: Historical data preserved for audit trail

## Row Level Security (RLS)

### Enable RLS
```sql
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_data ENABLE ROW LEVEL SECURITY;
```

### Policies
```sql
-- Users can only access their own data
CREATE POLICY "Users can manage own account" ON users
    FOR ALL USING (auth.uid()::text = id::text);

CREATE POLICY "Users can manage own data" ON user_data
    FOR ALL USING (auth.uid()::text = user_id::text);
```

## Implementation Details

### Data Migration Example
```typescript
async function handlePurchaseRestoration(transactionId: string) {
  const currentUserId = (await supabase.auth.getUser()).data.user.id

  // Find all accounts with this purchase
  const { data: accounts } = await supabase
    .from('users')
    .select('*, user_data(*)')
    .eq('original_transaction_id', transactionId)
    .order('last_sync_at', { ascending: false })

  if (accounts && accounts.length > 0) {
    const mostRecentAccount = accounts[0]

    if (mostRecentAccount.id !== currentUserId) {
      // Migrate data from most recent account
      await migrateData(mostRecentAccount, currentUserId)
    }
  }

  // Update current account with purchase info
  await supabase.from('users').update({
    original_transaction_id: transactionId,
    last_sync_at: new Date().toISOString()
  }).eq('id', currentUserId)
}
```

### User Reset Handling
```typescript
async function handleUserReset(userId: string) {
  // Clear local storage
  await storageService.clearAllData()

  // Mark reset in cloud (don't delete, just mark)
  await supabase.updateUser(userId, {
    last_reset_at: new Date(),
    // Keep the data but mark it as reset
  })
}
```

## Why This Design?

### Simplified Architecture
- **2 tables instead of 7** - easier to maintain
- **Single row per user for data** - atomic operations
- **JSON for variable-size data** - flexible and efficient
- **Structured columns for fixed data** - clear schema

### Perfect for Backup/Restore
- No complex queries needed
- Single read to restore all user data
- Single write to backup everything
- Conflict resolution based on data presence, not timestamps

### Storage Efficiency
- Workout history in JSON: ~50KB for 5 years of daily workouts
- Total per user: < 100KB including all settings
- PostgreSQL JSONB compression reduces size further