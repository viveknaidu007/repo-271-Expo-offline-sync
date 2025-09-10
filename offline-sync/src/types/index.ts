export type EventType = 'feed' | 'diaper' | 'sleep';

export interface Caregiver {
  id: string;          // durable UUID
  name: string;
  deviceId: string;    // mock device identifier
}

export interface CareEvent {
  id: string;                 // durable UUID
  caregiverId: string;
  type: EventType;
  startISO: string;           // ISO timestamp
  endISO?: string;            // optional for instantaneous events
  notes?: string;

  // Sync/merge metadata
  version: number;            // increment on local edit
  updatedAtISO: string;       // wall-clock timestamp
  lastModifiedBy: string;     // caregiverId or deviceId
  deleted?: boolean;          // tombstone for deletes
}

export interface Operation {
  opId: string;               // UUID for de-duplication
  tsISO: string;              // client timestamp
  actorId: string;            // deviceId or caregiverId
  kind: 'create' | 'update' | 'delete';
  entityId: string;           // CareEvent.id
  patch?: Partial<CareEvent>; // for updates
  baseVersion?: number;       // for conflict detection
}

export interface SyncResult {
  serverStateVersion: number;
  results: OperationResult[];
}

export interface OperationResult {
  opId: string;
  success: boolean;
  conflict?: boolean;
  resolvedEvent?: CareEvent;
  error?: string;
}

export interface ConflictResolution {
  eventId: string;
  localEvent: CareEvent;
  remoteEvent: CareEvent;
  resolvedEvent: CareEvent;
  resolutionReason: string;
  winner: 'local' | 'remote' | 'merged';
}

export interface AppState {
  isOnline: boolean;
  currentCaregiver: Caregiver | null;
  caregivers: Caregiver[];
  events: CareEvent[];
  operations: Operation[];
  conflicts: ConflictResolution[];
  serverStateVersion: number;
  syncInProgress: boolean;
}

export interface DatabaseSchema {
  caregivers: Caregiver[];
  events: CareEvent[];
  operations: Operation[];
  conflicts: ConflictResolution[];
  metadata: {
    serverStateVersion: number;
    lastSyncISO: string;
    deviceId: string;
  };
}
