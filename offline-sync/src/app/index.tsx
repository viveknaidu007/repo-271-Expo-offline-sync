import React, { useEffect } from "react";
import { Text, View, ScrollView, TouchableOpacity, Alert } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAppStore } from "../store/appStore";
import { CaregiverSelector } from "../components/CaregiverSelector";
import { OfflineToggle } from "../components/OfflineToggle";
import { EventForm } from "../components/EventForm";
import { ActivityFeed } from "../components/ActivityFeed";
import { SyncStatus } from "../components/SyncStatus";
import { ConflictDemo } from "../components/ConflictDemo";

export default function Page() {
  const { initialize, currentCaregiver, isOnline, syncInProgress } = useAppStore();
  const { top } = useSafeAreaInsets();

  useEffect(() => {
    initialize();
  }, []);

  return (
    <View className="flex flex-1 bg-gray-50">
      <View style={{ paddingTop: top }} className="bg-white shadow-sm">
        <Header />
      </View>
      
      <ScrollView className="flex-1">
        <View className="p-4 space-y-4">
          {/* Status Bar */}
          <View className="bg-white rounded-lg p-4 shadow-sm">
            <View className="flex-row justify-between items-center mb-3">
              <Text className="text-lg font-semibold text-gray-900">Baby Care Tracker</Text>
              <OfflineToggle />
            </View>
            
            <SyncStatus />
          </View>

          {/* Caregiver Selection */}
          <View className="bg-white rounded-lg p-4 shadow-sm">
            <Text className="text-md font-medium text-gray-700 mb-3">Current Caregiver</Text>
            <CaregiverSelector />
          </View>

          {/* Quick Actions */}
          {currentCaregiver && (
            <View className="bg-white rounded-lg p-4 shadow-sm">
              <Text className="text-md font-medium text-gray-700 mb-3">Quick Actions</Text>
              <EventForm />
            </View>
          )}

          {/* Conflict Demo */}
          <View className="bg-white rounded-lg p-4 shadow-sm">
            <Text className="text-md font-medium text-gray-700 mb-3">Conflict Demo</Text>
            <ConflictDemo />
          </View>

          {/* Activity Feed */}
          <View className="bg-white rounded-lg p-4 shadow-sm">
            <Text className="text-md font-medium text-gray-700 mb-3">Activity Feed</Text>
            <ActivityFeed />
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

function Header() {
  const { syncInProgress, operations } = useAppStore();
  
  return (
    <View className="px-4 h-14 flex items-center flex-row justify-between">
      <Text className="font-bold text-xl text-gray-900">Baby Care</Text>
      
      <View className="flex flex-row items-center gap-3">
        {operations.length > 0 && (
          <View className="bg-orange-100 px-2 py-1 rounded-full">
            <Text className="text-xs text-orange-800 font-medium">
              {operations.length} pending
            </Text>
          </View>
        )}
        
        {syncInProgress && (
          <View className="bg-blue-100 px-2 py-1 rounded-full">
            <Text className="text-xs text-blue-800 font-medium">
              Syncing...
            </Text>
          </View>
        )}
      </View>
    </View>
  );
}
