import * as Notifications from 'expo-notifications';
import { storageService, ReminderFrequency } from './storageService';

// Snooze action identifiers
export const SNOOZE_ACTIONS = {
  SNOOZE_5: 'SNOOZE_5',
  SNOOZE_30: 'SNOOZE_30',
  SNOOZE_60: 'SNOOZE_60',
  SNOOZE_180: 'SNOOZE_180',
} as const;

// Map action identifiers to minutes
export const SNOOZE_DURATIONS: Record<string, number> = {
  [SNOOZE_ACTIONS.SNOOZE_5]: 5,
  [SNOOZE_ACTIONS.SNOOZE_30]: 30,
  [SNOOZE_ACTIONS.SNOOZE_60]: 60,
  [SNOOZE_ACTIONS.SNOOZE_180]: 180,
};

// Set the notification handler
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

class NotificationService {
  private dailyNotificationIds: string[] = [];
  private snoozeNotificationIds: string[] = [];
  private processedNotificationIds = new Set<string>();

  constructor() {
    console.log('🔧 NotificationService constructor called');
    // Only set up notification categories in constructor
    this.setupNotificationCategories();
  }

  async setupNotificationCategories(): Promise<void> {
    try {
      // Define snooze actions
      const actions: Notifications.NotificationAction[] = [
        {
          identifier: SNOOZE_ACTIONS.SNOOZE_5,
          buttonTitle: 'Remind in 5 min',
          options: {
            opensAppToForeground: false,
            isDestructive: false,
            isAuthenticationRequired: false,
          },
        },
        {
          identifier: SNOOZE_ACTIONS.SNOOZE_30,
          buttonTitle: 'Remind in 30 min',
          options: {
            opensAppToForeground: false,
            isDestructive: false,
            isAuthenticationRequired: false,
          },
        },
        {
          identifier: SNOOZE_ACTIONS.SNOOZE_60,
          buttonTitle: 'Remind in 1 hour',
          options: {
            opensAppToForeground: false,
            isDestructive: false,
            isAuthenticationRequired: false,
          },
        },
        {
          identifier: SNOOZE_ACTIONS.SNOOZE_180,
          buttonTitle: 'Remind in 3 hours',
          options: {
            opensAppToForeground: false,
            isDestructive: false,
            isAuthenticationRequired: false,
          },
        },
      ];

      // Register notification category with snooze actions
      await Notifications.setNotificationCategoryAsync('kegel_reminder', actions);
      console.log('✅ Notification category with snooze actions registered');
    } catch (error) {
      console.error('Error setting up notification categories:', error);
    }
  }


  async requestPermissions(): Promise<boolean> {
    try {
      const { status } = await Notifications.requestPermissionsAsync({
        ios: {
          allowAlert: true,
          allowBadge: true,
          allowSound: true,
        },
      });
      
      const granted = status === 'granted';
      console.log(`🔔 Notification permissions ${granted ? 'granted' : 'denied'}`);
      return granted;
    } catch (error) {
      console.error('Error requesting notification permissions:', error);
      return false;
    }
  }

  async getPermissions(): Promise<boolean> {
    try {
      const settings = await Notifications.getPermissionsAsync();
      return settings.granted || settings.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL;
    } catch (error) {
      console.error('Error getting notification permissions:', error);
      return false;
    }
  }

  async cancelDailyNotifications(): Promise<void> {
    try {
      // Cancel only daily notifications, keep snooze notifications
      for (const id of this.dailyNotificationIds) {
        await Notifications.cancelScheduledNotificationAsync(id);
      }
      this.dailyNotificationIds = [];
      console.log('🗑️ Daily scheduled notifications cancelled');
    } catch (error) {
      console.error('Error cancelling daily notifications:', error);
    }
  }

  async cancelSnoozeNotifications(): Promise<void> {
    try {
      // Cancel all snooze notifications
      for (const id of this.snoozeNotificationIds) {
        await Notifications.cancelScheduledNotificationAsync(id);
      }
      this.snoozeNotificationIds = [];
      console.log('🗑️ Snooze notifications cancelled');
    } catch (error) {
      console.error('Error cancelling snooze notifications:', error);
    }
  }

