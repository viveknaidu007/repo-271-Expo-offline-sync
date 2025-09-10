import * as SQLite from 'expo-sqlite';
import { Caregiver, CareEvent, Operation, ConflictResolution, DatabaseSchema } from '../types';

class Database {
  private db: SQLite.SQLiteDatabase | null = null;

  async init(): Promise<void> {
    this.db = await SQLite.openDatabaseAsync('offline_sync.db');
    await this.createTables();
  }

  private async createTables(): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    // Create caregivers table
    await this.db.execAsync(`
      CREATE TABLE IF NOT EXISTS caregivers (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        deviceId TEXT NOT NULL
      );
    `);

    // Create events table
    await this.db.execAsync(`
      CREATE TABLE IF NOT EXISTS events (
        id TEXT PRIMARY KEY,
        caregiverId TEXT NOT NULL,
        type TEXT NOT NULL,
        startISO TEXT NOT NULL,
        endISO TEXT,
        notes TEXT,
        version INTEGER NOT NULL DEFAULT 1,
        updatedAtISO TEXT NOT NULL,
        lastModifiedBy TEXT NOT NULL,
        deleted INTEGER DEFAULT 0,
        FOREIGN KEY (caregiverId) REFERENCES caregivers (id)
      );
    `);

    // Create operations table
    await this.db.execAsync(`
      CREATE TABLE IF NOT EXISTS operations (
        opId TEXT PRIMARY KEY,
        tsISO TEXT NOT NULL,
        actorId TEXT NOT NULL,
        kind TEXT NOT NULL,
        entityId TEXT NOT NULL,
        patch TEXT,
        baseVersion INTEGER,
        synced INTEGER DEFAULT 0
      );
    `);

    // Create conflicts table
    await this.db.execAsync(`
      CREATE TABLE IF NOT EXISTS conflicts (
        id TEXT PRIMARY KEY,
        eventId TEXT NOT NULL,
        localEvent TEXT NOT NULL,
        remoteEvent TEXT NOT NULL,
        resolvedEvent TEXT NOT NULL,
        resolutionReason TEXT NOT NULL,
        winner TEXT NOT NULL,
        createdAtISO TEXT NOT NULL
      );
    `);

    // Create metadata table
    await this.db.execAsync(`
      CREATE TABLE IF NOT EXISTS metadata (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
      );
    `);

