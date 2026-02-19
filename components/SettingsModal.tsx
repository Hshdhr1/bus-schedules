
import React from 'react';
import { X, Globe, Moon, Sun, Clock, Palette } from 'lucide-react';
import { AppSettings, Language, DesignStyle } from '../types';
import { TRANSLATIONS } from '../constants';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: AppSettings;
  onUpdateSettings: (newSettings: AppSettings) => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ 
  isOpen, 
  onClose, 
  settings, 
  onUpdateSettings 
}) => {
  if (!isOpen) return null;

  const t = TRANSLATIONS[settings.language];

  const handleLanguageChange = (lang: Language) => {
    onUpdateSettings({ ...settings, language: lang });
  };

  const handleThemeChange = (theme: 'light' | 'dark') => {
    onUpdateSettings({ ...settings, theme });
  };

  const handleDesignChange = (design: DesignStyle) => {
    onUpdateSettings({ ...settings, design });
  };

  const handleClockToggle = () => {
    onUpdateSettings({ ...settings, showClock: !settings.showClock });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div 
        className="absolute inset-0 bg-black/40 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />
      
      <div className="bg-surface text-onSurface w-full max-w-sm rounded-[28px] shadow-2xl z-10 overflow-hidden animate-toast-in">
        <div className="p-6 border-b border-outline/10 flex items-center justify-between">
          <h2 className="text-xl font-medium">{t.settings}</h2>
          <button onClick={onClose} className="p-2 hover:bg-surfaceVariant/50 rounded-full transition-colors">
            <X size={24} />
          </button>
        </div>

        <div className="p-6 space-y-6">
          
          {/* Language Selector */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-primary font-medium text-sm uppercase tracking-wider">
               <Globe size={16} />
               {t.language}
            </div>
            <div className="flex bg-surfaceVariant/50 p-1 rounded-full">
               <button 
                  onClick={() => handleLanguageChange('ru')}
                  className={`flex-1 py-2 rounded-full text-sm font-medium transition-all ${settings.language === 'ru' ? 'bg-secondaryContainer shadow-sm text-onSecondaryContainer' : 'text-onSurfaceVariant/70 hover:text-onSurface'}`}
               >
                 Русский
               </button>
               <button 
                  onClick={() => handleLanguageChange('en')}
                  className={`flex-1 py-2 rounded-full text-sm font-medium transition-all ${settings.language === 'en' ? 'bg-secondaryContainer shadow-sm text-onSecondaryContainer' : 'text-onSurfaceVariant/70 hover:text-onSurface'}`}
               >
                 English
               </button>
            </div>
          </div>

          {/* Theme Selector */}
          <div className="space-y-3">
             <div className="flex items-center gap-2 text-primary font-medium text-sm uppercase tracking-wider">
               {settings.theme === 'dark' ? <Moon size={16} /> : <Sun size={16} />}
               {t.theme}
             </div>
             <div className="flex bg-surfaceVariant/50 p-1 rounded-full">
               <button 
                  onClick={() => handleThemeChange('light')}
                  className={`flex-1 py-2 rounded-full text-sm font-medium transition-all ${settings.theme === 'light' ? 'bg-secondaryContainer shadow-sm text-onSecondaryContainer' : 'text-onSurfaceVariant/70 hover:text-onSurface'}`}
               >
                 {t.light}
               </button>
               <button 
                  onClick={() => handleThemeChange('dark')}
                  className={`flex-1 py-2 rounded-full text-sm font-medium transition-all ${settings.theme === 'dark' ? 'bg-secondaryContainer shadow-sm text-onSecondaryContainer' : 'text-onSurfaceVariant/70 hover:text-onSurface'}`}
               >
                 {t.dark}
               </button>
            </div>
          </div>

          {/* Design Style Selector */}
          <div className="space-y-3">
             <div className="flex items-center gap-2 text-primary font-medium text-sm uppercase tracking-wider">
               <Palette size={16} />
               {t.design}
             </div>
             <div className="flex flex-col gap-2">
               <button 
                  onClick={() => handleDesignChange('android')}
                  className={`px-4 py-3 rounded-xl text-sm font-medium transition-all border text-left flex items-center justify-between ${settings.design === 'android' ? 'bg-secondaryContainer text-onSecondaryContainer border-secondaryContainer' : 'bg-surfaceVariant/30 border-outline/20 text-onSurfaceVariant hover:bg-surfaceVariant/50'}`}
               >
                 <span>{t.android}</span>
                 {settings.design === 'android' && <div className="w-2 h-2 rounded-full bg-primary" />}
               </button>
               <button 
                  onClick={() => handleDesignChange('ios')}
                  className={`px-4 py-3 rounded-xl text-sm font-medium transition-all border text-left flex items-center justify-between ${settings.design === 'ios' ? 'bg-secondaryContainer text-onSecondaryContainer border-secondaryContainer backdrop-blur-md' : 'bg-surfaceVariant/30 border-outline/20 text-onSurfaceVariant hover:bg-surfaceVariant/50'}`}
               >
                 <span>{t.ios}</span>
                 {settings.design === 'ios' && <div className="w-2 h-2 rounded-full bg-primary" />}
               </button>
            </div>
          </div>

          {/* Clock Toggle */}
          <div className="flex items-center justify-between py-2 border-t border-outline/10 pt-4">
             <div className="flex items-center gap-3">
               <div className="bg-secondaryContainer p-2 rounded-lg text-onSecondaryContainer">
                 <Clock size={20} />
               </div>
               <span className="font-medium">{t.showClock}</span>
             </div>
             <button 
               onClick={handleClockToggle}
               className={`w-12 h-6 rounded-full transition-colors relative ${settings.showClock ? 'bg-primary' : 'bg-surfaceVariant'}`}
             >
               <div className={`absolute top-1 left-1 bg-white w-4 h-4 rounded-full transition-transform shadow-sm ${settings.showClock ? 'translate-x-6' : 'translate-x-0'}`} />
             </button>
          </div>

        </div>
      </div>
    </div>
  );
};
