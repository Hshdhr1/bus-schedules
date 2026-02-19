
import React from 'react';
import { X, MapPin, Clock, Info } from 'lucide-react';
import { TripDetails, Language } from '../types';
import { TRANSLATIONS, STOPS } from '../constants';

interface TripDetailsModalProps {
  details: TripDetails | null;
  onClose: () => void;
  language: Language;
}

export const TripDetailsModal: React.FC<TripDetailsModalProps> = ({ 
  details, 
  onClose,
  language
}) => {
  if (!details) return null;

  const t = TRANSLATIONS[language];
  const { route, time } = details;

  // Find relevant stops for this route based on offset availability
  const relevantStops = STOPS.filter(s => s.offsetFromStart[route.id] !== undefined)
                             .sort((a, b) => a.offsetFromStart[route.id] - b.offsetFromStart[route.id]);

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4">
      <div 
        className="absolute inset-0 bg-black/50 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />
      
      <div className="bg-surface text-onSurface w-full sm:max-w-md rounded-t-[28px] sm:rounded-[28px] shadow-2xl z-10 overflow-hidden animate-toast-in max-h-[85vh] flex flex-col">
        <div className="p-6 border-b border-outline/10 flex items-center justify-between bg-surfaceContainerLow">
          <div>
              <p className="text-xs font-medium text-outline uppercase tracking-wider">{t.routeDetails}</p>
              <h2 className="text-2xl font-bold text-primary mt-1">{time.time}</h2>
          </div>
          <button onClick={onClose} className="p-2 bg-surfaceVariant/50 hover:bg-surfaceVariant rounded-full transition-colors">
            <X size={24} />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-6">
          
          {/* Route Info */}
          <div className="bg-primaryContainer/30 p-4 rounded-xl border border-primaryContainer/50">
             <div className="flex items-center gap-2 mb-2">
                <div className="w-2 h-2 rounded-full bg-primary" />
                <span className="font-medium text-onSurface">{route.name}</span>
             </div>
             <p className="text-sm opacity-80 pl-4">{route.from} ➝ {route.to}</p>
          </div>

          {/* Notes */}
          <div>
            <div className="flex items-center gap-2 text-secondary font-medium text-sm mb-2">
                <Info size={16} />
                {t.tripNotes}
            </div>
            <div className="p-3 bg-surfaceVariant/50 rounded-lg text-sm border border-outline/10">
                {time.note ? time.note : <span className="opacity-50 italic">{t.noNotes}</span>}
            </div>
          </div>

          {/* Stops Timeline */}
          <div>
             <div className="flex items-center gap-2 text-tertiary font-medium text-sm mb-4">
                <MapPin size={16} />
                {t.stops}
             </div>
             
             <div className="relative pl-2 space-y-0">
                {/* Vertical Line */}
                <div className="absolute left-[15px] top-2 bottom-4 w-0.5 bg-outline/20" />

                {relevantStops.map((stop, idx) => {
                    const offset = stop.offsetFromStart[route.id];
                    // Calculate estimated time
                    const [h, m] = time.time.split(':').map(Number);
                    const totalM = h * 60 + m + offset;
                    const stopH = Math.floor(totalM / 60) % 24;
                    const stopM = totalM % 60;
                    const stopTimeStr = `${stopH.toString().padStart(2, '0')}:${stopM.toString().padStart(2, '0')}`;

                    return (
                        <div key={stop.id} className="relative flex items-center gap-4 py-3 group">
                            <div className="w-7 h-7 rounded-full bg-surface border-4 border-secondaryContainer z-10 shrink-0 flex items-center justify-center shadow-sm group-first:border-primary group-last:border-primary">
                                <div className="w-1.5 h-1.5 bg-onSurface rounded-full" />
                            </div>
                            <div className="flex-1">
                                <div className="text-sm font-medium">{stop.name}</div>
                            </div>
                            <div className="text-sm font-mono font-medium text-primary bg-primaryContainer/40 px-2 py-0.5 rounded">
                                {stopTimeStr}
                            </div>
                        </div>
                    );
                })}
             </div>
          </div>

        </div>

        <div className="p-4 border-t border-outline/10 bg-surface">
            <button 
                onClick={onClose}
                className="w-full py-3 bg-secondaryContainer text-onSecondaryContainer rounded-xl font-medium active:scale-95 transition-transform"
            >
                {t.close}
            </button>
        </div>
      </div>
    </div>
  );
};