  async scheduleSnoozeNotification(minutes: number, originalNotificationId?: string): Promise<string | null> {
    try {
      // Prevent duplicate processing
      if (originalNotificationId && this.processedNotificationIds.has(originalNotificationId)) {
        console.log('⚠️ Notification already processed, skipping duplicate snooze');
        return null;
      }

      if (originalNotificationId) {
        this.processedNotificationIds.add(originalNotificationId);
        // Clear processed ID after a delay to allow future snoozes
        setTimeout(() => {
          this.processedNotificationIds.delete(originalNotificationId);
        }, 2000);
      }

      const identifier = await Notifications.scheduleNotificationAsync({
        content: {
          title: 'Time for Kegel Workout 💪',
          subtitle: '✅ Tap here to start workout',
          body: `Snoozed reminder - ${minutes < 60 ? `${minutes} minutes have passed` : `${minutes / 60} hour${minutes > 60 ? 's have passed' : ' has passed'}`}`,
          sound: true,
          categoryIdentifier: 'kegel_reminder', // Apply same category for recursive snoozing
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
          seconds: minutes * 60,
          repeats: false, // One-time notification
        },
      });

      // Track as snooze notification
      this.snoozeNotificationIds.push(identifier);
      console.log(`⏰ Scheduled snooze notification for ${minutes} minutes with ID: ${identifier}`);
      return identifier;
    } catch (error) {
      console.error(`Error scheduling snooze notification for ${minutes} minutes:`, error);
      return null;
    }
  }

  private async scheduleNotificationAt(hour: number, minute: number = 0): Promise<string | null> {
    try {
      const identifier = await Notifications.scheduleNotificationAsync({
        content: {
          title: 'Time for Kegel Workout 💪',
          subtitle: '✅ Tap here to start workout',
          body: 'Press & hold to snooze reminder',
          sound: true,
          categoryIdentifier: 'kegel_reminder', // Apply category to enable actions
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DAILY,
          hour: hour,
          minute: minute,
        },
      });

      console.log(`⏰ Scheduled daily notification at ${hour}:${minute.toString().padStart(2, '0')} with ID: ${identifier}`);
      return identifier;
    } catch (error) {
      console.error(`Error scheduling notification at ${hour}:${minute}:`, error);
      return null;
    }
  }

  async scheduleReminders(frequency: ReminderFrequency): Promise<void> {
    try {
      // Cancel ALL scheduled notifications to start fresh (nuclear approach)
      await Notifications.cancelAllScheduledNotificationsAsync();
      console.log('🗑️ ALL scheduled notifications cancelled');

      // Check if we have permissions
      const hasPermissions = await this.getPermissions();
      if (!hasPermissions) {
        console.log('⚠️ No notification permissions, skipping reminder scheduling');
        return;
      }

      // Schedule notifications based on frequency
      switch (frequency) {
        case 0:
          // No reminders - already cancelled above
          console.log('📵 No reminders scheduled');
          break;

        case 1:
          // 1 reminder at 14:00 (2 PM)
          const id1 = await this.scheduleNotificationAt(14, 0);
          if (id1) this.dailyNotificationIds.push(id1);
          break;

        case 2:
          // 2 reminders at 14:00 and 18:00 (2 PM and 6 PM)
          const id2a = await this.scheduleNotificationAt(14, 0);
          const id2b = await this.scheduleNotificationAt(18, 0);
          if (id2a) this.dailyNotificationIds.push(id2a);
          if (id2b) this.dailyNotificationIds.push(id2b);
          break;

        case 3:
          // 3 reminders at 10:00, 14:00, and 18:00 (10 AM, 2 PM, and 6 PM)
          const id3a = await this.scheduleNotificationAt(10, 0);
          const id3b = await this.scheduleNotificationAt(14, 0);
          const id3c = await this.scheduleNotificationAt(18, 0);
          if (id3a) this.dailyNotificationIds.push(id3a);
          if (id3b) this.dailyNotificationIds.push(id3b);
          if (id3c) this.dailyNotificationIds.push(id3c);
          break;

        default:
          console.log('❓ Unknown reminder frequency:', frequency);
          break;
      }

      console.log(`✅ Scheduled ${frequency} daily reminder(s)`);
    } catch (error) {
      console.error('Error scheduling reminders:', error);
    }
  }

  async loadAndApplyStoredFrequency(): Promise<void> {
    try {
      const storedFrequency = await storageService.getReminderFrequency();
      await this.scheduleReminders(storedFrequency);
      console.log(`🔄 Applied stored reminder frequency: ${storedFrequency}`);
    } catch (error) {
      console.error('Error loading and applying stored frequency:', error);
    }
  }

  async getAllScheduledNotifications(): Promise<Notifications.NotificationRequest[]> {
    try {
      return await Notifications.getAllScheduledNotificationsAsync();
    } catch (error) {
      console.error('Error getting scheduled notifications:', error);
      return [];
    }
  }

  // Check if an action identifier is a snooze action
  isSnoozeAction(actionIdentifier: string): boolean {
    return Object.values(SNOOZE_ACTIONS).includes(actionIdentifier as any);
  }

  // Get snooze duration in minutes from action identifier
  getSnoozeDuration(actionIdentifier: string): number | null {
    return SNOOZE_DURATIONS[actionIdentifier] || null;
  }
}

// Export singleton instance
export const notificationService = new NotificationService();

// Export default for convenience
export default notificationService;