    // Insert default metadata
    await this.db.execAsync(`
      INSERT OR IGNORE INTO metadata (key, value) VALUES 
      ('serverStateVersion', '0'),
      ('lastSyncISO', ''),
      ('deviceId', '${this.generateDeviceId()}')
    `);
  }

  private generateDeviceId(): string {
    return `device_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  // Caregiver operations
  async createCaregiver(caregiver: Caregiver): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');
    
    await this.db.runAsync(
      'INSERT OR REPLACE INTO caregivers (id, name, deviceId) VALUES (?, ?, ?)',
      [caregiver.id, caregiver.name, caregiver.deviceId]
    );
  }

  async getCaregivers(): Promise<Caregiver[]> {
    if (!this.db) throw new Error('Database not initialized');
    
    const result = await this.db.getAllAsync('SELECT * FROM caregivers');
    return result.map((row: any) => ({
      id: row.id as string,
      name: row.name as string,
      deviceId: row.deviceId as string
    }));
  }

  // Event operations
  async createEvent(event: CareEvent): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');
    
    await this.db.runAsync(
      `INSERT OR REPLACE INTO events 
       (id, caregiverId, type, startISO, endISO, notes, version, updatedAtISO, lastModifiedBy, deleted)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        event.id, event.caregiverId, event.type, event.startISO, event.endISO,
        event.notes || null, event.version, event.updatedAtISO, event.lastModifiedBy,
        event.deleted ? 1 : 0
      ]
    );
  }

  async updateEvent(event: CareEvent): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');
    
    await this.db.runAsync(
      `UPDATE events SET 
       caregiverId = ?, type = ?, startISO = ?, endISO = ?, notes = ?, 
       version = ?, updatedAtISO = ?, lastModifiedBy = ?, deleted = ?
       WHERE id = ?`,
      [
        event.caregiverId, event.type, event.startISO, event.endISO,
        event.notes || null, event.version, event.updatedAtISO, event.lastModifiedBy,
        event.deleted ? 1 : 0, event.id
      ]
    );
  }

  async deleteEvent(eventId: string): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');
    
    await this.db.runAsync(
      'UPDATE events SET deleted = 1 WHERE id = ?',
      [eventId]
    );
  }

  async getEvents(): Promise<CareEvent[]> {
    if (!this.db) throw new Error('Database not initialized');
    
    const result = await this.db.getAllAsync('SELECT * FROM events WHERE deleted = 0 ORDER BY startISO DESC');
    return result.map((row: any) => ({
      id: row.id as string,
      caregiverId: row.caregiverId as string,
      type: row.type as 'feed' | 'diaper' | 'sleep',
      startISO: row.startISO as string,
      endISO: row.endISO as string || undefined,
      notes: row.notes as string || undefined,
      version: row.version as number,
      updatedAtISO: row.updatedAtISO as string,
      lastModifiedBy: row.lastModifiedBy as string,
      deleted: (row.deleted as number) === 1
    }));
  }

  async getEvent(eventId: string): Promise<CareEvent | null> {
    if (!this.db) throw new Error('Database not initialized');
    
    const result = await this.db.getFirstAsync('SELECT * FROM events WHERE id = ?', [eventId]);
    if (!result) return null;

    const row = result as any;
    return {
      id: row.id as string,
      caregiverId: row.caregiverId as string,
      type: row.type as 'feed' | 'diaper' | 'sleep',
      startISO: row.startISO as string,
      endISO: row.endISO as string || undefined,
      notes: row.notes as string || undefined,
      version: row.version as number,
      updatedAtISO: row.updatedAtISO as string,
      lastModifiedBy: row.lastModifiedBy as string,
      deleted: (row.deleted as number) === 1
    };
  }

  // Operation operations
  async createOperation(operation: Operation): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');
    
    await this.db.runAsync(
      `INSERT OR REPLACE INTO operations 
       (opId, tsISO, actorId, kind, entityId, patch, baseVersion, synced)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        operation.opId, operation.tsISO, operation.actorId, operation.kind,
        operation.entityId, operation.patch ? JSON.stringify(operation.patch) : null,
        operation.baseVersion || null, 0
      ]
    );
  }

  async getUnsyncedOperations(): Promise<Operation[]> {
    if (!this.db) throw new Error('Database not initialized');
    
    const result = await this.db.getAllAsync('SELECT * FROM operations WHERE synced = 0 ORDER BY tsISO ASC');
    return result.map((row: any) => ({
      opId: row.opId as string,
      tsISO: row.tsISO as string,
      actorId: row.actorId as string,
      kind: row.kind as 'create' | 'update' | 'delete',
      entityId: row.entityId as string,
      patch: row.patch ? JSON.parse(row.patch as string) : undefined,
      baseVersion: row.baseVersion as number || undefined
    }));
  }

  async markOperationSynced(opId: string): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');
    
    await this.db.runAsync('UPDATE operations SET synced = 1 WHERE opId = ?', [opId]);
  }

  async clearSyncedOperations(): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');
    
    await this.db.runAsync('DELETE FROM operations WHERE synced = 1');
  }

  // Conflict operations
  async createConflict(conflict: ConflictResolution): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');
    
    const id = `conflict_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    await this.db.runAsync(
      `INSERT INTO conflicts 
       (id, eventId, localEvent, remoteEvent, resolvedEvent, resolutionReason, winner, createdAtISO)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id, conflict.eventId, JSON.stringify(conflict.localEvent),
        JSON.stringify(conflict.remoteEvent), JSON.stringify(conflict.resolvedEvent),
        conflict.resolutionReason, conflict.winner, new Date().toISOString()
      ]
    );
  }

  async getConflicts(): Promise<ConflictResolution[]> {
    if (!this.db) throw new Error('Database not initialized');
    
    const result = await this.db.getAllAsync('SELECT * FROM conflicts ORDER BY createdAtISO DESC');
    return result.map((row: any) => ({
      eventId: row.eventId as string,
      localEvent: JSON.parse(row.localEvent as string),
      remoteEvent: JSON.parse(row.remoteEvent as string),
      resolvedEvent: JSON.parse(row.resolvedEvent as string),
      resolutionReason: row.resolutionReason as string,
      winner: row.winner as 'local' | 'remote' | 'merged'
    }));
  }

  // Metadata operations
  async getMetadata(): Promise<{ serverStateVersion: number; lastSyncISO: string; deviceId: string }> {
    if (!this.db) throw new Error('Database not initialized');
    
    const result = await this.db.getAllAsync('SELECT * FROM metadata');
    const metadata: any = {};
    
    result.forEach((row: any) => {
      metadata[row.key as string] = row.value as string;
    });

    return {
      serverStateVersion: parseInt(metadata.serverStateVersion || '0'),
      lastSyncISO: metadata.lastSyncISO || '',
      deviceId: metadata.deviceId || this.generateDeviceId()
    };
  }

  async updateMetadata(key: string, value: string): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');
    
    await this.db.runAsync(
      'INSERT OR REPLACE INTO metadata (key, value) VALUES (?, ?)',
      [key, value]
    );
  }

  // Utility methods
  async clearAllData(): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');
    
    await this.db.execAsync(`
      DELETE FROM events;
      DELETE FROM operations;
      DELETE FROM conflicts;
      DELETE FROM caregivers;
      DELETE FROM metadata;
    `);
    
    // Re-insert default metadata
    await this.db.execAsync(`
      INSERT INTO metadata (key, value) VALUES 
      ('serverStateVersion', '0'),
      ('lastSyncISO', ''),
      ('deviceId', '${this.generateDeviceId()}')
    `);
  }

  async close(): Promise<void> {
    if (this.db) {
      await this.db.closeAsync();
      this.db = null;
    }
  }
}

export const database = new Database();
