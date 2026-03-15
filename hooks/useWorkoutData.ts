/**
 * Custom hook for managing workout data with real-time synchronization
 * Provides unified state management for workout screen and other components
 * Handles automatic updates when workouts are completed
 */

import { useState, useEffect, useCallback } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { storageService, WeekData, DayData } from '../services/storageService';
import { subscribeToWorkoutEvents, subscribeToDataRefreshEvents } from '../utils/workoutEvents';

interface UseWorkoutDataReturn {
  // Data state
  weeksData: WeekData[];
  isLoadingWeeks: boolean;
  
  // Chosen day state
  chosenWeekIndex: number;
  chosenDayIndex: number;
  setChosenWeekIndex: (index: number) => void;
  setChosenDayIndex: (index: number) => void;
  chosenDayTrainingDay: number;
  
  // Phase state
  currentPhase: number;
  isLoadingPhase: boolean;
  phaseResetTrigger: number; // timestamp to trigger phase scroll reset
  
  // Current indices (today's position)
  currentWeekIndex: number;
  currentDayIndex: number;
  
  // Computed data
  currentWeekData: WeekData | null;
  chosenDay: DayData | null;
  isCurrentDay: boolean;
  
  // Actions
  refreshWorkoutData: () => Promise<void>;
}

export const useWorkoutData = (): UseWorkoutDataReturn => {
  // Core state
  const [weeksData, setWeeksData] = useState<WeekData[]>([]);
  const [isLoadingWeeks, setIsLoadingWeeks] = useState(true);
  
  // Chosen day state
  const [chosenWeekIndex, setChosenWeekIndex] = useState(0);
  const [chosenDayIndex, setChosenDayIndex] = useState(0);
  const [chosenDayTrainingDay, setChosenDayTrainingDay] = useState(0);
  
  // Phase state
  const [currentPhase, setCurrentPhase] = useState(1);
  const [isLoadingPhase, setIsLoadingPhase] = useState(true);
  const [phaseResetTrigger, setPhaseResetTrigger] = useState(0);

  // Generate weeks starting from user's first workout date
  const generateWeeksData = async (): Promise<WeekData[]> => {
    const today = new Date();
    
    // Get user's first workout date from storage
    const firstWorkoutDateStr = await storageService.getFirstWorkoutDate();
    
    let startDate: Date;
    if (firstWorkoutDateStr) {
      // Parse the first workout date
      const firstWorkoutDate = new Date(firstWorkoutDateStr);
      
      // Find Monday of the week containing first workout date (Week 1 starts here)
      const dayOfWeek = firstWorkoutDate.getDay();
      const daysToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1; // Sunday is 0, Monday is 1
      startDate = new Date(firstWorkoutDate);
      startDate.setDate(firstWorkoutDate.getDate() - daysToMonday);
    } else {
      // Fallback: if no first workout date, use current week Monday
      const dayOfWeek = today.getDay();
      const daysToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
      startDate = new Date(today);
      startDate.setDate(today.getDate() - daysToMonday);
    }
    
    const weeks: WeekData[] = [];
    const dayNames = ['mo', 'tu', 'we', 'th', 'fr', 'sa', 'su'];
    
    // Calculate how many weeks from start date to current date + some future weeks
    const msPerWeek = 7 * 24 * 60 * 60 * 1000; // milliseconds per week
    const weeksFromStartToCurrent = Math.floor((today.getTime() - startDate.getTime()) / msPerWeek);
    const totalWeeks = Math.max(weeksFromStartToCurrent + 8, 12); // Show current + 8 future weeks, minimum 12 weeks
    
    for (let weekIndex = 0; weekIndex < totalWeeks; weekIndex++) {
      const weekStartDate = new Date(startDate);
      weekStartDate.setDate(startDate.getDate() + (weekIndex * 7));
      
      const days: DayData[] = [];
      
      for (let dayIndex = 0; dayIndex < 7; dayIndex++) {
        const currentDate = new Date(weekStartDate);
        currentDate.setDate(weekStartDate.getDate() + dayIndex);
        
        const dayNumber = currentDate.getDate();
        const isToday = currentDate.toDateString() === today.toDateString();
        
        // Convert date to YYYY-MM-DD format for storage service
        const year = currentDate.getFullYear();
        const month = String(currentDate.getMonth() + 1).padStart(2, '0');
        const day = String(currentDate.getDate()).padStart(2, '0');
        const dateString = `${year}-${month}-${day}`;
        
        const sessionsCompleted = await storageService.getWorkoutCount(dateString);
        
        days.push({
          dayOfWeek: dayIndex + 1,
          dayNumber,
          dayName: dayNames[dayIndex],
          sessionsCompleted,
          isToday
        });
      }
      
      // Generate week titles
      let weekTitle;
      if (weekIndex === 0) {
        weekTitle = "First Steps to Kegel";
      } else if (weekIndex === 1) {
        weekTitle = "Mastering the Essentials";
      } else if (weekIndex >= 2 && weekIndex <= 7) {
        weekTitle = "Building Core Strength";
      } else {
        weekTitle = "Maintaining the Strength";
      }
      
      weeks.push({
        week: weekIndex + 1,
        title: weekTitle,
        isUnlocked: weekIndex <= 7, // First 8 weeks unlocked
        days
      });
    }
   
   return weeks;
  };

  // Find current week and day indices
  const findCurrentIndices = useCallback(() => {
    for (let weekIndex = 0; weekIndex < weeksData.length; weekIndex++) {
      for (let dayIndex = 0; dayIndex < weeksData[weekIndex].days.length; dayIndex++) {
        if (weeksData[weekIndex].days[dayIndex].isToday) {
          return { weekIndex, dayIndex };
        }
      }
    }
    
    // Default to first week, first day if today is not found
    return { weekIndex: 0, dayIndex: 0 };
  }, [weeksData]);

  // Load weeks data from preloaded cache, cached data, or generate fresh data
  const loadWeeksData = async () => {
    setIsLoadingWeeks(true);
    setIsLoadingPhase(true);
    try {
      
      // Check if we have valid cached data
      const isValid = await storageService.isWeeksCacheValid();
      
      if (isValid) {
        // Use cached data (instant loading)
        console.log('⚡ Loading weeks data from cache (instant)');
        const cachedData = await storageService.getCachedWeeksData();
        
        if (cachedData.length > 0) {
          setWeeksData(cachedData);
        }
      }
      
      if (!isValid || weeksData.length === 0) {
        // Cache is invalid or empty, regenerate data
        console.log('🔄 Cache invalid, regenerating weeks data...');
        const freshData = await generateWeeksData();
        setWeeksData(freshData);
        
        // Update cache for future use
        await storageService.setCachedWeeksData(freshData);
        await storageService.setWeeksCacheDate(storageService.getTodayDateString());
        console.log('✅ Weeks data regenerated and cached');
      }
      
      // Load current phase data
      const phaseData = await storageService.getCurrentPhase();
      setCurrentPhase(phaseData);
      console.log(`📊 Current phase loaded: ${phaseData}`);
      
    } catch (error) {
      console.error('❌ Error loading data:', error);
      setWeeksData([]);
      setCurrentPhase(1);
    } finally {
      setIsLoadingWeeks(false);
      setIsLoadingPhase(false);
    }
  };

  // Public refresh function
  const refreshWorkoutData = useCallback(async () => {
    await loadWeeksData();
  }, []);

  // Initialize first workout date if needed (for new users)
  useEffect(() => {
    const initializeFirstWorkoutDate = async () => {
      try {
        const firstWorkoutDate = await storageService.getFirstWorkoutDate();
        const lastCheckedDate = await storageService.getLastCheckedDate();
        
        // First time setup - either no lastCheckedDate OR no firstWorkoutDate
        if (!lastCheckedDate || !firstWorkoutDate) {
          const today = storageService.getTodayDateString();
          console.log('🚀 First-time workout screen access - initializing first workout date');
          await storageService.setFirstWorkoutDate(today);
          await storageService.setLastCheckedDate(today);
        }
      } catch (error) {
        console.error('Error initializing first workout date:', error);
      }
    };
    
    initializeFirstWorkoutDate();
  }, []);

  // Load initial weeks data
  useEffect(() => {
    loadWeeksData();
  }, []); // Only load once on mount

  // Subscribe to workout completion events for real-time updates
  useEffect(() => {
    const unsubscribe = subscribeToWorkoutEvents(async (completedDate) => {
      console.log(`🔄 Workout completed for ${completedDate}, refreshing data...`);
      await refreshWorkoutData();
    });

    return unsubscribe;
  }, [refreshWorkoutData]);

  // Subscribe to data refresh events for app activation updates
  useEffect(() => {
    const unsubscribe = subscribeToDataRefreshEvents(async (reason) => {
      console.log(`🔄 Data refresh requested due to: ${reason}`);
      await refreshWorkoutData();
    });

    return unsubscribe;
  }, [refreshWorkoutData]);

  // Reset chosen day and phase when screen gains focus
  useFocusEffect(
    useCallback(() => {
      if (weeksData.length > 0) {
        const { weekIndex: todayWeekIndex, dayIndex: todayDayIndex } = findCurrentIndices();
        console.log(`🎯 Resetting chosen day to today: week index ${todayWeekIndex}, day index ${todayDayIndex}`);
        setChosenWeekIndex(todayWeekIndex);
        setChosenDayIndex(todayDayIndex);
      }
      
      // Trigger phase reset when focusing (covers tab switches, exercise close)
      if (!isLoadingPhase && currentPhase > 0) {
        const timestamp = Date.now();
        console.log(`🎯 Triggering phase reset to current phase: ${currentPhase}`);
        setPhaseResetTrigger(timestamp);
      }
    }, [weeksData, findCurrentIndices, isLoadingPhase, currentPhase])
  );

  // Also reset chosen day and phase when data first loads
  useEffect(() => {
    if (weeksData.length > 0 && !isLoadingWeeks) {
      const { weekIndex: todayWeekIndex, dayIndex: todayDayIndex } = findCurrentIndices();
      setChosenWeekIndex(todayWeekIndex);
      setChosenDayIndex(todayDayIndex);
    }
    
    // Trigger phase reset when phase data loads (covers initial load and data refresh)
    if (!isLoadingPhase && currentPhase > 0) {
      const timestamp = Date.now();
      console.log(`🎯 Triggering phase reset to current phase: ${currentPhase}`);
      setPhaseResetTrigger(timestamp);
    }
  }, [weeksData, isLoadingWeeks, findCurrentIndices, isLoadingPhase, currentPhase]);

  // Calculate current indices
  const { weekIndex: currentWeekIndex, dayIndex: currentDayIndex } = findCurrentIndices();

  // Update chosen day training day when chosen day changes
  useEffect(() => {
    const updateChosenDayTrainingDay = async () => {
      if (weeksData.length > 0 && chosenWeekIndex < weeksData.length) {
        const chosenWeekData = weeksData[chosenWeekIndex];
        if (chosenWeekData && chosenDayIndex < chosenWeekData.days.length) {
          const chosenDayData = chosenWeekData.days[chosenDayIndex];
          
          // Calculate the date for the chosen day
          const firstWorkoutDateStr = await storageService.getFirstWorkoutDate();
          if (firstWorkoutDateStr) {
            const firstWorkoutDate = new Date(firstWorkoutDateStr);
            const dayOfWeek = firstWorkoutDate.getDay();
            const daysToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
            const startDate = new Date(firstWorkoutDate);
            startDate.setDate(firstWorkoutDate.getDate() - daysToMonday);
            
            // Calculate chosen day's actual date
            const chosenDate = new Date(startDate);
            chosenDate.setDate(startDate.getDate() + (chosenWeekIndex * 7) + chosenDayIndex);
            
            const year = chosenDate.getFullYear();
            const month = String(chosenDate.getMonth() + 1).padStart(2, '0');
            const day = String(chosenDate.getDate()).padStart(2, '0');
            const chosenDateString = `${year}-${month}-${day}`;
            
            // Get training day for this date
            const trainingDay = await storageService.getTrainingDayForDate(chosenDateString);
            setChosenDayTrainingDay(trainingDay);
          } else {
            setChosenDayTrainingDay(0);
          }
        }
      }
    };
    
    updateChosenDayTrainingDay();
  }, [weeksData, chosenWeekIndex, chosenDayIndex]);

  // Computed values
  const currentWeekData = weeksData[chosenWeekIndex] || null;
  const chosenDay = currentWeekData?.days?.[chosenDayIndex] || null;
  const isCurrentDay = chosenWeekIndex === currentWeekIndex && chosenDayIndex === currentDayIndex;

  return {
    // Data state
    weeksData,
    isLoadingWeeks,
    
    // Chosen day state
    chosenWeekIndex,
    chosenDayIndex,
    setChosenWeekIndex,
    setChosenDayIndex,
    chosenDayTrainingDay,
    
    // Phase state
    currentPhase,
    isLoadingPhase,
    phaseResetTrigger,
    
    // Current indices (today's position)
    currentWeekIndex,
    currentDayIndex,
    
    // Computed data
    currentWeekData,
    chosenDay,
    isCurrentDay,
    
    // Actions
    refreshWorkoutData,
  };
};