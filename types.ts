
export interface Habit {
  id: string;
  name: string;
  // Map of date string (YYYY-MM-DD) to status: 1 for checked, -1 for crossed, 0 for empty
  data: Record<string, number>;
}

export interface ThemeConfig {
  primary: string;
  success: string;
  failure: string;
  empty: string;
}

export interface AppData {
  habits: Habit[];
  theme: ThemeConfig;
  darkMode: boolean;
}
