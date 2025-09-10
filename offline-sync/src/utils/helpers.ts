import dayjs from 'dayjs';
import { CareEvent, EventType } from '../types';

export const formatTime = (isoString: string): string => {
  return dayjs(isoString).format('h:mm A');
};

export const formatDate = (isoString: string): string => {
  return dayjs(isoString).format('MMM D, YYYY');
};

export const formatDateTime = (isoString: string): string => {
  return dayjs(isoString).format('MMM D, h:mm A');
};

export const getEventTypeIcon = (type: EventType): string => {
  switch (type) {
    case 'feed':
      return '🍼';
    case 'diaper':
      return '💧';
    case 'sleep':
      return '😴';
    default:
      return '📝';
  }
};

export const getEventTypeColor = (type: EventType): string => {
  switch (type) {
    case 'feed':
      return 'bg-blue-100 text-blue-800';
    case 'diaper':
      return 'bg-yellow-100 text-yellow-800';
    case 'sleep':
      return 'bg-purple-100 text-purple-800';
    default:
      return 'bg-gray-100 text-gray-800';
  }
};

export const getEventDuration = (event: CareEvent): string => {
  if (!event.endISO) return 'Ongoing';
  
  const start = dayjs(event.startISO);
  const end = dayjs(event.endISO);
  const duration = end.diff(start, 'minute');
  
  if (duration < 60) {
    return `${duration}m`;
  } else {
    const hours = Math.floor(duration / 60);
    const minutes = duration % 60;
    return minutes > 0 ? `${hours}h ${minutes}m` : `${hours}h`;
  }
};

export const getRelativeTime = (isoString: string): string => {
  const now = dayjs();
  const time = dayjs(isoString);
  const diff = now.diff(time, 'minute');
  
  if (diff < 1) return 'Just now';
  if (diff < 60) return `${diff}m ago`;
  if (diff < 1440) return `${Math.floor(diff / 60)}h ago`;
  if (diff < 10080) return `${Math.floor(diff / 1440)}d ago`;
  
  return formatDate(isoString);
};

export const sortEventsByTime = (events: CareEvent[]): CareEvent[] => {
  return [...events].sort((a, b) => 
    dayjs(b.startISO).valueOf() - dayjs(a.startISO).valueOf()
  );
};

export const groupEventsByDate = (events: CareEvent[]): { [key: string]: CareEvent[] } => {
  const grouped: { [key: string]: CareEvent[] } = {};
  
  events.forEach(event => {
    const date = dayjs(event.startISO).format('YYYY-MM-DD');
    if (!grouped[date]) {
      grouped[date] = [];
    }
    grouped[date].push(event);
  });
  
  // Sort events within each date group
  Object.keys(grouped).forEach(date => {
    grouped[date] = sortEventsByTime(grouped[date]);
  });
  
  return grouped;
};

export const getEventTypeLabel = (type: EventType): string => {
  switch (type) {
    case 'feed':
      return 'Feeding';
    case 'diaper':
      return 'Diaper Change';
    case 'sleep':
      return 'Sleep';
    default:
      return 'Event';
  }
};

export const validateEventData = (data: Partial<CareEvent>): string[] => {
  const errors: string[] = [];
  
  if (!data.type) {
    errors.push('Event type is required');
  }
  
  if (!data.startISO) {
    errors.push('Start time is required');
  }
  
  if (data.endISO && dayjs(data.endISO).isBefore(dayjs(data.startISO))) {
    errors.push('End time must be after start time');
  }
  
  return errors;
};
