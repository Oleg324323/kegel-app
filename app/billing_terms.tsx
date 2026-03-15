import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../styles/theme';

export default function BillingTermsScreen() {
  const router = useRouter();

  const handleBack = () => {
    router.back();
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.headerLeft} onPress={handleBack}>
          <Ionicons name="chevron-back" size={32} color="#E5E5E5" />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>Billing Terms</Text>
        </View>
        <View style={styles.headerRight} />
      </View>

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        <View style={styles.content}>
          <Text style={styles.paragraph}>
            Subscription unlocks all workout programs and additional functionality.
          </Text>

          <Text style={styles.paragraph}>
            The subscription automatically renews after free trial ends (if applicable), unless auto-renew is turned off at least 24 hours before the end of the current period.
          </Text>

          <Text style={styles.paragraph}>
            Your Apple ID payment method will be charged when the purchase is confirmed.
          </Text>

          <Text style={styles.paragraph}>
            The subscription renews automatically at the end of each period, until you cancel.
          </Text>

          <Text style={styles.paragraph}>
            To avoid being charged, cancel the subscription in your Apple ID account settings at least 24 hours before the end of the trial or the current subscription period. Deleting the application does not cancel your subscription.
          </Text>

          <Text style={styles.paragraph}>
            Any unused portion of a free trial period, if offered, will be forfeited when the user purchases a subscription to that publication, where applicable.
          </Text>

          <Text style={styles.paragraph}>
            The price indicated is for United States customers. Pricing in other countries depends on the country of your residence and may be converted to your local currency.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#030915',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerLeft: {
    opacity: 0.8,
    width: 36,
    paddingTop: 59,
    zIndex: 10,
    left: 20,
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerRight: {
    width: 36,
    right: 35,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '600',
    color: Colors.textPrimary,
    top: 28,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
  content: {
    flex: 1,
    paddingHorizontal: 30,
    paddingTop: 40,
    paddingBottom: 100,
  },
  paragraph: {
    fontSize: 16,
    fontWeight: '400',
    color: Colors.textSecondary,
    lineHeight: 24,
    marginBottom: 20,
    textAlign: 'left',
  },
});
