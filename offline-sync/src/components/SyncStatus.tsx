import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { useAppStore } from '../store/appStore';

export function SyncStatus() {
  const { 
    isOnline, 
    operations, 
    syncInProgress, 
    serverStateVersion, 
    sync 
  } = useAppStore();

  const handleManualSync = () => {
    if (isOnline && !syncInProgress) {
      sync();
    }
  };

  return (
    <View className="flex-row justify-between items-center">
      <View className="flex-1">
        <Text className="text-sm text-gray-600">
          Server Version: {serverStateVersion}
        </Text>
        <Text className="text-sm text-gray-600">
          Pending Operations: {operations.length}
        </Text>
        {!isOnline && operations.length > 0 && (
          <Text className="text-xs text-orange-600 mt-1">
            Operations will sync when online
          </Text>
        )}
      </View>
      
      {isOnline && operations.length > 0 && !syncInProgress && (
        <TouchableOpacity
          onPress={handleManualSync}
          className="bg-blue-600 px-3 py-2 rounded-lg"
        >
          <Text className="text-white text-sm font-medium">Sync Now</Text>
        </TouchableOpacity>
      )}
      
      {syncInProgress && (
        <View className="bg-blue-100 px-3 py-2 rounded-lg">
          <Text className="text-blue-800 text-sm font-medium">Syncing...</Text>
        </View>
      )}
    </View>
  );
}
