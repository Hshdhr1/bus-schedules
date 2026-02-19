import React, { useEffect, useRef, useState } from 'react';
import { ROUTES, STOPS, ROUTE_PATHS } from '../constants';
import { GeoStop } from '../types';
import { Clock, Navigation, AlertCircle, SignalHigh, Signal, SignalLow, Loader2, MapPin, Timer, Footprints } from 'lucide-react';

declare global {
  interface Window {
    ymaps: any;
  }
}

// Custom SVG Icon for Bus Stops (Primary Color Pin with Bus Icon)
const BUS_STOP_ICON_SVG = `
<svg width="48" height="48" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
  <filter id="shadow" x="0" y="0" width="48" height="48" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB">
    <feFlood flood-opacity="0" result="BackgroundImageFix"/>
    <feColorMatrix in="SourceAlpha" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0" result="hardAlpha"/>
    <feOffset dy="2"/>
    <feGaussianBlur stdDeviation="2"/>
    <feColorMatrix type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0.25 0"/>
    <feBlend mode="normal" in2="BackgroundImageFix" result="effect1_dropShadow"/>
    <feBlend mode="normal" in="SourceGraphic" in2="effect1_dropShadow" result="shape"/>
  </filter>
  <g filter="url(#shadow)">
    <path d="M24 2C15.1634 2 8 9.16344 8 18C8 28.5 24 42 24 42C24 42 40 28.5 40 18C40 9.16344 32.8366 2 24 2Z" fill="#6750A4"/>
    <circle cx="24" cy="18" r="11" fill="white"/>
    <path d="M21 21.5V23H22.5V21.5H25.5V23H27V21.5C27.825 21.5 28.5 20.825 28.5 20V15C28.5 13.635 27.51 12.585 26.25 12.165V12C26.25 11.175 25.575 10.5 24.75 10.5H23.25C22.425 10.5 21.75 11.175 21.75 12V12.165C20.49 12.585 19.5 13.635 19.5 15V20C19.5 20.825 20.175 21.5 21 21.5ZM21.75 15C21.75 14.175 22.425 13.5 23.25 13.5H24.75C25.575 13.5 26.25 14.175 26.25 15V17H21.75V15ZM21 18.5H27V20H21V18.5Z" fill="#6750A4"/>
  </g>
</svg>
`.trim();

// User Location Icon (Blue Dot)
const USER_ICON_SVG = `
<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
  <circle cx="12" cy="12" r="10" fill="white" fill-opacity="0.8"/>
  <circle cx="12" cy="12" r="7" fill="#2563EB" stroke="white" stroke-width="2"/>
</svg>
`.trim();

const iconImageHref = `data:image/svg+xml;base64,${btoa(BUS_STOP_ICON_SVG)}`;
const userIconHref = `data:image/svg+xml;base64,${btoa(USER_ICON_SVG)}`;

const MD3Loader = () => (
  <div className="flex flex-col items-center justify-center gap-3">
    <svg className="md3-circular-progress w-12 h-12 text-primary" viewBox="0 0 48 48">
      <circle 
        className="md3-circular-track"
        cx="24" 
        cy="24" 
        r="20" 
        fill="none" 
        strokeWidth="4"
        stroke="currentColor"
      />
    </svg>
    <p className="text-sm font-medium text-primary">Загрузка карты...</p>
  </div>
);

