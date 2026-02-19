
import React, { useState, useEffect } from 'react';
import { ROUTES, TRANSLATIONS } from './constants';
import { RouteView } from './components/RouteView';
import { AIChat } from './components/AIChat';
import { MapView } from './components/MapView';
import { SettingsModal } from './components/SettingsModal';
import { TripDetailsModal } from './components/TripDetailsModal';
import { AppView, AppSettings, TripDetails } from './types';
import { Bus, MessageCircle, Map as MapIcon, Settings as SettingsIcon } from 'lucide-react';

// Easter Egg phrases
const QUOTES = [
  "Передаем за проезд!",
  "Дверью не хлопать!",
  "Мест нет, следующая через час!",
  "Остановка только по требованию!",
  "Задняя площадка, проходим!",
  "Где вы раньше были? Автобус резиновый?"
];

const App: React.FC = () => {
  const [activeView, setActiveView] = useState<AppView>(AppView.SCHEDULE);
  const [activeRouteId, setActiveRouteId] = useState(ROUTES[0].id);
  
  // Settings State
  const [settings, setSettings] = useState<AppSettings>({
    language: 'ru',
    theme: 'light',
    design: 'android', // Default style
    showClock: true
  });
  
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [selectedTrip, setSelectedTrip] = useState<TripDetails | null>(null);

  // Time States
  const [currentTime, setCurrentTime] = useState(new Date());
  const [nextBusCountdown, setNextBusCountdown] = useState<string | null>(null);
  
  // Easter Egg State
  const [clickCount, setClickCount] = useState(0);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Initialize Theme and Settings from LocalStorage
  useEffect(() => {
    const savedSettings = localStorage.getItem('appSettings');
    if (savedSettings) {
      const parsed = JSON.parse(savedSettings);
      setSettings(prev => ({
          ...prev, 
          ...parsed,
          // Ensure design property exists for older saves
          design: parsed.design || 'android' 
      }));
      
      // Apply theme immediately
      if (parsed.theme === 'dark') {
         document.documentElement.classList.add('dark');
      } else {
         document.documentElement.classList.remove('dark');
      }

      // Apply Design
      if (parsed.design === 'ios') {
          document.documentElement.classList.add('ios');
      } else {
          document.documentElement.classList.remove('ios');
      }
    } else {
      // Default system preference
      const systemPrefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      if (systemPrefersDark) {
         setSettings(prev => ({ ...prev, theme: 'dark' }));
         document.documentElement.classList.add('dark');
      }
    }
  }, []);

  // Persist Settings
  const updateSettings = (newSettings: AppSettings) => {
    setSettings(newSettings);
    localStorage.setItem('appSettings', JSON.stringify(newSettings));
    
    // Toggle Dark Mode
    if (newSettings.theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }

    // Toggle Design Style
    if (newSettings.design === 'ios') {
        document.documentElement.classList.add('ios');
    } else {
        document.documentElement.classList.remove('ios');
    }
  };

  // Clock Ticker & Countdown Logic
  useEffect(() => {
    const timer = setInterval(() => {
      const now = new Date();
      setCurrentTime(now);

      // Calculate Countdown for Active Route
      const route = ROUTES.find(r => r.id === activeRouteId);
      if (route) {
        const currentMinutes = now.getHours() * 60 + now.getMinutes();
        const nextTrip = route.schedule.find(s => {
           const [h, m] = s.time.split(':').map(Number);
           return (h * 60 + m) > currentMinutes;
        });

        if (nextTrip) {
           const [h, m] = nextTrip.time.split(':').map(Number);
           const tripMinutes = h * 60 + m;
           const diff = tripMinutes - currentMinutes;
           setNextBusCountdown(diff.toString());
        } else {
           setNextBusCountdown(null);
        }
      }

    }, 1000);
    return () => clearInterval(timer);
  }, [activeRouteId]);

  const handleFooterClick = () => {
    const newCount = clickCount + 1;
    setClickCount(newCount);
    
    const footer = document.getElementById('footer-text');
    if (footer) {
        footer.classList.remove('animate-shake');
        void footer.offsetWidth;
        footer.classList.add('animate-shake');
    }

    if (newCount === 5) {
      const randomQuote = QUOTES[Math.floor(Math.random() * QUOTES.length)];
      setToastMessage(randomQuote);
      setClickCount(0);
      
      setTimeout(() => setToastMessage(null), 3000);
    }
  };

  const activeRoute = ROUTES.find(r => r.id === activeRouteId) || ROUTES[0];
  const t = TRANSLATIONS[settings.language];

  return (
    <div className="min-h-screen bg-surface pb-24 font-sans transition-colors duration-300 relative">
      
      {/* Settings Modal */}
      <SettingsModal 
        isOpen={isSettingsOpen} 
        onClose={() => setIsSettingsOpen(false)} 
        settings={settings}
        onUpdateSettings={updateSettings}
      />

      {/* Trip Details Modal */}
      <TripDetailsModal 
         details={selectedTrip}
         onClose={() => setSelectedTrip(null)}
         language={settings.language}
      />

      {/* Header */}
      <header className="bg-surface text-onSurface sticky top-0 z-30 transition-colors duration-300 shadow-sm border-b border-outline/5 backdrop-blur-md bg-opacity-95">
        
        {/* Top Info Bar (Clock + Countdown) */}
        {(settings.showClock || nextBusCountdown) && (
             <div className="bg-secondaryContainer/30 text-xs py-1.5 px-4 flex justify-between items-center text-onSurfaceVariant font-medium">
                {settings.showClock && (
                    <span>{currentTime.toLocaleTimeString(settings.language === 'ru' ? 'ru-RU' : 'en-US', { hour: '2-digit', minute: '2-digit' })}</span>
                )}
                {nextBusCountdown && activeView === AppView.SCHEDULE && (
                    <span className="flex items-center gap-1 text-primary animate-pulse">
                        {t.nextBusIn} <b>{nextBusCountdown} {t.min}</b>
                    </span>
                )}
             </div>
        )}

        <div className="max-w-4xl mx-auto px-4 py-3 flex flex-col gap-3">
           {/* Header Row */}
           <div className="flex items-center justify-between">
             <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-primaryContainer flex items-center justify-center text-onPrimaryContainer transition-transform active:scale-95 duration-200">
                  <Bus className="w-6 h-6" />
                </div>
                <div>
                  <h1 className="text-xl font-normal text-onSurface leading-tight">{t.route} 40</h1>
                  <p className="text-xs text-outline font-medium">Козельск ↔ Сосенский</p>
                </div>
             </div>

             <button 
                onClick={() => setIsSettingsOpen(true)}
                className="p-3 rounded-full hover:bg-surfaceVariant/50 text-onSurfaceVariant transition-colors active:scale-90 duration-200"
                aria-label="Settings"
             >
                <SettingsIcon size={24} />
             </button>
           </div>

           {/* Route Selector Chips - Only on Schedule View */}
           {activeView === AppView.SCHEDULE && (
            <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
              {ROUTES.map(route => (
                <button
                  key={route.id}
                  onClick={() => setActiveRouteId(route.id)}
                  className={`
                    whitespace-nowrap px-4 py-1.5 rounded-lg text-sm font-medium transition-all duration-200 border active:scale-95
                    ${activeRouteId === route.id
                      ? 'bg-secondaryContainer text-onSecondaryContainer border-secondaryContainer shadow-sm'
                      : 'bg-surface text-onSurfaceVariant border-outline/30 hover:bg-surfaceVariant/30'
                    }
                  `}
                >
                  {route.name}
                </button>
              ))}
            </div>
           )}
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-4 py-4 min-h-[60vh]">
        {activeView === AppView.SCHEDULE && (
            <RouteView 
                route={activeRoute} 
                settings={settings} 
                onTripClick={setSelectedTrip}
            />
        )}
        {activeView === AppView.CHAT && <AIChat />}
        {activeView === AppView.MAP && <MapView />}
      </main>

      {/* Footer */}
      <footer className="w-full py-8 flex flex-col items-center justify-center opacity-60 hover:opacity-100 transition-opacity">
        <p 
            id="footer-text"
            onClick={handleFooterClick}
            className="text-xs text-center text-outline cursor-pointer select-none px-4 py-2 rounded-lg hover:bg-surfaceVariant/30 transition-colors"
        >
            {t.footer}<br/>
            © {new Date().getFullYear()} Козельск Транс
        </p>
        <p className="text-[10px] text-outline/50 mt-1">v1.2.0 • PWA Ready</p>
      </footer>

      {/* Easter Egg Toast */}
      {toastMessage && (
          <div className="fixed bottom-24 left-1/2 transform -translate-x-1/2 z-50 animate-toast-in w-max max-w-[90%]">
              <div className="bg-inverseSurface text-inverseOnSurface px-6 py-3 rounded-full shadow-xl flex items-center gap-3">
                  <span className="text-2xl">🚐</span>
                  <span className="font-medium text-sm">{toastMessage}</span>
              </div>
          </div>
      )}

      {/* MD3 Navigation Bar */}
      <nav className="fixed bottom-0 left-0 right-0 bg-surfaceVariant/80 backdrop-blur-lg border-t border-outline/10 z-40 transition-colors duration-300 pb-safe">
        <div className="max-w-xl mx-auto flex justify-center h-20">
          <div className="flex w-full justify-evenly items-center">
            
            <button 
              onClick={() => setActiveView(AppView.SCHEDULE)}
              className="group flex flex-col items-center gap-1 w-20 cursor-pointer active:scale-95 transition-transform duration-100"
            >
              <div className={`
                w-16 h-8 rounded-pill flex items-center justify-center transition-all duration-300 ease-in-out
                ${activeView === AppView.SCHEDULE ? 'bg-secondaryContainer w-16' : 'bg-transparent group-hover:bg-onSurface/5'}
              `}>
                <Bus 
                  size={24} 
                  className={`
                    transition-all duration-300
                    ${activeView === AppView.SCHEDULE 
                      ? 'text-onSecondaryContainer animate-driving scale-110' 
                      : 'text-onSurfaceVariant'
                    }
                  `} 
                />
              </div>
              <span className={`text-xs font-medium tracking-wide transition-colors duration-300 ${activeView === AppView.SCHEDULE ? 'text-onSurface' : 'text-onSurfaceVariant'}`}>
                {t.schedule}
              </span>
            </button>
            
            <button 
              onClick={() => setActiveView(AppView.MAP)}
              className="group flex flex-col items-center gap-1 w-20 cursor-pointer active:scale-95 transition-transform duration-100"
            >
              <div className={`
                w-16 h-8 rounded-pill flex items-center justify-center transition-all duration-300 ease-in-out
                ${activeView === AppView.MAP ? 'bg-secondaryContainer' : 'bg-transparent group-hover:bg-onSurface/5'}
              `}>
                <MapIcon 
                  size={24} 
                  className={`
                    transition-transform duration-300
                    ${activeView === AppView.MAP ? 'text-onSecondaryContainer scale-110' : 'text-onSurfaceVariant'}
                  `} 
                />
              </div>
              <span className={`text-xs font-medium tracking-wide transition-colors duration-300 ${activeView === AppView.MAP ? 'text-onSurface' : 'text-onSurfaceVariant'}`}>
                {t.map}
              </span>
            </button>

            <button 
              onClick={() => setActiveView(AppView.CHAT)}
              className="group flex flex-col items-center gap-1 w-20 cursor-pointer active:scale-95 transition-transform duration-100"
            >
              <div className={`
                w-16 h-8 rounded-pill flex items-center justify-center transition-all duration-300 ease-in-out
                ${activeView === AppView.CHAT ? 'bg-secondaryContainer' : 'bg-transparent group-hover:bg-onSurface/5'}
              `}>
                <MessageCircle 
                  size={24} 
                  className={`
                    transition-transform duration-300
                    ${activeView === AppView.CHAT ? 'text-onSecondaryContainer scale-110' : 'text-onSurfaceVariant'}
                  `} 
                />
              </div>
              <span className={`text-xs font-medium tracking-wide transition-colors duration-300 ${activeView === AppView.CHAT ? 'text-onSurface' : 'text-onSurfaceVariant'}`}>
                {t.assistant}
              </span>
            </button>

          </div>
        </div>
      </nav>
    </div>
  );
};

export default App;
