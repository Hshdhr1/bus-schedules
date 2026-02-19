import React, { useEffect, useRef, useState } from 'react';
import { STOPS } from '../constants';
import { GeoStop } from '../types';
import { Navigation, Camera, AlertTriangle, Compass } from 'lucide-react';

export const ARNavigation: React.FC = () => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [nearestStop, setNearestStop] = useState<{ stop: GeoStop; distance: number; bearing: number } | null>(null);
  const [heading, setHeading] = useState(0);
  const [hasPermission, setHasPermission] = useState(false);
  const [error, setError] = useState<string>('');

  // 1. Calculate Distance and Bearing to nearest stop
  useEffect(() => {
    if (!navigator.geolocation) {
      setError('Геолокация не поддерживается');
      return;
    }

    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        const { latitude: lat1, longitude: lon1 } = pos.coords;

        let minDist = Infinity;
        let bestStop = null;
        let bestBearing = 0;

        STOPS.forEach(stop => {
          const lat2 = stop.lat;
          const lon2 = stop.lng;

          // Haversine Formula
          const R = 6371e3; // metres
          const φ1 = lat1 * Math.PI / 180;
          const φ2 = lat2 * Math.PI / 180;
          const Δφ = (lat2 - lat1) * Math.PI / 180;
          const Δλ = (lon2 - lon1) * Math.PI / 180;

          const a = Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
                    Math.cos(φ1) * Math.cos(φ2) *
                    Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
          const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
          const d = R * c;

          if (d < minDist) {
            minDist = d;
            bestStop = stop;

            // Bearing calculation
            const y = Math.sin(lon2 * Math.PI / 180 - lon1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180);
            const x = Math.cos(lat1 * Math.PI / 180) * Math.sin(lat2 * Math.PI / 180) -
                      Math.sin(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.cos(lon2 * Math.PI / 180 - lon1 * Math.PI / 180);
            const θ = Math.atan2(y, x);
            bestBearing = (θ * 180 / Math.PI + 360) % 360;
          }
        });

        if (bestStop) {
          setNearestStop({ stop: bestStop, distance: Math.round(minDist), bearing: bestBearing });
        }
      },
      (err) => setError('Нет доступа к GPS: ' + err.message),
      { enableHighAccuracy: true }
    );

    return () => navigator.geolocation.clearWatch(watchId);
  }, []);

  // 2. Handle Camera
  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: 'environment' } 
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        setHasPermission(true);
      }
    } catch (err) {
      setError('Нет доступа к камере');
    }
  };

  // 3. Handle Device Orientation (Compass)
  useEffect(() => {
    const handleOrientation = (event: DeviceOrientationEvent) => {
      // webkitCompassHeading for iOS, alpha for Android
      const compass = (event as any).webkitCompassHeading || Math.abs(event.alpha! - 360);
      setHeading(compass);
    };

    if (window.DeviceOrientationEvent) {
      window.addEventListener('deviceorientation', handleOrientation);
    }
    return () => window.removeEventListener('deviceorientation', handleOrientation);
  }, []);

  const requestAccess = () => {
    startCamera();
    // iOS 13+ permission for sensors
    if (typeof (DeviceOrientationEvent as any).requestPermission === 'function') {
      (DeviceOrientationEvent as any).requestPermission()
        .then((response: string) => {
          if (response === 'granted') {
             // Listener already added
          }
        })
        .catch(console.error);
    }
  };

  // Calculate arrow rotation: Target Bearing - Current Heading
  const arrowRotation = nearestStop ? (nearestStop.bearing - heading) : 0;

  return (
    <div className="relative h-full w-full bg-black rounded-[24px] overflow-hidden">
      {!hasPermission ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center text-white bg-surfaceVariant p-6 text-center">
           <div className="bg-primary/20 p-4 rounded-full mb-4">
             <Camera size={48} className="text-primary" />
           </div>
           <h3 className="text-xl font-bold text-onSurface mb-2">AR Навигация</h3>
           <p className="text-onSurfaceVariant mb-6">Чтобы видеть направление к остановке через камеру, нам нужен доступ к камере и компасу.</p>
           <button 
             onClick={requestAccess}
             className="bg-primary text-onPrimary px-6 py-3 rounded-full font-medium active:scale-95 transition-transform"
           >
             Включить AR
           </button>
           {error && <p className="mt-4 text-error text-sm">{error}</p>}
        </div>
      ) : (
        <>
          <video 
            ref={videoRef} 
            autoPlay 
            playsInline 
            className="absolute inset-0 w-full h-full object-cover"
          />
          
          {/* Overlay Interface (HUD) */}
          <div className="absolute inset-0 z-10 flex flex-col justify-between p-6 bg-gradient-to-b from-black/60 via-transparent to-black/60 pointer-events-none">
             
             {/* Top Status */}
             <div className="flex justify-between items-start">
                <div className="bg-black/50 backdrop-blur-md px-3 py-1 rounded-full text-xs text-white flex items-center gap-2 border border-white/20">
                   <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                   Live View
                </div>
                <div className="bg-black/50 backdrop-blur-md p-2 rounded-full text-white border border-white/20">
                   <Compass size={20} style={{ transform: `rotate(${-heading}deg)` }} className="transition-transform duration-300" />
                </div>
             </div>

             {/* Center Arrow */}
             <div className="flex items-center justify-center">
                {nearestStop ? (
                    <div 
                        className="flex flex-col items-center gap-2 transition-transform duration-300 ease-out"
                        style={{ transform: `rotate(${arrowRotation}deg)` }}
                    >
                        <div className="w-16 h-16 bg-primary/90 backdrop-blur-md rounded-full flex items-center justify-center shadow-[0_0_30px_rgba(103,80,164,0.6)] border-4 border-white/20">
                            <Navigation size={32} className="text-white fill-current" />
                        </div>
                        <div className="bg-black/70 text-white px-2 py-1 rounded text-xs font-mono" style={{ transform: `rotate(${-arrowRotation}deg)` }}>
                            {Math.round(nearestStop.distance)} м
                        </div>
                    </div>
                ) : (
                    <div className="text-white bg-red-500/80 px-4 py-2 rounded-lg">
                        Поиск GPS...
                    </div>
                )}
             </div>

             {/* Bottom Info Card */}
             <div className="bg-surface/90 backdrop-blur-xl p-4 rounded-2xl border border-white/20 shadow-xl">
                 {nearestStop ? (
                     <div>
                         <p className="text-xs text-outline font-medium uppercase tracking-wider mb-1">Ближайшая остановка</p>
                         <h2 className="text-xl font-bold text-onSurface">{nearestStop.stop.name}</h2>
                         <div className="flex items-center gap-2 mt-2">
                            <div className="h-1.5 flex-1 bg-surfaceVariant rounded-full overflow-hidden">
                                <div className="h-full bg-primary w-2/3 animate-pulse" />
                            </div>
                            <span className="text-sm font-bold text-primary">{nearestStop.distance} м</span>
                         </div>
                     </div>
                 ) : (
                     <div className="flex items-center gap-2 text-onSurfaceVariant">
                         <AlertTriangle size={20} />
                         <span>Определение местоположения...</span>
                     </div>
                 )}
             </div>
          </div>
        </>
      )}
    </div>
  );
};