# Supabase User Identity Strategy

## Overview
This document outlines our multi-device data synchronization strategy using pure Supabase Anonymous Authentication with intelligent data migration based on purchase history, integrated with Superwall for subscription management.

## Core Principle
- **Pure Supabase anonymous auth**: Use native Supabase user ID generation, no custom UUID system
- **Local-first approach**: Active device data always takes priority during normal operation
- **Most recent data wins**: During restoration, migrate from the most recently updated account
- **Purchase-based recovery**: Use Apple/Google transaction IDs to link user accounts across devices

## User ID Generation & Management

### ID Format
```
Supabase-generated UUID (anonymous auth)
Example: 789a1b2c-3d4e-5f6g-7h8i-9j0k1l2m3n4o
```

### Identity Management
1. **Primary**: Supabase anonymous authentication (`supabase.auth.signInAnonymously()`)
2. **Linking**: Store Apple's `original_transaction_id` or Google's transaction ID for cross-device restoration
3. **Synchronization**: Data migration from most recently active account when restoring purchases

## Implementation Flows

### Flow 1: Fresh Install (New User)
```typescript
1. App launches
2. Call supabase.auth.signInAnonymously()
3. Receive Supabase-generated UUID: "abc123..."
4. Call Superwall.identify(supabaseUserId)
5. If user purchases → Store original_transaction_id in database
```

### Flow 2: New Device with Previous Purchase
```typescript
1. App launches → supabase.auth.signInAnonymously() → New UUID: "xyz789..."
2. User attempts premium features → Sees paywall → Taps "Restore Purchase"
3. Superwall restoration returns original_transaction_id
4. Query database: Find ALL accounts with this transaction ID
5. Select account with most recent last_sync_at timestamp
6. Migrate all data from most recent account to current account
7. Update current account with original_transaction_id
8. Call Superwall.identify(currentUserId)
```

### Flow 3: Multi-Device Scenario (Device Hopping)
```typescript
// Timeline Example:
// Day 1: Device A → UUID_A → Purchase → Sync
// Day 5: Device B → UUID_B → Restore → Migrate A→B → Sync
// Day 10: Device C → UUID_C → Restore → Migrate B→C (not A→C)

1. Device C: signInAnonymously() → UUID_C
2. Restore purchase → Returns original_transaction_id
3. Query: SELECT * FROM users WHERE original_transaction_id = ? ORDER BY last_sync_at DESC
4. Result: UUID_B (Day 5) is most recent, not UUID_A (Day 1)
5. Migrate data: UUID_B → UUID_C
6. Keep UUID_A and UUID_B for historical reference
7. UUID_C becomes active account with latest data
```

## Critical Implementation Rules

### 1. Always Call Superwall.identify() with Current User ID
```typescript
// Get current Supabase user ID
const { data: { user } } = await supabase.auth.getUser();

// CORRECT - Identify with current Supabase user ID
await Superwall.identify(user.id);

// When purchase completes, store transaction ID
async function handlePurchaseComplete(transactionId: string) {
    await supabase.from('users').upsert({
        id: user.id,
        original_transaction_id: transactionId,
        last_sync_at: new Date().toISOString()
    });
}
```

### 2. Data Migration Strategy
```typescript
class DataMigrationService {
    async migrateFromMostRecentAccount(transactionId: string) {
        const currentUser = (await supabase.auth.getUser()).data.user;

        // Find most recently active account with this purchase
        const { data: accounts } = await supabase
            .from('users')
            .select('*, user_data(*)')
            .eq('original_transaction_id', transactionId)
            .order('last_sync_at', { ascending: false });

        if (accounts && accounts.length > 0) {
            const mostRecentAccount = accounts[0];

            if (mostRecentAccount.id !== currentUser.id) {
                // Migrate all data from most recent account to current
                await this.transferUserData(mostRecentAccount, currentUser.id);
            }
        }
    }

    private async transferUserData(sourceAccount: any, targetUserId: string) {
        // Transfer user_data
        await supabase.from('user_data').upsert({
            user_id: targetUserId,
            ...sourceAccount.user_data,
            updated_at: new Date().toISOString()
        });

        // Update current user with transaction ID
        await supabase.from('users').update({
            original_transaction_id: sourceAccount.original_transaction_id,
            last_sync_at: new Date().toISOString()
        }).eq('id', targetUserId);
    }
}
```

### 3. Purchase Restoration Handling
```typescript
async function handleRestoredPurchase(restorationResult: any) {
    const currentUser = (await supabase.auth.getUser()).data.user;

    // Extract transaction ID from restoration result
    const transactionId = restorationResult.original_transaction_id; // iOS
    // or restorationResult.purchaseToken; // Android

    // Migrate data from most recent account with this purchase
    await dataMigrationService.migrateFromMostRecentAccount(transactionId);

    // Identify current user with Superwall
    await Superwall.identify(currentUser.id);

    // Sync local data to cloud
    await syncService.syncLocalToCloud();
}
```

