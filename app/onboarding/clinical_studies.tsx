import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  ScrollView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as WebBrowser from 'expo-web-browser';
import { Colors } from '../../styles/theme';

const { width, height } = Dimensions.get('window');

export default function ClinicalStudiesScreen() {
  const router = useRouter();

  const handleBack = () => {
    router.back();
  };

  const handleOpenLink = async (url: string) => {
    await WebBrowser.openBrowserAsync(url);
  };

  const studies = [
    {
      title: 'Randomised controlled trial of pelvic floor muscle exercises',
      url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC1324914/',
    },
    {
      title: 'Treatment for premature ejaculation',
      url: 'https://pubmed.ncbi.nlm.nih.gov/8699493/',
    },
    {
      title: 'Pelvic floor exercises and rehabilitation in lifelong premature ejaculation',
      url: 'https://pubmed.ncbi.nlm.nih.gov/25017593/',
    },
  ];

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.headerLeft} onPress={handleBack}>
          <Ionicons name="chevron-back" size={32} color="#E5E5E5" />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>Clinical Studies</Text>
        </View>
        <View style={styles.headerRight} />
      </View>

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        <View style={styles.content}>
          {/* Clinical Study Links */}
          {studies.map((study, index) => (
            <TouchableOpacity
              key={index}
              style={styles.studyLink}
              onPress={() => handleOpenLink(study.url)}
            >
              <Text style={styles.studyLinkText}>
                {study.title}
              </Text>
              <Ionicons name="open-outline" size={20} color={Colors.textSecondary} style={styles.studyLinkIcon} />
            </TouchableOpacity>
          ))}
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
  title: {
    fontSize: 21,
    fontWeight: '600',
    color: Colors.textPrimary,
    textAlign: 'center',
    lineHeight: 32,
    marginBottom: 30,
  },
  description: {
    fontSize: 19,
    fontWeight: '400',
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 25,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '600',
    color: Colors.textPrimary,
    top: 28,
  },
  studyLink: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 20,
    paddingHorizontal: 20,
    marginBottom: 15,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },
  studyLinkText: {
    flex: 1,
    fontSize: 16,
    fontWeight: '400',
    color: Colors.textSecondary,
    lineHeight: 22,
  },
  studyLinkIcon: {
    marginLeft: 12,
  },
});
