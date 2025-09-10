import React, { useState } from 'react';
import { View, Text, TouchableOpacity, Modal, Alert, TextInput } from 'react-native';
import { useAppStore } from '../store/appStore';
import { Caregiver } from '../types';

export function CaregiverSelector() {
  const { currentCaregiver, caregivers, setCurrentCaregiver, createCaregiver } = useAppStore();
  const [showModal, setShowModal] = useState(false);
  const [newCaregiverName, setNewCaregiverName] = useState('');

  const handleSelectCaregiver = (caregiver: Caregiver) => {
    setCurrentCaregiver(caregiver);
    setShowModal(false);
  };

  const handleCreateCaregiver = async () => {
    if (!newCaregiverName.trim()) {
      Alert.alert('Error', 'Please enter a caregiver name');
      return;
    }

    try {
      const newCaregiver = await createCaregiver(newCaregiverName.trim());
      setCurrentCaregiver(newCaregiver);
      setNewCaregiverName('');
      setShowModal(false);
    } catch (error) {
      Alert.alert('Error', 'Failed to create caregiver');
    }
  };

  return (
    <View>
      <TouchableOpacity
        onPress={() => setShowModal(true)}
        className="bg-gray-100 rounded-lg p-3 flex-row justify-between items-center"
      >
        <View>
          <Text className="text-sm text-gray-600">Selected Caregiver</Text>
          <Text className="text-lg font-medium text-gray-900">
            {currentCaregiver?.name || 'Select Caregiver'}
          </Text>
        </View>
        <Text className="text-gray-400">▼</Text>
      </TouchableOpacity>

      <Modal
        visible={showModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowModal(false)}
      >
        <View className="flex-1 bg-black/50 justify-end">
          <View className="bg-white rounded-t-xl p-6">
            <Text className="text-lg font-semibold text-gray-900 mb-4">
              Select Caregiver
            </Text>

            {/* Existing Caregivers */}
            {caregivers.map((caregiver) => (
              <TouchableOpacity
                key={caregiver.id}
                onPress={() => handleSelectCaregiver(caregiver)}
                className={`p-3 rounded-lg mb-2 ${
                  currentCaregiver?.id === caregiver.id
                    ? 'bg-blue-100 border border-blue-300'
                    : 'bg-gray-100'
                }`}
              >
                <Text className={`font-medium ${
                  currentCaregiver?.id === caregiver.id
                    ? 'text-blue-900'
                    : 'text-gray-900'
                }`}>
                  {caregiver.name}
                </Text>
                <Text className="text-xs text-gray-500">
                  Device: {caregiver.deviceId.slice(-8)}
                </Text>
              </TouchableOpacity>
            ))}

            {/* Add New Caregiver */}
            <View className="border-t border-gray-200 pt-4 mt-4">
              <Text className="text-sm font-medium text-gray-700 mb-2">
                Add New Caregiver
              </Text>
              <View className="flex-row gap-2">
                <View className="flex-1">
                  <TextInput
                    value={newCaregiverName}
                    onChangeText={setNewCaregiverName}
                    placeholder="Enter caregiver name..."
                    className="bg-gray-100 rounded-lg p-3 text-base text-gray-900"
                    autoCapitalize="words"
                    autoCorrect={false}
                  />
                </View>
                <TouchableOpacity
                  onPress={handleCreateCaregiver}
                  className="bg-blue-600 px-4 py-3 rounded-lg justify-center"
                >
                  <Text className="text-white font-medium">Add</Text>
                </TouchableOpacity>
              </View>
            </View>

            <TouchableOpacity
              onPress={() => setShowModal(false)}
              className="mt-4 bg-gray-200 py-3 rounded-lg"
            >
              <Text className="text-center text-gray-700 font-medium">Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}
