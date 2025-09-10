import uuid from 'react-native-uuid';
import dayjs from 'dayjs';
import { CareEvent, Operation, SyncResult, OperationResult, ConflictResolution } from '../types';
import { database } from '../storage/database';

export class SyncEngine {
  private mockServerState: Map<string, CareEvent> = new Map();
  private mockServerVersion: number = 0;

  constructor() {
    this.initializeMockServer();
  }

  private initializeMockServer(): void {
    // Initialize with some mock data for testing
    const mockEvents: CareEvent[] = [
      {
        id: 'mock-event-1',
        caregiverId: 'caregiver-1',
        type: 'feed',
        startISO: dayjs().subtract(2, 'hours').toISOString(),
        endISO: dayjs().subtract(1, 'hour').toISOString(),
        notes: 'Initial server event',
        version: 1,
        updatedAtISO: dayjs().subtract(2, 'hours').toISOString(),
        lastModifiedBy: 'caregiver-1',
        deleted: false
      }
    ];

    mockEvents.forEach(event => {
      this.mockServerState.set(event.id, event);
    });
    this.mockServerVersion = 1;
  }

  async sync(operations: Operation[]): Promise<SyncResult> {
    const results: OperationResult[] = [];
    let newServerVersion = this.mockServerVersion;

    for (const operation of operations) {
      try {
        const result = await this.processOperation(operation);
        results.push(result);
        
        if (result.success) {
          newServerVersion++;
        }
      } catch (error) {
        results.push({
          opId: operation.opId,
          success: false,
          error: error instanceof Error ? error.message : 'Unknown error'
        });
      }
    }

    this.mockServerVersion = newServerVersion;
    
    return {
      serverStateVersion: this.mockServerVersion,
      results
    };
  }

  private async processOperation(operation: Operation): Promise<OperationResult> {
    const existingEvent = this.mockServerState.get(operation.entityId);
    
    switch (operation.kind) {
      case 'create':
        return this.handleCreate(operation);
      
      case 'update':
        return this.handleUpdate(operation, existingEvent);
      
      case 'delete':
        return this.handleDelete(operation, existingEvent);
      
      default:
        throw new Error(`Unknown operation kind: ${operation.kind}`);
    }
  }

  private async handleCreate(operation: Operation): Promise<OperationResult> {
    if (!operation.patch) {
      throw new Error('Create operation requires patch data');
    }

    const newEvent: CareEvent = {
      id: operation.entityId,
      caregiverId: operation.patch.caregiverId!,
      type: operation.patch.type!,
      startISO: operation.patch.startISO!,
      endISO: operation.patch.endISO,
      notes: operation.patch.notes,
      version: 1,
      updatedAtISO: operation.tsISO,
      lastModifiedBy: operation.actorId,
      deleted: false
    };

    this.mockServerState.set(operation.entityId, newEvent);
    
    return {
      opId: operation.opId,
      success: true,
      resolvedEvent: newEvent
    };
  }

  private async handleUpdate(operation: Operation, existingEvent?: CareEvent): Promise<OperationResult> {
    if (!existingEvent) {
      return {
        opId: operation.opId,
        success: false,
        error: 'Event not found for update'
      };
    }

    if (!operation.patch) {
      throw new Error('Update operation requires patch data');
    }

    // Check for conflicts using Last-Write-Wins with tie-breaking
    const hasConflict = this.detectConflict(existingEvent, operation);
    
    if (hasConflict) {
      const resolution = await this.resolveConflict(existingEvent, operation);
      this.mockServerState.set(operation.entityId, resolution.resolvedEvent);
      
      return {
        opId: operation.opId,
        success: true,
        conflict: true,
        resolvedEvent: resolution.resolvedEvent
      };
    }

    // No conflict, apply update
    const updatedEvent: CareEvent = {
      ...existingEvent,
      ...operation.patch,
      version: existingEvent.version + 1,
      updatedAtISO: operation.tsISO,
      lastModifiedBy: operation.actorId
    };

    this.mockServerState.set(operation.entityId, updatedEvent);
    
    return {
      opId: operation.opId,
      success: true,
      resolvedEvent: updatedEvent
    };
  }

