import React, { useState, useRef, useEffect } from 'react';
import { createGeminiClient, getScheduleContext } from '../services/geminiService';
import { ChatMessage } from '../types';
import { Send, Bot, User, Sparkles, MapPin, ExternalLink } from 'lucide-react';
import { Chat } from '@google/genai';

export const AIChat: React.FC = () => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    { id: '1', role: 'model', text: 'Привет! Я знаю расписание и могу подсказать дорогу. Где вы находитесь?' }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [location, setLocation] = useState<{lat: number, lng: number} | null>(null);
  
  const chatSessionRef = useRef<Chat | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setLocation({
            lat: position.coords.latitude,
            lng: position.coords.longitude
          });
        },
        (error) => {
          console.warn("Geolocation access denied or failed", error);
        }
      );
    }
  }, []);

  const initChat = async () => {
    if (!chatSessionRef.current) {
      const client = createGeminiClient();
      
      // Setup tools config based on whether we have location
      let retrievalConfig = {};
      if (location) {
        retrievalConfig = {
          latLng: {
            latitude: location.lat,
            longitude: location.lng
          }
        };
      }

      chatSessionRef.current = client.chats.create({
        model: 'gemini-2.5-flash', // Required for Maps Grounding
        config: {
          systemInstruction: getScheduleContext(),
          tools: [{ googleMaps: {} }, { googleSearch: {} }],
          toolConfig: location ? {
            retrievalConfig: retrievalConfig
          } : undefined
        }
      });
    }
  };

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      text: input
    };

    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsLoading(true);

    try {
      await initChat();
      if (!chatSessionRef.current) throw new Error("Chat initialization failed");

      const result = await chatSessionRef.current.sendMessage({ message: userMsg.text });
      const text = result.text || "Извините, я не смог найти ответ.";

      // Extract Grounding Metadata
      const groundingChunks = result.candidates?.[0]?.groundingMetadata?.groundingChunks;
      const webLinks: { uri: string; title: string }[] = [];
      const mapLinks: { uri: string; title: string }[] = [];

      if (groundingChunks) {
         groundingChunks.forEach(chunk => {
             if (chunk.web?.uri && chunk.web?.title) {
                 webLinks.push({ uri: chunk.web.uri, title: chunk.web.title });
             }
             if (chunk.maps?.uri && chunk.maps?.title) {
                 mapLinks.push({ uri: chunk.maps.uri, title: chunk.maps.title });
             }
         });
      }

      setMessages(prev => [...prev, {
        id: (Date.now() + 1).toString(),
        role: 'model',
        text: text,
        groundingWeb: webLinks.length > 0 ? webLinks : undefined,
        groundingMaps: mapLinks.length > 0 ? mapLinks : undefined
      }]);

    } catch (error) {
      console.error(error);
      setMessages(prev => [...prev, {
        id: (Date.now() + 1).toString(),
        role: 'model',
        text: "Произошла ошибка. Проверьте соединение.",
        isError: true
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-180px)] bg-surface rounded-[20px] shadow-sm border border-outline/20 overflow-hidden relative">
      <div className="bg-surfaceVariant/50 p-4 border-b border-outline/10 flex items-center gap-3 backdrop-blur-sm">
        <div className="bg-primaryContainer p-2 rounded-full">
            <Sparkles className="w-5 h-5 text-onPrimaryContainer" />
        </div>
        <div>
            <h3 className="font-medium text-onSurface text-sm">ИИ-Помощник</h3>
            <div className="flex items-center gap-1 text-[10px] text-outline">
                {location ? <><MapPin size={10} className="text-primary"/> Геолокация активна</> : 'Геолокация отключена'}
            </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-6">
        {messages.map(msg => (
          <div key={msg.id} className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
            <div className={`
              max-w-[85%] rounded-[20px] px-5 py-3 text-sm leading-relaxed shadow-sm
              ${msg.role === 'user' 
                ? 'bg-primary text-onPrimary rounded-br-none' 
                : 'bg-surfaceVariant text-onSurfaceVariant rounded-bl-none'
              }
              ${msg.isError ? 'bg-errorContainer text-onErrorContainer' : ''}
            `}>
              {msg.text}
            </div>
            
            {/* Grounding Chips */}
            {(msg.groundingMaps || msg.groundingWeb) && (
                <div className="flex flex-wrap gap-2 mt-2 max-w-[90%]">
                    {msg.groundingMaps?.map((map, i) => (
                        <a 
                            key={`map-${i}`}
                            href={map.uri}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-2 bg-tertiaryContainer text-onTertiaryContainer text-xs px-3 py-1.5 rounded-pill hover:shadow-md transition-shadow"
                        >
                            <MapPin size={12} />
                            {map.title}
                        </a>
                    ))}
                     {msg.groundingWeb?.map((web, i) => (
                        <a 
                            key={`web-${i}`}
                            href={web.uri}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-2 bg-secondaryContainer text-onSecondaryContainer text-xs px-3 py-1.5 rounded-pill hover:shadow-md transition-shadow"
                        >
                            <ExternalLink size={12} />
                            {web.title}
                        </a>
                    ))}
                </div>
            )}
            
            <div className="text-[10px] text-outline mt-1 px-1">
                 {msg.role === 'user' ? 'Вы' : 'Gemini 2.5'}
            </div>
          </div>
        ))}
        {isLoading && (
          <div className="flex justify-start">
             <div className="bg-surfaceVariant text-onSurfaceVariant rounded-[20px] rounded-bl-none px-5 py-3 text-sm animate-pulse">
              ...
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="p-4 bg-surfaceVariant/30 backdrop-blur-md">
        <div className="flex gap-2 relative">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            placeholder="Как доехать до парка?"
            className="flex-1 pl-4 pr-4 py-3 bg-surface border-none rounded-full focus:outline-none focus:ring-2 focus:ring-primary/50 text-onSurface placeholder:text-outline/50 shadow-sm"
            disabled={isLoading}
          />
          <button
            onClick={handleSend}
            disabled={isLoading || !input.trim()}
            className="bg-primary text-onPrimary w-12 h-12 rounded-full flex items-center justify-center hover:bg-primary/90 disabled:opacity-50 transition-all shadow-md active:scale-95"
          >
            <Send size={20} />
          </button>
        </div>
      </div>
    </div>
  );
};