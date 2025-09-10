import { create } from 'zustand';
import uuid from 'react-native-uuid';
import dayjs from 'dayjs';
import { Caregiver, CareEvent, Operation, AppState, ConflictResolution } from '../types';
import { database } from '../storage/database';
import { syncEngine } from '../sync/syncEngine';

interface AppStore extends AppState {
  // Actions
  initialize: () => Promise<void>;
  setOnline: (isOnline: boolean) => void;
  setCurrentCaregiver: (caregiver: Caregiver | null) => void;
  createCaregiver: (name: string) => Promise<Caregiver>;
  createEvent: (eventData: Omit<CareEvent, 'id' | 'version' | 'updatedAtISO' | 'lastModifiedBy'>) => Promise<void>;
  updateEvent: (eventId: string, updates: Partial<CareEvent>) => Promise<void>;
  deleteEvent: (eventId: string) => Promise<void>;
  sync: () => Promise<void>;
  loadData: () => Promise<void>;
  clearAllData: () => Promise<void>;
  getConflicts: () => Promise<ConflictResolution[]>;
}

export const useAppStore = create<AppStore>((set, get) => ({
  // Initial state
  isOnline: true,
  currentCaregiver: null,
  caregivers: [],
  events: [],
  operations: [],
  conflicts: [],
  serverStateVersion: 0,
  syncInProgress: false,

  // Actions
  initialize: async () => {
    try {
      await database.init();
      await get().loadData();
      
      // Create default caregivers if none exist
      const { caregivers } = get();
      if (caregivers.length === 0) {
        await get().createCaregiver('Parent');
        await get().createCaregiver('Partner');
        await get().createCaregiver('Nanny');
      }
      
      // Set first caregiver as current if none selected
      if (!get().currentCaregiver && caregivers.length > 0) {
        set({ currentCaregiver: caregivers[0] });
      }
    } catch (error) {
      console.error('Failed to initialize app:', error);
    }
  },

  setOnline: (isOnline: boolean) => {
    set({ isOnline });
    
    // Auto-sync when coming back online
    if (isOnline) {
      get().sync();
    }
  },

  setCurrentCaregiver: (caregiver: Caregiver | null) => {
    set({ currentCaregiver: caregiver });
  },

  createCaregiver: async (name: string) => {
    const metadata = await database.getMetadata();
    const caregiver: Caregiver = {
      id: uuid.v4(),
      name,
      deviceId: metadata.deviceId
    };

    await database.createCaregiver(caregiver);
    await get().loadData();
    
    return caregiver;
  },

  createEvent: async (eventData) => {
    const { currentCaregiver, isOnline } = get();
    if (!currentCaregiver) throw new Error('No caregiver selected');

    const event: CareEvent = {
      ...eventData,
      id: uuid.v4(),
      version: 1,
      updatedAtISO: dayjs().toISOString(),
      lastModifiedBy: currentCaregiver.id
    };

    // Save to local database
    await database.createEvent(event);
    
    // Create operation
    const operation: Operation = {
      opId: uuid.v4(),
      tsISO: dayjs().toISOString(),
      actorId: currentCaregiver.id,
      kind: 'create',
      entityId: event.id,
      patch: event
    };

    await database.createOperation(operation);

    // Update local state
    await get().loadData();

    // Sync if online
    if (isOnline) {
      get().sync();
    }
  },

  updateEvent: async (eventId: string, updates: Partial<CareEvent>) => {
    const { currentCaregiver, isOnline } = get();
    if (!currentCaregiver) throw new Error('No caregiver selected');

    const existingEvent = await database.getEvent(eventId);
    if (!existingEvent) throw new Error('Event not found');

    const updatedEvent: CareEvent = {
      ...existingEvent,
      ...updates,
      version: existingEvent.version + 1,
      updatedAtISO: dayjs().toISOString(),
      lastModifiedBy: currentCaregiver.id
    };

    // Save to local database
    await database.updateEvent(updatedEvent);
    
    // Create operation
    const operation: Operation = {
      opId: uuid.v4(),
      tsISO: dayjs().toISOString(),
      actorId: currentCaregiver.id,
      kind: 'update',
      entityId: eventId,
      patch: updates,
      baseVersion: existingEvent.version
    };

    await database.createOperation(operation);

    // Update local state
    await get().loadData();

    // Sync if online
    if (isOnline) {
      get().sync();
    }
  },

  deleteEvent: async (eventId: string) => {
    const { currentCaregiver, isOnline } = get();
    if (!currentCaregiver) throw new Error('No caregiver selected');

    const existingEvent = await database.getEvent(eventId);
    if (!existingEvent) throw new Error('Event not found');

    // Soft delete in local database
    await database.deleteEvent(eventId);
    
    // Create operation
    const operation: Operation = {
      opId: uuid.v4(),
      tsISO: dayjs().toISOString(),
      actorId: currentCaregiver.id,
      kind: 'delete',
      entityId: eventId,
      baseVersion: existingEvent.version
    };

    await database.createOperation(operation);

    // Update local state
    await get().loadData();

    // Sync if online
    if (isOnline) {
      get().sync();
    }
  },

  sync: async () => {
    const { isOnline } = get();
    if (!isOnline) return;

    set({ syncInProgress: true });

    try {
      const operations = await database.getUnsyncedOperations();
      if (operations.length === 0) {
        set({ syncInProgress: false });
        return;
      }

      const syncResult = await syncEngine.sync(operations);
      
      // Mark operations as synced
      for (const result of syncResult.results) {
        if (result.success) {
          await database.markOperationSynced(result.opId);
          
          // Update local event if there was a conflict resolution
          if (result.conflict && result.resolvedEvent) {
            await database.createEvent(result.resolvedEvent);
          }
        }
      }

      // Update server state version
      await database.updateMetadata('serverStateVersion', syncResult.serverStateVersion.toString());
      await database.updateMetadata('lastSyncISO', dayjs().toISOString());

      // Reload data to reflect any changes
      await get().loadData();
      
    } catch (error) {
      console.error('Sync failed:', error);
    } finally {
      set({ syncInProgress: false });
    }
  },

  loadData: async () => {
    try {
      const [caregivers, events, operations, conflicts, metadata] = await Promise.all([
        database.getCaregivers(),
        database.getEvents(),
        database.getUnsyncedOperations(),
        database.getConflicts(),
        database.getMetadata()
      ]);

      set({
        caregivers,
        events,
        operations,
        conflicts,
        serverStateVersion: metadata.serverStateVersion
      });
    } catch (error) {
      console.error('Failed to load data:', error);
    }
  },

  clearAllData: async () => {
    await database.clearAllData();
    await syncEngine.resetServerState();
    await get().loadData();
  },

  getConflicts: async () => {
    return await database.getConflicts();
  }
}));
