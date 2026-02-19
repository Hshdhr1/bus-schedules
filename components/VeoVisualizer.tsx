import React, { useState } from 'react';
import { createGeminiClient } from '../services/geminiService';
import { Video, Loader2, Key } from 'lucide-react';

export const VeoVisualizer: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [videoUri, setVideoUri] = useState<string | null>(null);
  const [prompt, setPrompt] = useState('Вид из окна маршрутки, едущей через русский осенний лес, дорога, деревья, реалистично, 4k');
  const [status, setStatus] = useState('');

  const handleGenerate = async () => {
    setLoading(true);
    setStatus('Проверка ключа...');
    setVideoUri(null);

    try {
      // @ts-ignore
      if (window.aistudio && window.aistudio.hasSelectedApiKey) {
          // @ts-ignore
        const hasKey = await window.aistudio.hasSelectedApiKey();
        if (!hasKey) {
            // @ts-ignore
          await window.aistudio.openSelectKey();
        }
      }

      setStatus('Инициализация Veo...');
      // Re-initialize client to pick up potential new key
      const client = createGeminiClient();
      
      setStatus('Генерация видео (это может занять пару минут)...');
      
      let operation = await client.models.generateVideos({
        model: 'veo-3.1-fast-generate-preview',
        prompt: prompt,
        config: {
          numberOfVideos: 1,
          resolution: '1080p',
          aspectRatio: '16:9'
        }
      });

      while (!operation.done) {
        await new Promise(resolve => setTimeout(resolve, 5000));
        operation = await client.operations.getVideosOperation({ operation: operation });
        setStatus('Отрисовка кадров...');
      }

      const videoUrl = operation.response?.generatedVideos?.[0]?.video?.uri;
      if (videoUrl) {
         setVideoUri(`${videoUrl}&key=${process.env.API_KEY}`);
         setStatus('Готово!');
      } else {
        setStatus('Ошибка: Видео не получено');
      }

    } catch (error: any) {
      console.error(error);
      if (error.message?.includes("Requested entity was not found")) {
         // @ts-ignore
         if (window.aistudio) await window.aistudio.openSelectKey();
         setStatus('Ошибка ключа. Попробуйте снова.');
      } else {
         setStatus(`Ошибка: ${error.message || 'Неизвестная ошибка'}`);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white p-6 rounded-xl shadow-lg border border-slate-200">
      <div className="flex items-center gap-3 mb-6">
        <div className="bg-purple-100 p-2 rounded-lg">
           <Video className="w-6 h-6 text-purple-600" />
        </div>
        <div>
           <h2 className="text-xl font-bold text-slate-800">Визуализация поездки</h2>
           <p className="text-sm text-slate-500">Сгенерировано Veo AI</p>
        </div>
      </div>

      <div className="space-y-4">
        <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Что вы хотите увидеть?</label>
            <textarea 
                value={prompt}
                onChange={e => setPrompt(e.target.value)}
                className="w-full p-3 border border-slate-200 rounded-lg h-24 text-sm focus:ring-2 focus:ring-purple-500/50 outline-none resize-none"
            />
        </div>

        {!loading && !videoUri && (
             <button 
                onClick={handleGenerate}
                className="w-full py-3 bg-purple-600 hover:bg-purple-700 text-white rounded-lg font-medium transition-colors flex items-center justify-center gap-2"
             >
                <Video size={18} />
                Сгенерировать видео
             </button>
        )}

        {loading && (
            <div className="bg-slate-50 rounded-lg p-8 flex flex-col items-center justify-center text-center">
                <Loader2 className="w-8 h-8 text-purple-600 animate-spin mb-3" />
                <p className="text-slate-600 font-medium">{status}</p>
                <p className="text-xs text-slate-400 mt-2">Veo создаёт магию, подождите...</p>
            </div>
        )}

        {videoUri && (
            <div className="rounded-xl overflow-hidden shadow-md bg-black">
                <video controls autoPlay loop className="w-full aspect-video">
                    <source src={videoUri} type="video/mp4" />
                    Ваш браузер не поддерживает видео.
                </video>
                <div className="p-3 bg-slate-900 text-white flex justify-between items-center">
                   <span className="text-xs">Сгенерировано Veo 3.1</span>
                   <button onClick={() => setVideoUri(null)} className="text-xs underline text-slate-300">Сбросить</button>
                </div>
            </div>
        )}
        
        <div className="text-xs text-slate-400 flex items-center gap-1 mt-4">
            <Key size={10} />
            Требуется платный API ключ для генерации видео.
             <a href="https://ai.google.dev/gemini-api/docs/billing" target="_blank" className="underline hover:text-purple-600">Подробнее</a>
        </div>
      </div>
    </div>
  );
};