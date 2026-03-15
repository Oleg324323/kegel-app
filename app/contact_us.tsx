import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Linking,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../styles/theme';

export default function ContactUsScreen() {
  const router = useRouter();

  const handleBack = () => {
    router.back();
  };

  const handleEmailPress = async () => {
    const emailUrl = 'mailto:support@kegelpower.pro';
    try {
      const supported = await Linking.canOpenURL(emailUrl);
      if (supported) {
        await Linking.openURL(emailUrl);
      } else {
        console.error('Cannot open email client');
      }
    } catch (error) {
      console.error('Error opening email:', error);
    }
  };

  const handleWhatsAppPress = async () => {
    const whatsappUrl = 'http://wa.me/+79169882869';
    try {
      const supported = await Linking.canOpenURL(whatsappUrl);
      if (supported) {
        await Linking.openURL(whatsappUrl);
      } else {
        console.error('Cannot open WhatsApp');
      }
    } catch (error) {
      console.error('Error opening WhatsApp:', error);
    }
  };

  const handleTelegramPress = async () => {
    const telegramUrl = 'http://t.me/Ilya_Volk';
    try {
      const supported = await Linking.canOpenURL(telegramUrl);
      if (supported) {
        await Linking.openURL(telegramUrl);
      } else {
        console.error('Cannot open Telegram');
      }
    } catch (error) {
      console.error('Error opening Telegram:', error);
    }
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.headerLeft} onPress={handleBack}>
          <Ionicons name="chevron-back" size={32} color="#E5E5E5" />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>Contact Us</Text>
        </View>
        <View style={styles.headerRight} />
      </View>

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        <View style={styles.content}>
          {/* Email Card */}
          <TouchableOpacity
            style={styles.contactCard}
            onPress={handleEmailPress}
          >
            <Ionicons name="mail-outline" size={24} color={Colors.textSecondary} style={styles.contactIcon} />
            <Text style={styles.contactText}>support@kegelpower.pro</Text>
          </TouchableOpacity>

          {/* WhatsApp Card */}
          <TouchableOpacity
            style={styles.contactCard}
            onPress={handleWhatsAppPress}
          >
            <Ionicons name="logo-whatsapp" size={24} color={Colors.textSecondary} style={styles.contactIcon} />
            <Text style={styles.contactText}>+7 916 988 28 69</Text>
          </TouchableOpacity>

          {/* Telegram Card */}
          <TouchableOpacity
            style={styles.contactCard}
            onPress={handleTelegramPress}
          >
            <Ionicons name="paper-plane-outline" size={24} color={Colors.textSecondary} style={styles.contactIcon} />
            <Text style={styles.contactText}>@Ilya_Volk</Text>
          </TouchableOpacity>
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
  },
  contactCard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 20,
    paddingHorizontal: 20,
    marginBottom: 15,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },
  contactIcon: {
    marginRight: 12,
  },
  contactText: {
    flex: 1,
    fontSize: 16,
    fontWeight: '400',
    color: Colors.textSecondary,
    lineHeight: 22,
  },
});
