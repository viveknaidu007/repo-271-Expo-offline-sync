import React, { useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, Modal } from 'react-native';
import { useAppStore } from '../store/appStore';
import { CareEvent, ConflictResolution } from '../types';
import { 
  getEventTypeIcon, 
  getEventTypeColor, 
  formatDateTime, 
  getRelativeTime,
  getEventDuration,
  sortEventsByTime,
  groupEventsByDate
} from '../utils/helpers';

export function ActivityFeed() {
  const { events, conflicts, caregivers } = useAppStore();
  const [selectedEvent, setSelectedEvent] = useState<CareEvent | null>(null);
  const [showEventModal, setShowEventModal] = useState(false);

  const sortedEvents = sortEventsByTime(events);
  const groupedEvents = groupEventsByDate(sortedEvents);
  const eventDates = Object.keys(groupedEvents).sort((a, b) => b.localeCompare(a));

  const getCaregiverName = (caregiverId: string): string => {
    const caregiver = caregivers.find(c => c.id === caregiverId);
    return caregiver?.name || 'Unknown';
  };

  const getEventConflicts = (eventId: string): ConflictResolution[] => {
    return conflicts.filter(c => c.eventId === eventId);
  };

  const handleEventPress = (event: CareEvent) => {
    setSelectedEvent(event);
    setShowEventModal(true);
  };

  if (sortedEvents.length === 0) {
    return (
      <View className="py-8">
        <Text className="text-center text-gray-500">
          No events yet. Create your first event above!
        </Text>
      </View>
    );
  }

  return (
    <View>
      <ScrollView className="max-h-96">
        {eventDates.map((date) => (
          <View key={date} className="mb-4">
            <Text className="text-sm font-medium text-gray-500 mb-2">
              {new Date(date).toLocaleDateString('en-US', { 
                weekday: 'long', 
                year: 'numeric', 
                month: 'long', 
                day: 'numeric' 
              })}
            </Text>
            
            {groupedEvents[date].map((event) => {
              const eventConflicts = getEventConflicts(event.id);
              
              return (
                <TouchableOpacity
                  key={event.id}
                  onPress={() => handleEventPress(event)}
                  className="bg-gray-50 rounded-lg p-3 mb-2 border border-gray-200"
                >
                  <View className="flex-row items-start justify-between">
                    <View className="flex-row items-start flex-1">
                      <Text className="text-2xl mr-3">
                        {getEventTypeIcon(event.type)}
                      </Text>
                      
                      <View className="flex-1">
                        <View className="flex-row items-center gap-2 mb-1">
                          <Text className="font-medium text-gray-900 capitalize">
                            {event.type}
                          </Text>
                          {eventConflicts.length > 0 && (
                            <View className="bg-orange-100 px-2 py-1 rounded-full">
                              <Text className="text-xs text-orange-800 font-medium">
                                Conflict Resolved
                              </Text>
                            </View>
                          )}
                        </View>
                        
                        <Text className="text-sm text-gray-600 mb-1">
                          {formatDateTime(event.startISO)}
                          {event.endISO && ` - ${formatDateTime(event.endISO)}`}
                        </Text>
                        
                        {event.endISO && (
                          <Text className="text-xs text-gray-500 mb-1">
                            Duration: {getEventDuration(event)}
                          </Text>
                        )}
                        
                        <Text className="text-xs text-gray-500">
                          by {getCaregiverName(event.caregiverId)} • {getRelativeTime(event.updatedAtISO)}
                        </Text>
                        
                        {event.notes && (
                          <Text className="text-sm text-gray-700 mt-2 italic">
                            "{event.notes}"
                          </Text>
                        )}
                      </View>
                    </View>
                    
                    <View className="ml-2">
                      <View className={`px-2 py-1 rounded-full ${getEventTypeColor(event.type)}`}>
                        <Text className="text-xs font-medium">
                          v{event.version}
                        </Text>
                      </View>
                    </View>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        ))}
      </ScrollView>

      {/* Event Detail Modal */}
      <Modal
        visible={showEventModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowEventModal(false)}
      >
        <View className="flex-1 bg-black/50 justify-end">
          <View className="bg-white rounded-t-xl p-6 max-h-[80%]">
            {selectedEvent && (
              <EventDetailModal
                event={selectedEvent}
                conflicts={getEventConflicts(selectedEvent.id)}
                onClose={() => setShowEventModal(false)}
                getCaregiverName={getCaregiverName}
              />
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

interface EventDetailModalProps {
  event: CareEvent;
  conflicts: ConflictResolution[];
  onClose: () => void;
  getCaregiverName: (id: string) => string;
}

function EventDetailModal({ event, conflicts, onClose, getCaregiverName }: EventDetailModalProps) {
  return (
    <View>
      <View className="flex-row items-center justify-between mb-4">
        <Text className="text-lg font-semibold text-gray-900">Event Details</Text>
        <TouchableOpacity onPress={onClose}>
          <Text className="text-blue-600 font-medium">Close</Text>
        </TouchableOpacity>
      </View>

      <View className="space-y-4">
        {/* Event Info */}
        <View className="bg-gray-50 rounded-lg p-4">
          <View className="flex-row items-center mb-3">
            <Text className="text-3xl mr-3">{getEventTypeIcon(event.type)}</Text>
            <View>
              <Text className="text-lg font-medium text-gray-900 capitalize">
                {event.type}
              </Text>
              <Text className="text-sm text-gray-600">
                Version {event.version}
              </Text>
            </View>
          </View>

          <View className="space-y-2">
            <View className="flex-row justify-between">
              <Text className="text-sm text-gray-600">Start Time:</Text>
              <Text className="text-sm text-gray-900">{formatDateTime(event.startISO)}</Text>
            </View>
            
            {event.endISO && (
              <View className="flex-row justify-between">
                <Text className="text-sm text-gray-600">End Time:</Text>
                <Text className="text-sm text-gray-900">{formatDateTime(event.endISO)}</Text>
              </View>
            )}
            
            <View className="flex-row justify-between">
              <Text className="text-sm text-gray-600">Created by:</Text>
              <Text className="text-sm text-gray-900">{getCaregiverName(event.caregiverId)}</Text>
            </View>
            
            <View className="flex-row justify-between">
              <Text className="text-sm text-gray-600">Last modified:</Text>
              <Text className="text-sm text-gray-900">{formatDateTime(event.updatedAtISO)}</Text>
            </View>
            
            <View className="flex-row justify-between">
              <Text className="text-sm text-gray-600">Modified by:</Text>
              <Text className="text-sm text-gray-900">{getCaregiverName(event.lastModifiedBy)}</Text>
            </View>
          </View>

          {event.notes && (
            <View className="mt-3 pt-3 border-t border-gray-200">
              <Text className="text-sm text-gray-600 mb-1">Notes:</Text>
              <Text className="text-sm text-gray-900 italic">"{event.notes}"</Text>
            </View>
          )}
        </View>

        {/* Conflict Information */}
        {conflicts.length > 0 && (
          <View className="bg-orange-50 rounded-lg p-4 border border-orange-200">
            <Text className="text-sm font-medium text-orange-800 mb-2">
              Conflict Resolution History
            </Text>
            {conflicts.map((conflict, index) => (
              <View key={index} className="mb-3 last:mb-0">
                <Text className="text-xs text-orange-700 mb-1">
                  Winner: {conflict.winner} • {formatDateTime(conflict.resolvedEvent.updatedAtISO)}
                </Text>
                <Text className="text-xs text-orange-600">
                  {conflict.resolutionReason}
                </Text>
              </View>
            ))}
          </View>
        )}
      </View>
    </View>
  );
}
