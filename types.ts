
export interface BusTime {
  time: string; // "HH:MM"
  note?: string; // e.g., "с заездом в Оптину"
}

export interface Route {
  id: string;
  name: string;
  from: string;
  to: string;
  schedule: BusTime[];
  color?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  isError?: boolean;
  groundingWeb?: { uri: string; title: string }[];
  groundingMaps?: { uri: string; title: string }[];
}

export interface GeoStop {
  id: string;
  name: string;
  lat: number;
  lng: number;
  // Approximation: minutes from the start of the route to reach this stop
  offsetFromStart: Record<string, number>; 
}

export enum AppView {
  SCHEDULE = 'SCHEDULE',
  CHAT = 'CHAT',
  MAP = 'MAP'
}

export type Language = 'ru' | 'en';
export type DesignStyle = 'android' | 'ios';

export interface AppSettings {
  language: Language;
  theme: 'light' | 'dark';
  design: DesignStyle;
  showClock: boolean;
}

export interface TripDetails {
  route: Route;
  time: BusTime;
}
