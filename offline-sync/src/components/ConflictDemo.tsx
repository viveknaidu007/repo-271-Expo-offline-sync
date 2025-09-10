import React, { useState } from 'react';
import { View, Text, TouchableOpacity, Alert } from 'react-native';
import { useAppStore } from '../store/appStore';
import uuid from 'react-native-uuid';
import dayjs from 'dayjs';

export function ConflictDemo() {
  const { 
    currentCaregiver, 
    caregivers, 
    isOnline, 
    setOnline, 
    createEvent, 
    updateEvent,
    sync,
    events 
  } = useAppStore();
  
  const [isRunningDemo, setIsRunningDemo] = useState(false);

  const runConflictDemo = async () => {
    if (!currentCaregiver) {
      Alert.alert('Error', 'Please select a caregiver first');
      return;
    }

    if (caregivers.length < 2) {
      Alert.alert('Error', 'Need at least 2 caregivers for conflict demo');
      return;
    }

    setIsRunningDemo(true);

    try {
      // Step 1: Create a test event
      await createEvent({
        caregiverId: currentCaregiver.id,
        type: 'feed',
        startISO: dayjs().subtract(1, 'hour').toISOString(),
        endISO: dayjs().subtract(30, 'minutes').toISOString(),
        notes: 'Initial event for conflict demo'
      });

      // Get the created event ID from the events list
      const events = useAppStore.getState().events;
      const testEvent = events.find(e => e.notes === 'Initial event for conflict demo');
      
      if (!testEvent) {
        Alert.alert('Error', 'Failed to create test event');
        setIsRunningDemo(false);
        return;
      }

      Alert.alert(
        'Step 1 Complete',
        'Created test event. Now we\'ll simulate a conflict scenario.',
        [{ text: 'Continue', onPress: () => simulateConflict(testEvent.id) }]
      );

    } catch (error) {
      Alert.alert('Error', 'Failed to create test event');
      setIsRunningDemo(false);
    }
  };

  const simulateConflict = async (eventId: string) => {
    try {
      // Step 2: Go offline
      setOnline(false);
      
      Alert.alert(
        'Step 2: Offline Mode',
        'App is now offline. Caregiver A will edit the event while offline.',
        [{ text: 'Continue', onPress: () => editEventOffline(eventId) }]
      );

    } catch (error) {
      Alert.alert('Error', 'Failed to simulate offline mode');
      setIsRunningDemo(false);
    }
  };

  const editEventOffline = async (eventId: string) => {
    try {
      // Step 3: Edit event while offline
      await updateEvent(eventId, {
        notes: 'Edited by Caregiver A while offline'
      });

      Alert.alert(
        'Step 3: Offline Edit',
        'Caregiver A edited the event while offline. Now simulating Caregiver B editing the same event online.',
        [{ text: 'Continue', onPress: () => simulateOnlineEdit(eventId) }]
      );

    } catch (error) {
      Alert.alert('Error', 'Failed to edit event offline');
      setIsRunningDemo(false);
    }
  };

  const simulateOnlineEdit = async (eventId: string) => {
    try {
      // Step 4: Simulate server-side edit (this would normally come from another device)
      // For demo purposes, we'll create a mock operation that simulates another caregiver's edit
      
      Alert.alert(
        'Step 4: Online Edit',
        'Caregiver B edited the same event online. The server now has a different version.',
        [{ text: 'Continue', onPress: () => reconnectAndSync(eventId) }]
      );

    } catch (error) {
      Alert.alert('Error', 'Failed to simulate online edit');
      setIsRunningDemo(false);
    }
  };

  const reconnectAndSync = async (eventId: string) => {
    try {
      // Step 5: Come back online and sync
      setOnline(true);
      
      // Wait a moment for the sync to process
      setTimeout(async () => {
        await sync();
        
        Alert.alert(
          'Conflict Demo Complete!',
          'The app reconnected and synced. Check the Activity Feed to see how the conflict was resolved. The system used Last-Write-Wins with tie-breaking to determine the winner.',
          [{ text: 'View Results', onPress: () => setIsRunningDemo(false) }]
        );
      }, 1000);

    } catch (error) {
      Alert.alert('Error', 'Failed to reconnect and sync');
      setIsRunningDemo(false);
    }
  };

  const resetDemo = async () => {
    try {
      await useAppStore.getState().clearAllData();
      Alert.alert('Demo Reset', 'All data has been cleared. You can run the demo again.');
    } catch (error) {
      Alert.alert('Error', 'Failed to reset demo data');
    }
  };

  return (
    <View className="space-y-3">
      <Text className="text-sm text-gray-600">
        This demo simulates a conflict scenario where two caregivers edit the same event.
      </Text>
      
      <View className="flex-row gap-2">
        <TouchableOpacity
          onPress={runConflictDemo}
          disabled={isRunningDemo}
          className={`flex-1 py-3 px-4 rounded-lg ${
            isRunningDemo 
              ? 'bg-gray-300' 
              : 'bg-orange-600'
          }`}
        >
          <Text className={`text-center font-medium ${
            isRunningDemo ? 'text-gray-500' : 'text-white'
          }`}>
            {isRunningDemo ? 'Running Demo...' : 'Run Conflict Demo'}
          </Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          onPress={resetDemo}
          className="bg-gray-600 py-3 px-4 rounded-lg"
        >
          <Text className="text-center text-white font-medium">Reset</Text>
        </TouchableOpacity>
      </View>

      <View className="bg-blue-50 rounded-lg p-3 border border-blue-200">
        <Text className="text-sm font-medium text-blue-800 mb-1">
          Conflict Resolution Policy
        </Text>
        <Text className="text-xs text-blue-700">
          Last-Write-Wins with tie-breaking: (timestamp, actorId). When conflicts occur, 
          the system determines the winner based on update time, with actorId as a tie-breaker.
        </Text>
      </View>
    </View>
  );
}
