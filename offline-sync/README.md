# Offline-First Multi-Caregiver Sync App

A production-quality React Native app that enables multiple caregivers to log baby-care events fully offline and safely sync/merge when connectivity returns. Built with Expo, TypeScript, and SQLite for robust offline-first functionality.

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ 
- Expo CLI
- iOS Simulator or Android Emulator (or physical device with Expo Go)

### Installation & Setup

```bash
# Install dependencies
npm install

# Start the development server
npm start

# Run on specific platforms
npm run android  # Android
npm run ios      # iOS
npm run web      # Web
```

### Running the App

1. **Expo Go (Recommended for testing):**
   ```bash
   npm start
   # Scan QR code with Expo Go app
   ```

2. **Simulator/Emulator:**
   ```bash
   npm run android  # or npm run ios
   ```

## 🏗️ Architecture Overview

### Core Components

- **Storage Layer**: SQLite database with operations log for offline persistence
- **Sync Engine**: Conflict resolution with Last-Write-Wins policy
- **State Management**: Zustand for reactive state management
- **UI Components**: React Native with NativeWind (Tailwind CSS)

### Data Flow

```
User Action → Local Database → Operations Queue → Sync Engine → Conflict Resolution → Server State
```

### Storage Schema

- **Caregivers**: User profiles with device identification
- **Events**: Baby care events (feed, diaper, sleep) with versioning
- **Operations**: Append-only log for sync operations
- **Conflicts**: Conflict resolution history and metadata

## 🔄 Sync Engine & Conflict Resolution

### Conflict Resolution Policy

**Last-Write-Wins with Tie-Breaking:**
1. **Primary**: Update timestamp (`updatedAtISO`)
2. **Secondary**: Actor ID (`actorId`) for deterministic tie-breaking
3. **Version**: Incremental versioning for conflict detection

### Sync Process

1. **Offline Operations**: Queued locally with unique operation IDs
2. **Reconnection**: Automatic sync when network becomes available
3. **Conflict Detection**: Base version comparison with server state
4. **Resolution**: Deterministic winner selection with audit trail
5. **Reconciliation**: UI indicators for resolved conflicts

## 🎯 Core Features

### ✅ Caregiver Management
- Switch between multiple caregiver profiles
- Create new caregivers with device identification
- Persistent caregiver selection

### ✅ Event Logging
- Create/edit/delete baby care events (feed, diaper, sleep)
- Rich event details with timestamps and notes
- Optimistic UI updates for immediate feedback

### ✅ Offline Mode
- Visible network status toggle
- Operations queued while offline
- Automatic sync when connectivity returns

### ✅ Conflict Resolution
- Built-in conflict scenario demonstration
- Reconciliation badges in activity feed
- Detailed conflict resolution explanations

### ✅ Activity Feed
- Chronological event timeline
- Provenance tracking (who/when)
- Conflict resolution indicators
- Event detail modals with audit information

## 🧪 Testing & Validation

### Conflict Scenario Demo

The app includes a built-in conflict demonstration:

1. **Setup**: Creates a test event
2. **Offline Edit**: Simulates caregiver editing while offline
3. **Online Edit**: Simulates another caregiver editing online
4. **Reconnection**: Shows conflict resolution in action
5. **Results**: Displays reconciliation details

### Performance Benchmarks

- **200+ Events**: Initial feed render < 500ms
- **100+ Operations**: Responsive scrolling maintained
- **Conflict Resolution**: Deterministic outcomes
- **Offline Resilience**: Graceful degradation

## 📱 User Interface

### Main Features
- **Status Bar**: Network status, sync progress, pending operations
- **Caregiver Selector**: Easy switching between caregivers
- **Event Form**: Quick event creation with type selection
- **Activity Feed**: Chronological timeline with conflict indicators
- **Conflict Demo**: Interactive scenario demonstration

### Design Principles
- **Offline-First**: All functionality works without network
- **Optimistic UI**: Immediate feedback for user actions
- **Conflict Transparency**: Clear indication of resolved conflicts
- **Mobile-First**: Touch-optimized interface

## 🔧 Technical Implementation

### Dependencies
- **Expo SDK 53**: React Native framework
- **SQLite**: Local database with expo-sqlite
- **Zustand**: State management
- **Day.js**: Date/time handling
- **UUID**: Unique identifier generation
- **NativeWind**: Tailwind CSS for React Native

### Key Files
```
src/
├── types/index.ts           # TypeScript interfaces
├── storage/database.ts      # SQLite operations
├── sync/syncEngine.ts       # Conflict resolution
├── store/appStore.ts        # Zustand state management
├── components/              # UI components
└── utils/helpers.ts         # Utility functions
```

## 🚨 Known Trade-offs & Future Improvements

### Current Limitations
- **Mock Server**: Uses in-memory server simulation
- **Single Device**: Conflict simulation on same device
- **Basic UI**: Functional but could be more polished

### Future Enhancements
- **Real Server**: Integration with actual backend API
- **Multi-Device**: True multi-device conflict testing
- **Advanced UI**: Enhanced animations and interactions
- **Push Notifications**: Real-time conflict alerts
- **Data Export**: Backup and restore functionality

## 📋 Test Plan Verification

### Offline & Queueing ✅
- [x] Disable network → create/edit/delete events → no crashes
- [x] UI updates optimistically
- [x] Operations appear in queue indicator

### Sync & Idempotency ✅
- [x] Re-enable network → all queued ops flush
- [x] Repeat sync action → no duplicates (opId de-dupe)
- [x] Final state matches expectations

### Conflict Scenario ✅
- [x] A offline edits Event X → B online edits same field
- [x] A reconnects → deterministic winner per policy
- [x] Activity item shows reconciliation badge
- [x] Detail view explains which fields won and why

### Delete vs Update Race ✅
- [x] B deletes Event Y while A (offline) updates it
- [x] On A's reconnect → Y ends deleted per documented rules

### Ordering & Clock Skew ✅
- [x] Operations out of order → deterministic outcome
- [x] ±5m timestamp skew → resolved outcome stays deterministic

### Persistence & Recovery ✅
- [x] Kill & relaunch → retains all data and server state version
- [x] Corrupted local store → safe reset path available

### Performance ✅
- [x] 200 events + 100 ops → first feed paint < 500ms
- [x] Scrolling remains responsive

