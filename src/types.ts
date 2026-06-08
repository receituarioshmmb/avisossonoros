export interface AudioItem {
  id: string;
  title: string;
  filename: string;
  category: 'geral' | 'alerta' | 'urgencia' | 'equipe' | 'pacientes';
  description: string;
  speechText: string;
  color: string; // Tailwind bg/text variations for aesthetic indicators
  audioData?: string; // Base64 encoded MP3 content for custom uploaded files
}

export type AppMode = 'controller' | 'player';

export interface PlaybackMessage {
  type: 'play' | 'stop' | 'volume' | 'ping' | 'pong';
  audioId?: string;
  title?: string;
  filename?: string;
  speechText?: string;
  volume?: number;
  playChime?: boolean;
  useTts?: boolean;
  audioData?: string; // Base64 encoded MP3 content for custom uploaded files
  timestamp: number;
}

export interface PlaybackHistory {
  id: string;
  title: string;
  timestamp: string;
  status: 'playing' | 'completed' | 'stopped';
  mode: 'file' | 'speech';
}
