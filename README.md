# 3D Order Book Project Documentation

## Table of Contents

1. [Project Overview](#project-overview)
2. [Architecture](#architecture)
3. [Core Components](#core-components)
4. [Data Flow](#data-flow)
5. [API Reference](#api-reference)
6. [Configuration](#configuration)
7. [Deployment](#deployment)

---

## Project Overview

3D Order Book is a professional-grade, real-time 3D cryptocurrency order book visualization platform built with modern web technologies. It provides traders and analysts with an immersive way to understand market depth, pressure zones, and order flow dynamics.

### Key Features

- **Real-time 3D Visualization**: Interactive 3D representation of order book data
- **WebSocket Integration**: Live streaming from cryptocurrency exchanges
- **Advanced Analytics**: Pressure zone detection, volume profiling, and market imbalance indicators
- **Responsive Design**: Optimized for desktop, tablet, and mobile devices
- **Professional Trading Tools**: Export functionality, customizable parameters, and multi-timeframe analysis

### Technology Stack

- **Frontend Framework**: Next.js 15.4.4 with TypeScript
- **3D Graphics**: Three.js with React Three Fiber
- **UI Components**: Tailwind CSS, shadcn/ui, Radix UI
- **Real-time Data**: WebSocket connections (currently Binance)
- **State Management**: React hooks and context
- **Build Tool**: Next.js with Turbopack

---

## Architecture

### High-Level Architecture

```
┌─────────────────┐     ┌──────────────────┐     ┌─────────────────┐
│   Exchange API  │────▶│  WebSocket       │────▶│  React App      │
│   (Binance)     │     │  Service         │     │  (Next.js)      │
└─────────────────┘     └──────────────────┘     └─────────────────┘
                                │                          │
                                ▼                          ▼
                        ┌──────────────────┐     ┌─────────────────┐
                        │  Data Processing │     │  3D Rendering   │
                        │  & Filtering     │     │  (Three.js)     │
                        └──────────────────┘     └─────────────────┘
```

### Directory Structure

```
3D-orderbook/
├── src/
│   ├── components/           # React components
│   │   ├── visualization/    # 3D visualization components
│   │   │   ├── scene/       # Core 3D scene management
│   │   │   ├── charts/      # Chart visualizations
│   │   │   ├── indicators/  # Trading indicators
│   │   │   └── overlays/    # Visual overlays
│   │   ├── controls/        # UI control components
│   │   ├── layout/          # Layout components
│   │   └── ui/              # Base UI components (shadcn/ui)
│   ├── features/            # Feature-specific business logic
│   │   ├── orderbook/       # Order book data processing
│   │   ├── analytics/       # Market analysis algorithms
│   │   └── export/          # Data export functionality
│   ├── hooks/               # Custom React hooks
│   ├── services/            # External service integrations
│   ├── types/               # TypeScript type definitions
│   ├── utils/               # Utility functions
│   └── config/              # Configuration files
├── pages/                   # Next.js pages
├── public/                  # Static assets
└── docs/                    # Documentation
```

---

## Core Components

### 1. OrderbookBars Component

**Location**: `src/components/visualization/charts/OrderbookBars.tsx`

The main component for rendering 3D order book bars with interactive tooltips.

#### Props

```typescript
interface OrderbookBarsProps {
  snapshots: OrderbookSnapshot[]; // Array of order book snapshots
  maxLevels?: number; // Maximum price levels to display (default: 20)
  maxSnapshots?: number; // Maximum time snapshots to show (default: 50)
  bounds?: { x: number; y: number; z: number }; // 3D scene boundaries
}
```

#### Features

- **Individual mesh rendering** for better hover detection
- **Dynamic tooltip sizing** based on camera distance
- **Color-coded orders** (green for bids, red for asks)
- **Performance optimized** with React.useMemo

### 2. Orderbook3DScene Component

**Location**: `src/components/visualization/scene/Orderbook3DScene.tsx`

The main 3D scene container that orchestrates all visualization components.

#### Props

```typescript
interface Orderbook3DSceneProps {
  snapshots: OrderbookSnapshot[];
  pressureZones: PressureZone[];
  viewSettings: ViewSettings;
  filterSettings: FilterSettings;
  isMobile?: boolean;
}
```

#### Features

- **Auto-rotation** with smooth transitions
- **Responsive lighting** setup
- **Grid and axes** helpers
- **Component orchestration**

### 3. BinanceWebSocketService

**Location**: `src/services/binanceWebSocket.ts`

Handles WebSocket connections to Binance for real-time order book data.

#### Key Methods

```typescript
class BinanceWebSocketService {
  connect(): Promise<void>;
  disconnect(): void;
  isConnected(): boolean;
  private handleDepthUpdate(update: BinanceDepthUpdate): void;
  private scheduleReconnect(): void;
}
```

#### Features

- **Automatic reconnection** with exponential backoff
- **Initial snapshot fetching** via REST API
- **Update sequencing** to maintain data integrity
- **Error handling** and recovery

### 4. useOrderbookData Hook

**Location**: `src/hooks/useOrderbookData.ts`

Custom hook for managing order book data and WebSocket connections.

#### Usage

```typescript
const { snapshots, isConnected, activeVenues, error, reconnect, stats } =
  useOrderbookData(symbol, settings);
```

#### Features

- **Filter management** (price range, quantity threshold)
- **Performance statistics** tracking
- **Automatic cleanup** on unmount
- **Venue selection** support

---

## Data Flow

### 1. WebSocket Data Flow

```
Binance API → WebSocket → BinanceWebSocketService → handleSnapshot callback → useOrderbookData → React State → UI Components
```

### 2. Order Book Update Process

1. **Initial Snapshot**: REST API call to get current order book state
2. **WebSocket Connection**: Subscribe to real-time updates
3. **Update Buffering**: Queue updates until snapshot is received
4. **Update Processing**: Apply updates in sequence based on updateId
5. **State Management**: Maintain sorted bid/ask maps
6. **Snapshot Generation**: Create OrderbookSnapshot objects
7. **Filtering**: Apply user-defined filters (price range, quantity)
8. **Rendering**: Pass filtered data to 3D visualization

### 3. Tooltip System

1. **Hover Detection**: Three.js raycasting on individual meshes
2. **State Update**: Set hoveredBar state with bar metadata
3. **Camera Distance**: Calculate distance for dynamic sizing
4. **HTML Rendering**: Use @react-three/drei Html component
5. **Styling**: Apply responsive, themed styles

---

## API Reference

### Types

#### OrderbookSnapshot

```typescript
interface OrderbookSnapshot {
  timestamp: number;
  bids: OrderLevel[];
  asks: OrderLevel[];
  symbol?: string;
  venue?: string;
}
```

#### OrderLevel

```typescript
interface OrderLevel {
  price: number;
  quantity: number;
  total: number;
}
```

#### ViewSettings

```typescript
interface ViewSettings {
  autoRotate: boolean;
  showGrid: boolean;
  showAxes: boolean;
  cameraDistance: number;
  showOrderFlow: boolean;
  showImbalance: boolean;
  showSpread: boolean;
}
```

#### FilterSettings

```typescript
interface FilterSettings {
  timeRange: number;
  priceRange: [number, number];
  quantityThreshold: number;
  showPressureZones: boolean;
  showVolumeProfile: boolean;
  venues: VenueType[];
}
```

### Component APIs

#### OrderbookBars

```typescript
// Basic usage
<OrderbookBars
  snapshots={snapshots}
  maxLevels={15}
  maxSnapshots={25}
/>

// With bounds
<OrderbookBars
  snapshots={snapshots}
  maxLevels={20}
  maxSnapshots={50}
  bounds={{ x: 100, y: 50, z: 100 }}
/>
```

#### Orderbook3DScene

```typescript
<Orderbook3DScene
  snapshots={snapshots}
  pressureZones={pressureZones}
  viewSettings={viewSettings}
  filterSettings={filterSettings}
  isMobile={isMobile}
/>
```

---

## Configuration

### Venue Configuration

**Location**: `src/config/venueConfig.ts`

```typescript
export const VENUE_CONFIGS: Record<VenueType, VenueConfig> = {
  binance: {
    name: "Binance",
    enabled: true,
    wsUrl: "wss://stream.binance.com:9443",
    restUrl: "https://api.binance.com/api/v3",
    symbols: ["BTCUSDT", "ETHUSDT", "BNBUSDT"],
  },
  // Other venues...
};
```

### Default Settings

```typescript
const DEFAULT_FILTER_SETTINGS: FilterSettings = {
  timeRange: 60, // 60 seconds
  priceRange: [0, 1000000], // Full range
  quantityThreshold: 0, // No filtering
  showPressureZones: true,
  showVolumeProfile: true,
  venues: ["binance"],
};

const DEFAULT_VIEW_SETTINGS: ViewSettings = {
  autoRotate: false,
  showGrid: true,
  showAxes: true,
  cameraDistance: 80,
  showOrderFlow: true,
  showImbalance: true,
  showSpread: true,
};
```

---

## Deployment

### Build Process

```bash
# Install dependencies
npm install

# Run development server
npm run dev

# Build for production
npm run build

# Start production server
npm start
```

### Production Considerations

1. **Performance Optimization**

   - Enable production mode in Three.js
   - Implement level-of-detail (LOD) for large datasets
   - Use Web Workers for data processing
   - Enable GPU acceleration

2. **Security**

   - Implement rate limiting for WebSocket connections
   - Validate all incoming data
   - Use HTTPS in production
   - Implement proper CORS policies

3. **Monitoring**
   - Track WebSocket connection health
   - Monitor memory usage (3D rendering)
   - Log errors and performance metrics
   - Set up alerts for connection failures

---

## Performance Optimization

### 3D Rendering

1. **Instanced Rendering** (currently using individual meshes for tooltips)

   ```typescript
   // For large datasets without hover requirements
   <instancedMesh ref={meshRef} args={[null, null, 1000]}>
     <boxGeometry />
     <meshStandardMaterial />
   </instancedMesh>
   ```

2. **Frustum Culling**

   ```typescript
   <mesh frustumCulled={true}>{/* Geometry */}</mesh>
   ```

3. **Level of Detail (LOD)**
   ```typescript
   const lod = new THREE.LOD();
   lod.addLevel(highDetailMesh, 0);
   lod.addLevel(mediumDetailMesh, 50);
   lod.addLevel(lowDetailMesh, 100);
   ```

### Data Processing

1. **Memoization**

   ```typescript
   const processedData = useMemo(() => {
     // Expensive calculations
   }, [dependencies]);
   ```

2. **Throttling Updates**

   ```typescript
   const throttledUpdate = useThrottle(updateFunction, 100);
   ```

3. **Virtual Scrolling** (for large lists)
   ```typescript
   import { VirtualList } from "@tanstack/react-virtual";
   ```

---

## Troubleshooting

### Common Issues

1. **WebSocket Connection Failures**

   - Check network connectivity
   - Verify exchange API status
   - Check for rate limiting
   - Review CORS policies

2. **3D Rendering Issues**

   - Ensure WebGL support
   - Check GPU drivers
   - Monitor memory usage
   - Reduce quality settings

3. **Performance Problems**
   - Reduce maxLevels and maxSnapshots
   - Increase update intervals
   - Enable hardware acceleration
   - Use production build

### Debug Mode

Enable debug logging:

```typescript
// In development
if (process.env.NODE_ENV === "development") {
  window.DEBUG = true;
}

// Debug logging
if (window.DEBUG) {
  console.log("[OrderBook]", data);
}
```

---

## Future Enhancements

1. **Multi-Exchange Support**

   - Implement adapters for OKX, Bybit, Deribit
   - Unified data format
   - Exchange arbitrage visualization

2. **Advanced Analytics**

   - Machine learning for pattern detection
   - Historical data analysis
   - Predictive indicators

3. **Enhanced Interactivity**

   - Order placement simulation
   - Strategy backtesting
   - Custom indicator creation

4. **Performance Improvements**
   - WebAssembly for data processing
   - GPU compute shaders
   - Progressive loading