export const MapView: React.FC = () => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const userPlacemarkRef = useRef<any>(null);
  const [selectedStop, setSelectedStop] = useState<GeoStop | null>(null);
  const [nextBusInfo, setNextBusInfo] = useState<{route: string, time: string, timeLeft: number} | null>(null);
  const [isMapLoaded, setIsMapLoaded] = useState(false);
  
  // GPS State
  const [gpsState, setGpsState] = useState<{
    status: 'searching' | 'locked' | 'error' | 'denied';
    accuracy: number | null;
    lat: number | null;
    lng: number | null;
  }>({ status: 'searching', accuracy: null, lat: null, lng: null });

  // Helper: Calculate next bus for a specific stop
  const calculateNextBus = (stop: GeoStop) => {
    const now = new Date();
    const currentMinutes = now.getHours() * 60 + now.getMinutes();
    
    let bestTime = Infinity;
    let bestRouteName = '';
    let bestTimeStr = '';

    // Check all routes that pass through this stop
    Object.entries(stop.offsetFromStart).forEach(([routeId, offset]) => {
      const route = ROUTES.find(r => r.id === routeId);
      if (!route) return;

      // Find next departure from start
      const nextDeparture = route.schedule.find(s => {
        const [h, m] = s.time.split(':').map(Number);
        const arrivalMinutes = (h * 60 + m) + offset;
        // Include buses arriving this very minute
        return arrivalMinutes >= currentMinutes;
      });

      if (nextDeparture) {
        const [h, m] = nextDeparture.time.split(':').map(Number);
        const arrivalMinutes = (h * 60 + m) + offset;
        
        if (arrivalMinutes < bestTime) {
          bestTime = arrivalMinutes;
          bestRouteName = route.name;
          
          // Format arrival time
          const arrH = Math.floor(arrivalMinutes / 60) % 24;
          const arrM = arrivalMinutes % 60;
          bestTimeStr = `${arrH.toString().padStart(2, '0')}:${arrM.toString().padStart(2, '0')}`;
        }
      }
    });

    if (bestTime !== Infinity) {
      setNextBusInfo({
        route: bestRouteName,
        time: bestTimeStr,
        timeLeft: bestTime - currentMinutes
      });
    } else {
      setNextBusInfo(null);
    }
  };

  const handleBuildRoute = () => {
    if (!selectedStop) return;
    
    // Construct Yandex Maps URL
    // Format: rtext=lat_from,lon_from~lat_to,lon_to&rtt=pd (pedestrian)
    // If user location is unknown, omit the 'from' part to default to "My Location"
    let url = `https://yandex.ru/maps/?rtext=~${selectedStop.lat},${selectedStop.lng}&rtt=pd`;

    if (gpsState.lat && gpsState.lng) {
        url = `https://yandex.ru/maps/?rtext=${gpsState.lat},${gpsState.lng}~${selectedStop.lat},${selectedStop.lng}&rtt=pd`;
    }

    window.open(url, '_blank');
  };

  useEffect(() => {
    // Check if Yandex Maps script is loaded
    if (!window.ymaps) {
        const interval = setInterval(() => {
            if (window.ymaps) {
                setIsMapLoaded(true);
                clearInterval(interval);
            }
        }, 500);
        return () => clearInterval(interval);
    } else {
        setIsMapLoaded(true);
    }
  }, []);

  // Initialize Map
  useEffect(() => {
    if (!isMapLoaded || !mapContainerRef.current) return;
    if (mapInstanceRef.current) return;

    window.ymaps.ready(() => {
        if (mapInstanceRef.current) return;

        const map = new window.ymaps.Map(mapContainerRef.current, {
            center: [54.0460, 35.8770],
            zoom: 12,
            controls: ['zoomControl']
        });
        mapInstanceRef.current = map;

        // Add Route Paths
        Object.entries(ROUTE_PATHS).forEach(([routeId, path]) => {
            const route = ROUTES.find(r => r.id === routeId);
            if (route) {
                const polyline = new window.ymaps.Polyline(path, {
                    hintContent: route.name
                }, {
                    strokeColor: route.color || '#000000',
                    strokeWidth: 6, // Thicker line
                    strokeOpacity: 0.8
                });
                map.geoObjects.add(polyline);
            }
        });

        // Add Stops
        STOPS.forEach(stop => {
            const placemark = new window.ymaps.Placemark([stop.lat, stop.lng], {
                hintContent: stop.name,
                balloonContent: stop.name
            }, {
                iconLayout: 'default#image',
                iconImageHref: iconImageHref,
                iconImageSize: [40, 40],
                iconImageOffset: [-20, -40]
            });

            placemark.events.add('click', () => {
                setSelectedStop(stop);
                calculateNextBus(stop);
            });

            map.geoObjects.add(placemark);
        });
    });
  }, [isMapLoaded]);

  // GPS Tracking Logic
  useEffect(() => {
    if (!navigator.geolocation) {
       setGpsState(prev => ({ ...prev, status: 'error' }));
       return;
    }

    const watchId = navigator.geolocation.watchPosition(
       (position) => {
          setGpsState({
             status: 'locked',
             accuracy: Math.round(position.coords.accuracy),
             lat: position.coords.latitude,
             lng: position.coords.longitude
          });

          // Update user marker on map
          if (mapInstanceRef.current && window.ymaps) {
              const coords = [position.coords.latitude, position.coords.longitude];
              
              if (!userPlacemarkRef.current) {
                  const userPlacemark = new window.ymaps.Placemark(coords, {
                      hintContent: 'Вы здесь'
                  }, {
                      iconLayout: 'default#image',
                      iconImageHref: userIconHref,
                      iconImageSize: [24, 24],
                      iconImageOffset: [-12, -12]
                  });
                  mapInstanceRef.current.geoObjects.add(userPlacemark);
                  userPlacemarkRef.current = userPlacemark;
              } else {
                  userPlacemarkRef.current.geometry.setCoordinates(coords);
              }
          }
       },
       (error) => {
          setGpsState(prev => ({ ...prev, status: error.code === 1 ? 'denied' : 'error' }));
       },
       { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );

    return () => navigator.geolocation.clearWatch(watchId);
  }, [isMapLoaded]);

  // Update calculation timer every 30 seconds to keep minutes fresh
  useEffect(() => {
    if (selectedStop) {
      calculateNextBus(selectedStop); // Immediate update on selection
      const timer = setInterval(() => calculateNextBus(selectedStop), 30000);
      return () => clearInterval(timer);
    }
  }, [selectedStop]);

  // Render Status UI helper
  const getGpsStatusUI = () => {
     if (gpsState.status === 'searching') return { text: 'Поиск спутников...', color: 'text-onSurfaceVariant', bg: 'bg-surfaceVariant/80', icon: <Loader2 className="animate-spin w-4 h-4"/> };
     if (gpsState.status === 'denied') return { text: 'GPS отключен', color: 'text-error', bg: 'bg-errorContainer/80', icon: <AlertCircle className="w-4 h-4"/> };
     if (gpsState.status === 'error') return { text: 'Ошибка GPS', color: 'text-error', bg: 'bg-errorContainer/80', icon: <AlertCircle className="w-4 h-4"/> };

     const acc = gpsState.accuracy || 0;
     if (acc < 20) return { text: `GPS: ±${acc}м (Высокая)`, color: 'text-green-700', bg: 'bg-green-100/90', icon: <SignalHigh className="w-4 h-4"/> };
     if (acc < 100) return { text: `GPS: ±${acc}м (Средняя)`, color: 'text-yellow-700', bg: 'bg-yellow-100/90', icon: <Signal className="w-4 h-4"/> };
     return { text: `GPS: ±${acc}м (Слабая)`, color: 'text-orange-700', bg: 'bg-orange-100/90', icon: <SignalLow className="w-4 h-4"/> };
  };

  const statusUI = getGpsStatusUI();

  return (
    <div className="flex flex-col h-[calc(100vh-180px)] space-y-4">
       {/* Map Container */}
       <div className="flex-1 rounded-[24px] overflow-hidden shadow-sm border border-outline/20 relative z-0 bg-surfaceVariant/30">
          {!isMapLoaded && (
             <div className="absolute inset-0 flex items-center justify-center bg-surfaceVariant/10 backdrop-blur-sm z-10">
                 <MD3Loader />
             </div>
          )}
          
          {/* GPS Status Overlay */}
          <div className={`absolute top-4 left-4 z-20 ${statusUI.bg} backdrop-blur-md px-3 py-1.5 rounded-full shadow-sm border border-outline/10 flex items-center gap-2 transition-all duration-300`}>
             <div className={`${statusUI.color}`}>
                {statusUI.icon}
             </div>
             <span className={`text-xs font-medium ${statusUI.color}`}>
                {statusUI.text}
             </span>
          </div>

          <div ref={mapContainerRef} className="w-full h-full" />
       </div>

       {/* Info Card */}
       {selectedStop ? (
         <div className="bg-surfaceContainerLow bg-surfaceVariant/40 backdrop-blur-md text-onSurfaceVariant p-5 rounded-[24px] animate-fadeIn shadow-lg border border-outline/5">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-medium text-xl text-onSurface tracking-tight">{selectedStop.name}</h3>
                {nextBusInfo ? (
                  <div className="mt-3">
                    <div className="flex items-baseline gap-2">
                      <p className="text-5xl font-normal text-primary tracking-tighter">{nextBusInfo.time}</p>
                      <span className="text-sm font-medium text-primary">отправление</span>
                    </div>
                    
                    <div className="flex items-center gap-2 mt-2">
                      <div className={`
                         px-3 py-1 rounded-md3 text-xs font-bold uppercase tracking-wide flex items-center gap-1.5 transition-colors duration-300
                         ${nextBusInfo.timeLeft <= 5 
                             ? 'bg-red-100 text-red-700 animate-pulse' 
                             : 'bg-secondaryContainer text-onSecondaryContainer'}
                      `}>
                        <Timer size={14} />
                        {nextBusInfo.timeLeft <= 0 ? 'ПРИБЫВАЕТ' : `ОСТАЛОСЬ: ${nextBusInfo.timeLeft} МИН`}
                      </div>
                      <p className="text-sm font-medium opacity-80">{nextBusInfo.route}</p>
                    </div>
                  </div>
                ) : (
                  <div className="mt-3 flex items-center gap-2 text-error">
                    <AlertCircle size={18} />
                    <p className="text-sm font-medium">Рейсов на сегодня больше нет</p>
                  </div>
                )}
              </div>
              <div className="flex flex-col gap-2">
                  {/* Open in Maps Button */}
                  <button 
                    className="bg-primary text-onPrimary w-12 h-12 rounded-full flex items-center justify-center hover:shadow-md transition-shadow active:scale-95 hover:bg-primary/90"
                    onClick={handleBuildRoute}
                    title="Проложить маршрут до остановки"
                  >
                     <Footprints size={24} />
                  </button>
                  
                  {/* Center on Map Button */}
                  <button 
                    className="bg-secondaryContainer text-onSecondaryContainer w-12 h-12 rounded-full flex items-center justify-center hover:shadow-md transition-shadow active:scale-95"
                    onClick={() => {
                        if (mapInstanceRef.current) {
                            mapInstanceRef.current.setCenter([selectedStop.lat, selectedStop.lng], 16, { duration: 300 });
                        }
                    }}
                    title="Показать на карте"
                  >
                     <Navigation size={24} />
                  </button>
              </div>
            </div>
         </div>
       ) : (
         <div className="bg-surfaceVariant/30 p-4 rounded-[16px] flex items-center justify-center gap-3 text-onSurfaceVariant/70 border border-outline/10">
            <Clock size={20} />
            <p className="text-sm font-medium">Выберите остановку на карте</p>
         </div>
       )}
    </div>
  );
};