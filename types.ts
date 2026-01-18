// Simplified FTB Quest Types
export interface QuestRaw {
  id: string;
  x?: number;
  y?: number;
  title?: string;
  subtitle?: string;
  description?: string[];
  icon?: string | any;
  dependencies?: string[];
  tasks?: any[];
  rewards?: any[];
  [key: string]: any; // Catch-all for other SNBT props
}

export interface Quest extends QuestRaw {
  x: number;
  y: number;
}

export interface Chapter {
  id: string;
  title: string;
  quests: Quest[];
  groups?: any[];
  filename?: string; // For export
}

export enum ToolType {
  SELECT = 'SELECT',
  MOVE = 'MOVE',
}

export type ViewMode = 'EDITOR' | 'CONVERTER';

export type Language = 'en' | 'zh';
