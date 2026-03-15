import { Tabs } from "expo-router";
import { Ionicons } from '@expo/vector-icons';
import { Colors } from "../../styles/theme";
import React from 'react';
import { View, Dimensions } from 'react-native';
import ProgressNavBar from '../../assets/icons/ProgressNavBar';
import ProfileNavBar from '../../assets/icons/ProfileNavBar';
import { BottomTabBar } from '@react-navigation/bottom-tabs';
import { Image } from 'expo-image';

const { width } = Dimensions.get('window');

export default function TabsLayout() {

  // Custom Tab Bar Component with split border
  const CustomTabBar = (props: any) => {
    return (
      <View style={{ position: 'relative' }}>
        <BottomTabBar {...props} />
        {/* Split border - left side */}
        <View 
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: (width - 40) * 0.4, // 40% of usable width (accounting for padding)
            height: 1,
            backgroundColor: Colors.navBorder,
            zIndex: 10,
          }}
        />
        {/* Split border - right side */}
        <View 
          style={{
            position: 'absolute',
            top: 0,
            right: 0,
            width: (width - 40) * 0.4, // 40% of usable width (accounting for padding)
            height: 1,
            backgroundColor: Colors.navBorder,
            zIndex: 10,
          }}
        />
      </View>
    );
  };

  return (
    <Tabs 
      tabBar={(props) => <CustomTabBar {...props} />}
      screenOptions={{
        tabBarActiveTintColor: '#ED0000',  // Change from blue to your desired color
        tabBarInactiveTintColor: '#9CA3AF',
        headerShown: false,
        tabBarStyle: {
          backgroundColor: Colors.background,
          borderTopWidth: 0, // Remove default border
          paddingTop: 0,
          paddingBottom: 0,
          height: 61,
          paddingHorizontal: 20,
        },
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '600',
          marginTop:14,
        },
      }}
    >
      <Tabs.Screen
        name="progress"
        options={{
          title: 'Progress',
          tabBarIcon: ({ focused, size }) => (
            <ProgressNavBar 
              width={20} 
              height={20} 
              color={focused ? '#ED0000' : '#9CA3AF'}
              style={{ marginTop: 15 }}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="workout"
        options={{
          title: 'Workout',
          tabBarLabelStyle: {
            fontSize: 12,
            fontWeight: '600',
            marginTop: 5,    // Specific margin for workout text only
          },
          tabBarIcon: ({ focused, size }) => (
            <View style={{ marginTop: -35 }}>
              <Image 
                source={focused 
                  ? require('../../assets/icons/WorkoutNavBar.png')
                  : require('../../assets/icons/WorkoutInactiveNavBar.png')
                } 
                style={{ width: 100, height: 100 }}
                contentFit="contain"
                cachePolicy="memory-disk"
                priority="high"
                transition={null}
                recyclingKey={focused ? 'active' : 'inactive'}
              />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: ({ focused, size }) => (
            <ProfileNavBar 
              width={18} 
              height={18} 
              color={focused ? '#ED0000' : '#9CA3AF'}
              style={{ marginTop: 13 }}
            />
          ),
        }}
      />
    </Tabs>
  );
} 