import { GoogleGenAI } from "@google/genai";
import { ROUTES } from "../constants";

export const createGeminiClient = () => {
  return new GoogleGenAI({ apiKey: process.env.API_KEY });
};

export const getScheduleContext = () => {
  let context = "Ты помощник по расписанию маршруток в Козельском районе.\nВот актуальное расписание:\n\n";
  ROUTES.forEach(route => {
    context += `Маршрут: ${route.name} (${route.from} - ${route.to})\n`;
    context += `Время отправления: ${route.schedule.map(s => s.time + (s.note ? ` (${s.note})` : '')).join(', ')}\n\n`;
  });
  context += "Сегодняшняя дата: " + new Date().toLocaleString('ru-RU') + "\n";
  context += "Если пользователь спрашивает про места, остановки или как добраться, используй Google Maps grounding.\n";
  context += "Твоя цель - помочь найти автобус и дорогу. Отвечай кратко.";
  return context;
};

export const analyzeImage = async (file: File): Promise<string> => {
  const ai = createGeminiClient();

  const base64Data = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

  const base64String = base64Data.split(',')[1];

  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: {
      parts: [
        {
          inlineData: {
            mimeType: file.type,
            data: base64String
          }
        },
        {
          text: "Проанализируй это фото расписания. Распознай текст и выведи расписание автобусов в читаемом виде."
        }
      ]
    }
  });

  return response.text || "Не удалось распознать текст.";
};