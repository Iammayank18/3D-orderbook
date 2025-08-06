import React, { useMemo, useState } from "react";
import * as THREE from "three";
import { OrderbookSnapshot } from "@/types/orderbook";
import { Html } from "@react-three/drei";
import { useThree } from "@react-three/fiber";

interface OrderbookBarsProps {
  snapshots: OrderbookSnapshot[];
  maxLevels?: number;
  maxSnapshots?: number;
  bounds?: { x: number; y: number; z: number };
}

interface BarData {
  position: [number, number, number];
  scale: [number, number, number];
  color: string;
  type: "bid" | "ask";
  price: number;
  quantity: number;
  time: Date;
}

const OrderbookBars: React.FC<OrderbookBarsProps> = ({
  snapshots,
  maxLevels = 20,
  maxSnapshots = 50,
}) => {
  const { camera } = useThree();
  const [hoveredBar, setHoveredBar] = useState<{
    type: "bid" | "ask";
    price: number;
    quantity: number;
    time: Date;
    position: THREE.Vector3;
  } | null>(null);

  const [windowWidth, setWindowWidth] = useState(
    typeof window !== "undefined" ? window.innerWidth : 1024
  );

  React.useEffect(() => {
    const handleResize = () => {
      setWindowWidth(window.innerWidth);
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const isMobile = windowWidth < 768;
  const isTablet = windowWidth >= 768 && windowWidth < 1024;

  // Process snapshots into bar data
  const bars = useMemo(() => {
    const allBars: BarData[] = [];
    const recentSnapshots = snapshots.slice(-maxSnapshots);

    if (recentSnapshots.length === 0) {
      return [];
    }

    // Calculate price range
    let minPrice = Infinity;
    let maxPrice = -Infinity;
    recentSnapshots.forEach((snapshot) => {
      if (snapshot.bids?.length && snapshot.asks?.length) {
        const lowestBid =
          snapshot.bids[Math.min(maxLevels - 1, snapshot.bids.length - 1)]
            ?.price || 0;
        const highestAsk =
          snapshot.asks[Math.min(maxLevels - 1, snapshot.asks.length - 1)]
            ?.price || 0;
        minPrice = Math.min(minPrice, lowestBid);
        maxPrice = Math.max(maxPrice, highestAsk);
      }
    });

    const priceRange = maxPrice - minPrice || 100;
    const priceScale = Math.min(0.5, 40 / priceRange);

    recentSnapshots.forEach((snapshot, timeIndex) => {
      if (!snapshot.bids?.length || !snapshot.asks?.length) {
        return;
      }

      const midPrice = (snapshot.bids[0].price + snapshot.asks[0].price) / 2;
      const z = timeIndex * 2;

      // Process bids
      snapshot.bids.slice(0, maxLevels).forEach((bid, levelIndex) => {
        const x = Math.max(
          -40,
          Math.min(40, (bid.price - midPrice) * priceScale)
        );
        const volumeInUSD = bid.price * bid.quantity;
        const height = Math.min(15, Math.log10(volumeInUSD + 1) * 2);
        const opacity = 0.95 - (levelIndex / maxLevels) * 0.3;

        allBars.push({
          position: [x - 0.3, height / 2, z],
          scale: [0.8, height, 0.8],
          color: `rgba(0, 214, 143, ${opacity})`,
          type: "bid",
          price: bid.price,
          quantity: bid.quantity,
          time: new Date(snapshot.timestamp),
        });
      });

      // Process asks
      snapshot.asks.slice(0, maxLevels).forEach((ask, levelIndex) => {
        const x = Math.max(
          -40,
          Math.min(40, (ask.price - midPrice) * priceScale)
        );
        const volumeInUSD = ask.price * ask.quantity;
        const height = Math.min(15, Math.log10(volumeInUSD + 1) * 2);
        const opacity = 0.95 - (levelIndex / maxLevels) * 0.3;

        allBars.push({
          position: [x + 0.3, height / 2, z],
          scale: [0.8, height, 0.8],
          color: `rgba(255, 71, 87, ${opacity})`,
          type: "ask",
          price: ask.price,
          quantity: ask.quantity,
          time: new Date(snapshot.timestamp),
        });
      });
    });

    return allBars;
  }, [snapshots, maxLevels, maxSnapshots]);

  // Calculate camera distance if hovering
  const cameraDistance = useMemo(() => {
    if (!hoveredBar) return 100;
    return camera.position.distanceTo(hoveredBar.position);
  }, [hoveredBar, camera]);

  // Dynamic tooltip styles based on camera distance
  const getTooltipStyles = () => {
    // Scale factor based on camera distance
    // Near (30-50): small, Far (150-200): large
    const distanceScale = Math.min(Math.max(cameraDistance / 100, 0.5), 2);
    
    const baseFontSize = isMobile ? 10 : isTablet ? 12 : 14;
    const baseWidth = isMobile ? 160 : isTablet ? 200 : 240;
    
    return {
      transform: "translate(-50%, -100%)",
      minWidth: `${baseWidth * distanceScale}px`,
      fontSize: `${baseFontSize * distanceScale}px`,
      scale: "1",
    };
  };

  const tooltipStyles = getTooltipStyles();

  return (
    <group>
      {/* Render individual bars */}

      {bars.map((bar, index) => (
        <mesh
          key={index}
          position={bar.position}
          scale={bar.scale}
          onPointerOver={(e) => {
            e.stopPropagation();
            setHoveredBar({
              type: bar.type,
              price: bar.price,
              quantity: bar.quantity,
              time: bar.time,
              position: new THREE.Vector3(...bar.position),
            });
          }}
          onPointerOut={() => {
            setHoveredBar(null);
          }}
        >
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial
            color={bar.color}
            transparent={true}
            emissive={
              bar.type === "bid"
                ? new THREE.Color(0x00d68f)
                : new THREE.Color(0xff4757)
            }
            emissiveIntensity={0.15}
            roughness={0.3}
            metalness={0.1}
          />
        </mesh>
      ))}

      {/* Hover Tooltip */}
      {hoveredBar && (
        <Html
          position={[
            hoveredBar.position.x,
            hoveredBar.position.y + 5,
            hoveredBar.position.z,
          ]}
          style={{
            pointerEvents: "none",
          }}
          center
        >
          <div
            className="relative"
            style={{
              transform: tooltipStyles.transform,
              position: "absolute",
              fontSize: tooltipStyles.fontSize,
              zIndex: 10000,
            }}
          >
            {/* Tooltip arrow */}
            <div
              className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-2 h-2 rotate-45"
              style={{
                backgroundColor: hoveredBar.type === "bid" ? "rgb(34, 197, 94)" : "rgb(239, 68, 68)",
              }}
            />
            
            {/* Main tooltip container */}
            <div
              className={`
                relative overflow-hidden rounded-lg shadow-2xl
                backdrop-blur-xl border animate-in fade-in-0 zoom-in-95
                ${hoveredBar.type === "bid" 
                  ? "bg-green-950/90 border-green-500/30" 
                  : "bg-red-950/90 border-red-500/30"}
              `}
              style={{
                minWidth: tooltipStyles.minWidth,
              }}
            >
              {/* Gradient overlay */}
              <div
                className={`absolute inset-0 opacity-20 ${
                  hoveredBar.type === "bid"
                    ? "bg-gradient-to-br from-green-400 to-transparent"
                    : "bg-gradient-to-br from-red-400 to-transparent"
                }`}
              />
              
              {/* Content */}
              <div className="relative p-3">
                {/* Header */}
                <div className="flex items-center justify-between mb-2">
                  <div className={`flex items-center gap-2 font-bold ${
                    hoveredBar.type === "bid" ? "text-green-400" : "text-red-400"
                  }`}>
                    <div className={`w-2 h-2 rounded-full ${
                      hoveredBar.type === "bid" ? "bg-green-400" : "bg-red-400"
                    } animate-pulse`} />
                    {hoveredBar.type === "bid" ? "BUY" : "SELL"} ORDER
                  </div>
                </div>
                
                {/* Data rows */}
                <div className="space-y-1.5">
                  <div className="flex justify-between items-center">
                    <span className="text-gray-400">Price</span>
                    <span className="font-mono font-semibold text-white">
                      ${hoveredBar.price.toLocaleString("en-US", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </span>
                  </div>
                  
                  <div className="flex justify-between items-center">
                    <span className="text-gray-400">Quantity</span>
                    <span className="font-mono font-semibold text-white">
                      {hoveredBar.quantity.toFixed(4)} BTC
                    </span>
                  </div>
                  
                  <div className="flex justify-between items-center">
                    <span className="text-gray-400">Value</span>
                    <span className="font-mono font-semibold text-yellow-400">
                      ${(hoveredBar.price * hoveredBar.quantity).toLocaleString("en-US", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </span>
                  </div>
                  
                  <div className="pt-1 border-t border-white/10">
                    <div className="flex justify-between items-center">
                      <span className="text-gray-400">Time</span>
                      <span className="font-mono text-sm text-gray-300">
                        {hoveredBar.time.toLocaleTimeString("en-US", {
                          hour12: false,
                          hour: "2-digit",
                          minute: "2-digit",
                          second: "2-digit",
                        })}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </Html>
      )}

      {/* Professional spread indicator */}
      <mesh position={[0, 0, Math.min(50, maxSnapshots)]}>
        <planeGeometry args={[0.05, 15, 1, 1]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.3} />
      </mesh>

      {/* Market depth grid lines */}
      {[0, 3, 6, 9, 12, 15].map((y, i) => (
        <mesh key={`grid-y-${i}`} position={[0, y, Math.min(50, maxSnapshots)]}>
          <planeGeometry args={[80, 0.02, 1, 1]} />
          <meshBasicMaterial color="#333333" transparent opacity={0.15} />
        </mesh>
      ))}
    </group>
  );
};

export default OrderbookBars;