## Supabase Authentication Implementation

### Anonymous Authentication Setup
```typescript
class SupabaseAuthService {
    async initializeUser(): Promise<string> {
        // Check if user already signed in
        const { data: { session } } = await supabase.auth.getSession();

        if (session?.user) {
            return session.user.id;
        }

        // Sign in anonymously to get new user ID
        const { data, error } = await supabase.auth.signInAnonymously();

        if (error) throw error;

        // Create user record in database
        await supabase.from('users').insert({
            id: data.user.id,
            created_at: new Date().toISOString(),
            last_sync_at: new Date().toISOString()
        });

        return data.user.id;
    }

    async getCurrentUserId(): Promise<string | null> {
        const { data: { user } } = await supabase.auth.getUser();
        return user?.id || null;
    }
}
```

### Transaction ID Storage
```typescript
class PurchaseManager {
    // Store transaction ID after successful purchase
    async storePurchaseTransaction(transactionId: string) {
        const userId = await supabaseAuthService.getCurrentUserId();
        if (!userId) return;

        await supabase.from('users').update({
            original_transaction_id: transactionId,
            last_sync_at: new Date().toISOString()
        }).eq('id', userId);
    }

    // Get transaction ID during restoration
    async handleRestoration(restorationResult: any) {
        // iOS: restorationResult.original_transaction_id
        // Android: restorationResult.purchaseToken
        const transactionId = Platform.OS === 'ios'
            ? restorationResult.original_transaction_id
            : restorationResult.purchaseToken;

        return transactionId;
    }
}
```

## Edge Cases & Solutions

### Multiple Accounts for Same Purchase
- System keeps ALL historical accounts linked to original_transaction_id
- Always migrates from most recently updated account (highest last_sync_at)
- Prevents data loss from device switching patterns
- Creates complete audit trail of user's device usage

### Transaction ID Not Available
- Fallback: Use email if user provides it during purchase
- Store both transaction ID and email when available
- Query by either field during restoration

### Session Expiration
- Supabase handles automatic token refresh
- If refresh fails, create new anonymous session
- Data remains linked via transaction ID for restoration

## Data Sync Strategy

### Sync Triggers
1. App launch/foreground
2. After workout completion
3. After successful purchase
4. Manual refresh
5. Every 6 hours if app active

### Sync Rules
- **Local-first**: Active device data always syncs to cloud
- **Most recent wins**: Data migration uses account with newest last_sync_at
- **Never sync during workout**: Avoid interruptions
- **Batch updates**: Minimize API calls
- **Timestamp tracking**: Always update last_sync_at on sync

### Two-Mode Operation
```typescript
class SyncManager {
    async handleSync() {
        const localData = await storageService.getAllData();
        const currentUserId = await supabaseAuthService.getCurrentUserId();

        if (localData.firstWorkoutDate) {
            // Mode 1: Normal Operation (Local → Cloud)
            await this.syncLocalToCloud(currentUserId, localData);
        } else {
            // Mode 2: Empty Device (waiting for restore)
            // User will trigger "Restore Purchase" if needed
            // Then migrate: Most Recent Cloud → Local
        }
    }

    private async syncLocalToCloud(userId: string, localData: any) {
        await supabase.from('user_data').upsert({
            user_id: userId,
            ...localData,
            updated_at: new Date().toISOString()
        });

        await supabase.from('users').update({
            last_sync_at: new Date().toISOString()
        }).eq('id', userId);
    }
}
```

## Security Considerations

1. **Supabase anonymous auth**: Built-in JWT security and session management
2. **No PII required**: Anonymous users don't need personal information
3. **Transaction ID privacy**: Store securely, never expose in logs
4. **RLS policies**: Standard `auth.uid()` based access control
5. **HTTPS only**: All Supabase communication encrypted
6. **Account isolation**: Users can only access their own data via RLS

## Testing Checklist

- [ ] Fresh install creates anonymous Supabase user
- [ ] Session persists after app restart
- [ ] New device creates new anonymous user
- [ ] Purchase stores original_transaction_id
- [ ] Purchase restoration finds correct transaction ID
- [ ] Data migration selects most recent account
- [ ] Multiple device scenario migrates correct data
- [ ] Superwall.identify() called with current user ID
- [ ] Old accounts preserved for audit trail
- [ ] RLS policies work with standard auth.uid()
- [ ] last_sync_at timestamps update correctly
- [ ] Local data syncs to cloud during normal operation
- [ ] Cloud data migrates to local during restoration