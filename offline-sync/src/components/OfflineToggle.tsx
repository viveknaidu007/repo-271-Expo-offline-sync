import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { useAppStore } from '../store/appStore';

export function OfflineToggle() {
  const { isOnline, setOnline } = useAppStore();

  const handleToggle = () => {
    setOnline(!isOnline);
  };

  return (
    <TouchableOpacity
      onPress={handleToggle}
      className={`px-3 py-2 rounded-full flex-row items-center ${
        isOnline 
          ? 'bg-green-100 border border-green-300' 
          : 'bg-red-100 border border-red-300'
      }`}
    >
      <View
        className={`w-2 h-2 rounded-full mr-2 ${
          isOnline ? 'bg-green-500' : 'bg-red-500'
        }`}
      />
      <Text
        className={`text-xs font-medium ${
          isOnline ? 'text-green-800' : 'text-red-800'
        }`}
      >
        {isOnline ? 'Online' : 'Offline'}
      </Text>
    </TouchableOpacity>
  );
}