  private async handleDelete(operation: Operation, existingEvent?: CareEvent): Promise<OperationResult> {
    if (!existingEvent) {
      return {
        opId: operation.opId,
        success: false,
        error: 'Event not found for delete'
      };
    }

    const deletedEvent: CareEvent = {
      ...existingEvent,
      deleted: true,
      version: existingEvent.version + 1,
      updatedAtISO: operation.tsISO,
      lastModifiedBy: operation.actorId
    };

    this.mockServerState.set(operation.entityId, deletedEvent);
    
    return {
      opId: operation.opId,
      success: true,
      resolvedEvent: deletedEvent
    };
  }

  private detectConflict(existingEvent: CareEvent, operation: Operation): boolean {
    // Conflict if the operation's baseVersion doesn't match the current server version
    if (operation.baseVersion && operation.baseVersion !== existingEvent.version) {
      return true;
    }

    // Conflict if the operation timestamp is older than the last update
    const operationTime = dayjs(operation.tsISO);
    const lastUpdateTime = dayjs(existingEvent.updatedAtISO);
    
    if (operationTime.isBefore(lastUpdateTime)) {
      return true;
    }

    return false;
  }

  private async resolveConflict(existingEvent: CareEvent, operation: Operation): Promise<ConflictResolution> {
    if (!operation.patch) {
      throw new Error('Conflict resolution requires patch data');
    }

    // Last-Write-Wins with tie-breaking: (version, updatedAt, actorId)
    const operationTime = dayjs(operation.tsISO);
    const existingTime = dayjs(existingEvent.updatedAtISO);
    
    let winner: 'local' | 'remote' | 'merged';
    let resolvedEvent: CareEvent;
    let resolutionReason: string;

    if (operationTime.isAfter(existingTime)) {
      // Operation is newer, it wins
      winner = 'local';
      resolvedEvent = {
        ...existingEvent,
        ...operation.patch,
        version: Math.max(existingEvent.version, operation.baseVersion || 0) + 1,
        updatedAtISO: operation.tsISO,
        lastModifiedBy: operation.actorId
      };
      resolutionReason = `Operation timestamp (${operation.tsISO}) is newer than server timestamp (${existingEvent.updatedAtISO})`;
    } else if (operationTime.isBefore(existingTime)) {
      // Server version is newer, it wins
      winner = 'remote';
      resolvedEvent = existingEvent;
      resolutionReason = `Server timestamp (${existingEvent.updatedAtISO}) is newer than operation timestamp (${operation.tsISO})`;
    } else {
      // Same timestamp, use actorId as tie-breaker
      if (operation.actorId > existingEvent.lastModifiedBy) {
        winner = 'local';
        resolvedEvent = {
          ...existingEvent,
          ...operation.patch,
          version: Math.max(existingEvent.version, operation.baseVersion || 0) + 1,
          updatedAtISO: operation.tsISO,
          lastModifiedBy: operation.actorId
        };
        resolutionReason = `Same timestamp, operation actorId (${operation.actorId}) wins over server actorId (${existingEvent.lastModifiedBy})`;
      } else {
        winner = 'remote';
        resolvedEvent = existingEvent;
        resolutionReason = `Same timestamp, server actorId (${existingEvent.lastModifiedBy}) wins over operation actorId (${operation.actorId})`;
      }
    }

    const resolution: ConflictResolution = {
      eventId: operation.entityId,
      localEvent: {
        ...existingEvent,
        ...operation.patch,
        version: operation.baseVersion || existingEvent.version,
        updatedAtISO: operation.tsISO,
        lastModifiedBy: operation.actorId
      },
      remoteEvent: existingEvent,
      resolvedEvent,
      resolutionReason,
      winner
    };

    // Store conflict resolution in database
    await database.createConflict(resolution);

    return resolution;
  }

  async getServerState(): Promise<{ events: CareEvent[]; version: number }> {
    return {
      events: Array.from(this.mockServerState.values()).filter(event => !event.deleted),
      version: this.mockServerVersion
    };
  }

  async resetServerState(): Promise<void> {
    this.mockServerState.clear();
    this.mockServerVersion = 0;
    this.initializeMockServer();
  }
}

export const syncEngine = new SyncEngine();
