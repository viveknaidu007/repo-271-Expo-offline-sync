import React, { useState } from 'react';
import { View, Text, TouchableOpacity, Modal, Alert, TextInput } from 'react-native';
import { useAppStore } from '../store/appStore';
import { EventType, CareEvent } from '../types';
import { getEventTypeIcon, getEventTypeColor, validateEventData } from '../utils/helpers';
import dayjs from 'dayjs';

export function EventForm() {
  const { currentCaregiver, createEvent } = useAppStore();
  const [showModal, setShowModal] = useState(false);
  const [selectedType, setSelectedType] = useState<EventType>('feed');
  const [startTime, setStartTime] = useState(dayjs().format('YYYY-MM-DDTHH:mm'));
  const [endTime, setEndTime] = useState('');
  const [notes, setNotes] = useState('');
  const [isOngoing, setIsOngoing] = useState(false);

  const eventTypes: EventType[] = ['feed', 'diaper', 'sleep'];

  const handleSubmit = async () => {
    if (!currentCaregiver) {
      Alert.alert('Error', 'Please select a caregiver first');
      return;
    }

    const eventData: Partial<CareEvent> = {
      caregiverId: currentCaregiver.id,
      type: selectedType,
      startISO: dayjs(startTime).toISOString(),
      endISO: isOngoing ? undefined : (endTime ? dayjs(endTime).toISOString() : undefined),
      notes: notes.trim() || undefined
    };

    const errors = validateEventData(eventData);
    if (errors.length > 0) {
      Alert.alert('Validation Error', errors.join('\n'));
      return;
    }

    try {
      await createEvent(eventData as any);
      setShowModal(false);
      resetForm();
      Alert.alert('Success', 'Event created successfully');
    } catch (error) {
      Alert.alert('Error', 'Failed to create event');
    }
  };

  const resetForm = () => {
    setSelectedType('feed');
    setStartTime(dayjs().format('YYYY-MM-DDTHH:mm'));
    setEndTime('');
    setNotes('');
    setIsOngoing(false);
  };

  return (
    <View>
      <TouchableOpacity
        onPress={() => setShowModal(true)}
        className="bg-blue-600 py-3 px-4 rounded-lg"
      >
        <Text className="text-white text-center font-medium">
          + Add New Event
        </Text>
      </TouchableOpacity>

      <Modal
        visible={showModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowModal(false)}
      >
        <View className="flex-1 bg-black/50 justify-end">
          <View className="bg-white rounded-t-xl p-6 max-h-[80%]">
            <Text className="text-lg font-semibold text-gray-900 mb-4">
              Add New Event
            </Text>

            <View className="space-y-4">
              {/* Event Type Selection */}
              <View>
                <Text className="text-sm font-medium text-gray-700 mb-2">
                  Event Type
                </Text>
                <View className="flex-row gap-2">
                  {eventTypes.map((type) => (
                    <TouchableOpacity
                      key={type}
                      onPress={() => setSelectedType(type)}
                      className={`flex-1 p-3 rounded-lg border ${
                        selectedType === type
                          ? 'border-blue-300 bg-blue-50'
                          : 'border-gray-200 bg-gray-50'
                      }`}
                    >
                      <Text className="text-center text-2xl mb-1">
                        {getEventTypeIcon(type)}
                      </Text>
                      <Text className={`text-center text-sm font-medium ${
                        selectedType === type ? 'text-blue-900' : 'text-gray-700'
                      }`}>
                        {type.charAt(0).toUpperCase() + type.slice(1)}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* Start Time */}
              <View>
                <Text className="text-sm font-medium text-gray-700 mb-2">
                  Start Time
                </Text>
                <View className="bg-gray-100 rounded-lg p-3">
                  <Text className="text-base text-gray-900">
                    {dayjs(startTime).format('MMM D, YYYY h:mm A')}
                  </Text>
                </View>
              </View>

              {/* End Time */}
              <View>
                <Text className="text-sm font-medium text-gray-700 mb-2">
                  End Time
                </Text>
                <View className="flex-row items-center gap-2">
                  <TouchableOpacity
                    onPress={() => setIsOngoing(!isOngoing)}
                    className={`w-5 h-5 rounded border-2 ${
                      isOngoing ? 'bg-blue-600 border-blue-600' : 'border-gray-300'
                    }`}
                  >
                    {isOngoing && <Text className="text-white text-xs text-center">✓</Text>}
                  </TouchableOpacity>
                  <Text className="text-sm text-gray-600">Ongoing event</Text>
                </View>
                
                {!isOngoing && (
                  <View className="bg-gray-100 rounded-lg p-3 mt-2">
                    <Text className="text-base text-gray-900">
                      {endTime ? dayjs(endTime).format('MMM D, YYYY h:mm A') : 'Select end time...'}
                    </Text>
                  </View>
                )}
              </View>

              {/* Notes */}
              <View>
                <Text className="text-sm font-medium text-gray-700 mb-2">
                  Notes (Optional)
                </Text>
                <TextInput
                  value={notes}
                  onChangeText={setNotes}
                  placeholder="Add notes..."
                  className="bg-gray-100 rounded-lg p-3 text-base text-gray-900"
                  multiline
                  numberOfLines={3}
                  textAlignVertical="top"
                />
              </View>
            </View>

            {/* Action Buttons */}
            <View className="flex-row gap-3 mt-6">
              <TouchableOpacity
                onPress={() => setShowModal(false)}
                className="flex-1 bg-gray-200 py-3 rounded-lg"
              >
                <Text className="text-center text-gray-700 font-medium">Cancel</Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                onPress={handleSubmit}
                className="flex-1 bg-blue-600 py-3 rounded-lg"
              >
                <Text className="text-center text-white font-medium">Create Event</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}
