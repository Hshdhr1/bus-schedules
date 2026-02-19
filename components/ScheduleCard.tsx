
import React from 'react';
import { BusTime } from '../types';

interface ScheduleCardProps {
  item: BusTime;
  isNext: boolean;
  onClick?: () => void;
}

export const ScheduleCard: React.FC<ScheduleCardProps> = ({ item, isNext, onClick }) => {
  return (
    <div 
      onClick={onClick}
      className={`
        relative p-4 rounded-xl flex flex-col items-center justify-center transition-all duration-300 cursor-pointer
        hover:shadow-lg hover:-translate-y-1 active:scale-95 group
        ${isNext 
          ? 'bg-primaryContainer text-onPrimaryContainer shadow-md scale-105 ring-2 ring-primary/20' 
          : 'bg-surfaceVariant text-onSurfaceVariant hover:bg-surfaceContainerHigh'
        }
      `}
    >
      <div className="text-2xl font-medium tracking-tight group-hover:scale-110 transition-transform">{item.time}</div>
      {item.note && (
        <div className={`text-[11px] leading-tight mt-1 text-center opacity-80 line-clamp-2`}>
          {item.note}
        </div>
      )}
      {isNext && (
        <div className="absolute -top-3 bg-tertiary text-onTertiary text-[10px] px-2 py-0.5 rounded-pill shadow-sm whitespace-nowrap font-bold uppercase tracking-wider">
          Ближайший
        </div>
      )}
    </div>
  );
};
