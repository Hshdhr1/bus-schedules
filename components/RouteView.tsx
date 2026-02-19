
import React, { useState, useEffect } from 'react';
import { Route, TripDetails } from '../types';
import { ScheduleCard } from './ScheduleCard';
import { Clock, Info, Timer } from 'lucide-react';
import { TRANSLATIONS } from '../constants';
import { AppSettings } from '../types';

interface RouteViewProps {
  route: Route;
  settings: AppSettings;
  onTripClick: (details: TripDetails) => void;
}

export const RouteView: React.FC<RouteViewProps> = ({ route, settings, onTripClick }) => {
  const [nextBusIndex, setNextBusIndex] = useState<number>(-1);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [minutesLeft, setMinutesLeft] = useState<number | null>(null);
  
  const t = TRANSLATIONS[settings.language];

  useEffect(() => {
    // Update time every 30 seconds
    const timer = setInterval(() => setCurrentTime(new Date()), 1000 * 30);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const now = new Date();
    const currentMinutes = now.getHours() * 60 + now.getMinutes();

    const index = route.schedule.findIndex(item => {
      const [hours, minutes] = item.time.split(':').map(Number);
      const busMinutes = hours * 60 + minutes;
      return busMinutes > currentMinutes;
    });

    setNextBusIndex(index === -1 ? 0 : index);

    // Calculate countdown
    if (index !== -1 && route.schedule[index]) {
       const [hours, minutes] = route.schedule[index].time.split(':').map(Number);
       const busMinutes = hours * 60 + minutes;
       setMinutesLeft(busMinutes - currentMinutes);
    } else {
       setMinutesLeft(null);
    }

  }, [currentTime, route]);

  return (
    <div className="space-y-6 animate-fadeIn pb-24">
      <div className="bg-surfaceVariant text-onSurfaceVariant p-4 rounded-[16px] flex items-center justify-between">
        <div>
          <h2 className="text-xl font-normal text-onSurface">{route.name}</h2>
          <p className="text-sm opacity-70">{t.totalTrips}: {route.schedule.length}</p>
        </div>
        <div className="bg-primary/10 p-3 rounded-full text-primary">
           <Clock className="w-6 h-6" />
        </div>
      </div>
      
      <div className="flex items-center gap-2 text-xs text-outline px-1">
         <Info size={12} />
         <span>{t.clickForDetails}</span>
      </div>

      <div className="grid grid-cols-4 gap-3 sm:grid-cols-6 md:grid-cols-8">
        {route.schedule.map((item, idx) => (
          <ScheduleCard 
            key={idx} 
            item={item} 
            isNext={idx === nextBusIndex} 
            onClick={() => onTripClick({ route, time: item })}
          />
        ))}
      </div>

      {nextBusIndex !== -1 && route.schedule[nextBusIndex] && (
        <div 
          onClick={() => onTripClick({ route, time: route.schedule[nextBusIndex] })}
          className="bg-secondaryContainer text-onSecondaryContainer p-5 rounded-[16px] flex flex-col items-center text-center shadow-sm cursor-pointer hover:shadow-md transition-shadow active:scale-[0.98] relative overflow-hidden group"
        >
            <div className="absolute inset-0 bg-primary/5 opacity-0 group-hover:opacity-100 transition-opacity" />
            
            <p className="text-sm font-medium opacity-80 uppercase tracking-widest">{t.nextTrip}</p>
            <p className="text-6xl font-light mt-2 tracking-tighter">
                {route.schedule[nextBusIndex].time}
            </p>
            
            {/* Real-time Countdown Chip */}
            {minutesLeft !== null && (
               <div className={`mt-3 px-3 py-1 rounded-full text-sm font-bold flex items-center gap-1.5 shadow-sm
                  ${minutesLeft < 10 ? 'bg-primary text-onPrimary animate-pulse' : 'bg-surface/50 text-onSurface'}
               `}>
                  <Timer size={14} />
                  <span>
                     {t.through} {minutesLeft} {t.minLeft}
                  </span>
               </div>
            )}

            {route.schedule[nextBusIndex].note && (
                <p className="mt-3 text-sm bg-onSecondaryContainer/10 px-3 py-1 rounded-pill max-w-full truncate">
                  {route.schedule[nextBusIndex].note}
                </p>
            )}
        </div>
      )}
    </div>
  );
};
