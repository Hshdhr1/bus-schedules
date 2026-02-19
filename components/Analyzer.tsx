import React, { useState } from 'react';
import { analyzeImage } from '../services/geminiService';
import { Camera, Upload, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';

export const Analyzer: React.FC = () => {
  const [result, setResult] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setLoading(true);
      setError('');
      setResult('');

      try {
        const text = await analyzeImage(file);
        setResult(text);
      } catch (err) {
        setError('Не удалось обработать изображение. Попробуйте еще раз.');
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
  };

  return (
    <div className="bg-white p-6 rounded-xl shadow-lg border border-slate-200">
      <div className="flex items-center gap-3 mb-6">
        <div className="bg-blue-100 p-2 rounded-lg">
           <Camera className="w-6 h-6 text-blue-600" />
        </div>
        <div>
           <h2 className="text-xl font-bold text-slate-800">Сканер расписания</h2>
           <p className="text-sm text-slate-500">Сфотографируйте расписание на остановке</p>
        </div>
      </div>

      <div className="space-y-6">
        <label className="block w-full cursor-pointer group">
           <div className="border-2 border-dashed border-slate-300 rounded-xl p-8 flex flex-col items-center justify-center transition-colors group-hover:border-blue-500 group-hover:bg-blue-50">
               <Upload className="w-10 h-10 text-slate-400 group-hover:text-blue-500 mb-3 transition-colors" />
               <p className="font-medium text-slate-600 group-hover:text-blue-700">Нажмите для загрузки фото</p>
               <p className="text-xs text-slate-400 mt-1">JPG, PNG (макс. 5MB)</p>
           </div>
           <input type="file" className="hidden" accept="image/*" onChange={handleFileChange} />
        </label>

        {loading && (
            <div className="flex items-center justify-center gap-2 text-blue-600 py-4">
                <Loader2 className="animate-spin" />
                <span>Gemini анализирует фото...</span>
            </div>
        )}

        {error && (
            <div className="flex items-center gap-2 bg-red-50 text-red-600 p-4 rounded-lg">
                <AlertCircle size={20} />
                <p>{error}</p>
            </div>
        )}

        {result && (
            <div className="bg-slate-50 rounded-xl p-6 border border-slate-100">
                <div className="flex items-center gap-2 mb-4 text-green-600">
                    <CheckCircle size={20} />
                    <h3 className="font-semibold">Результат анализа</h3>
                </div>
                <div className="prose prose-sm max-w-none text-slate-700 whitespace-pre-wrap font-mono text-sm bg-white p-4 rounded border border-slate-200">
                    {result}
                </div>
            </div>
        )}
      </div>
    </div>
  );
};