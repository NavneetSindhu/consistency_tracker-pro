
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Plus, ChevronLeft, ChevronRight, Settings, RotateCcw, Palette, Sun, Moon, BarChart3, Calendar, Target, X as CloseIcon, FileJson, Link, CheckCircle2, AlertCircle } from 'lucide-react';
import { Habit, ThemeConfig, AppData } from './types';
import HabitGrid from './components/HabitGrid';
import ConsistencyGraph from './components/ConsistencyGraph';

const DEFAULT_THEME: ThemeConfig = {
  primary: '#6366f1',
  success: '#10b981',
  failure: '#f43f5e',
  empty: '#000000',
};

const THEME_PRESETS: { name: string; theme: ThemeConfig }[] = [
  { name: 'Classic', theme: DEFAULT_THEME },
  {
    name: 'Midnight',
    theme: {
      primary: '#a855f7',
      success: '#38bdf8',
      failure: '#f472b6',
      empty: '#1e293b'
    }
  },
  {
    name: 'Solar',
    theme: {
      primary: '#f97316',
      success: '#fbbf24',
      failure: '#dc2626',
      empty: '#18181b'
    }
  },
  {
    name: 'Forest',
    theme: {
      primary: '#059669',
      success: '#84cc16',
      failure: '#b91c1c',
      empty: '#0c0a09'
    }
  }
];

const App: React.FC = () => {
  // Core State
  const [habits, setHabits] = useState<Habit[]>([]);
  const [theme, setTheme] = useState<ThemeConfig>(DEFAULT_THEME);
  const [darkMode, setDarkMode] = useState(false);
  const [viewDate, setViewDate] = useState(() => new Date());
  
  // UI State
  const [showAddModal, setShowAddModal] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [newHabitName, setNewHabitName] = useState('');
  
  // File System State
  const [fileHandle, setFileHandle] = useState<FileSystemFileHandle | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Initial Load from LocalStorage (Fallback)
  useEffect(() => {
    const savedHabits = localStorage.getItem('consistency-habits');
    const savedTheme = localStorage.getItem('consistency-theme');
    const savedDark = localStorage.getItem('consistency-dark');
    
    if (savedHabits) setHabits(JSON.parse(savedHabits));
    else setHabits([
      { id: '1', name: 'Deep Work Session', data: {} },
      { id: '2', name: 'Hydration 2L+', data: {} },
      { id: '3', name: 'Exercise', data: {} }
    ]);

    if (savedTheme) setTheme(JSON.parse(savedTheme));
    if (savedDark) setDarkMode(savedDark === 'true');
  }, []);

  // Update Theme/Mode Class
  useEffect(() => {
    if (darkMode) document.documentElement.classList.add('dark');
    else document.documentElement.classList.remove('dark');
  }, [darkMode]);

  // Handle File Persistence
  const saveToFile = useCallback(async (currentHabits: Habit[], currentTheme: ThemeConfig, currentDark: boolean) => {
    if (!fileHandle) {
      // Regular LocalStorage persistence as fallback
      localStorage.setItem('consistency-habits', JSON.stringify(currentHabits));
      localStorage.setItem('consistency-theme', JSON.stringify(currentTheme));
      localStorage.setItem('consistency-dark', String(currentDark));
      return;
    }

    try {
      setIsSaving(true);
      const writable = await fileHandle.createWritable();
      const content: AppData = {
        habits: currentHabits,
        theme: currentTheme,
        darkMode: currentDark
      };
      await writable.write(JSON.stringify(content, null, 2));
      await writable.close();
    } catch (error) {
      console.error('Failed to save to file:', error);
    } finally {
      setIsSaving(false);
    }
  }, [fileHandle]);

  // Trigger save on state changes
  useEffect(() => {
    const timer = setTimeout(() => {
      saveToFile(habits, theme, darkMode);
    }, 500); // Debounce saves
    return () => clearTimeout(timer);
  }, [habits, theme, darkMode, saveToFile]);

  const connectFile = async () => {
    try {
      // Suggest a filename
      // Fix: Cast window to any to access showSaveFilePicker as it is part of the experimental File System Access API
      const handle = await (window as any).showSaveFilePicker({
        suggestedName: 'consistency-data.json',
        types: [{
          description: 'JSON Files',
          accept: { 'application/json': ['.json'] },
        }],
      });

      // Try reading existing content if any
      const file = await handle.getFile();
      if (file.size > 0) {
        const text = await file.text();
        const data: AppData = JSON.parse(text);
        setHabits(data.habits);
        setTheme(data.theme);
        setDarkMode(data.darkMode);
      }
      
      setFileHandle(handle);
    } catch (err) {
      console.error('File selection cancelled or failed', err);
    }
  };

  const daysInMonth = useMemo(() => {
    return new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 0).getDate();
  }, [viewDate]);

  const stats = useMemo(() => {
    if (habits.length === 0) return { avgStreak: 0, successRate: 0, activeTrace: 0, missedDays: 0 };
    let totalChecks = 0, totalCrosses = 0, totalStreaks = 0;
    const year = viewDate.getFullYear();
    const month = String(viewDate.getMonth() + 1).padStart(2, '0');
    const today = new Date();
    const isCurrentMonth = today.getFullYear() === year && today.getMonth() === viewDate.getMonth();
    const lastCheckDay = isCurrentMonth ? today.getDate() : daysInMonth;

    habits.forEach(habit => {
      let currentHabitStreak = 0;
      for (let d = 1; d <= daysInMonth; d++) {
        const dateKey = `${year}-${month}-${String(d).padStart(2, '0')}`;
        if (habit.data[dateKey] === 1) totalChecks++;
        if (habit.data[dateKey] === -1) totalCrosses++;
      }
      for (let d = lastCheckDay; d >= 1; d--) {
        const dateKey = `${year}-${month}-${String(d).padStart(2, '0')}`;
        const status = habit.data[dateKey];
        if (status === 1) currentHabitStreak++;
        else if (status === -1) break;
        else if (status === 0 || status === undefined) { if (d < lastCheckDay) break; }
      }
      totalStreaks += currentHabitStreak;
    });

    const possibleSlots = habits.length * daysInMonth;
    const successRate = totalChecks === 0 && totalCrosses === 0 ? 0 : Math.round((totalChecks / possibleSlots) * 100);
    const avgStreak = Math.round(totalStreaks / habits.length);
    return { avgStreak, successRate, activeTrace: habits.length, missedDays: totalCrosses };
  }, [habits, viewDate, daysInMonth]);

  const toggleStatus = (habitId: string, day: number, type: 'check' | 'cross') => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const checkDate = new Date(viewDate.getFullYear(), viewDate.getMonth(), day);
    checkDate.setHours(0, 0, 0, 0);
    if (checkDate.getTime() !== today.getTime()) return;

    const month = String(viewDate.getMonth() + 1).padStart(2, '0');
    const dayStr = String(day).padStart(2, '0');
    const dateKey = `${viewDate.getFullYear()}-${month}-${dayStr}`;
    
    setHabits(prev => prev.map(habit => {
      if (habit.id !== habitId) return habit;
      const currentVal = habit.data[dateKey] || 0;
      let newVal = 0;
      if (type === 'check') newVal = currentVal === 1 ? 0 : 1;
      else newVal = currentVal === -1 ? 0 : -1;
      return { ...habit, data: { ...habit.data, [dateKey]: newVal } };
    }));
  };

  const addHabit = () => {
    if (!newHabitName.trim()) return;
    const newHabit: Habit = { id: Date.now().toString(), name: newHabitName, data: {} };
    setHabits([...habits, newHabit]);
    setNewHabitName('');
    setShowAddModal(false);
  };

  const deleteHabit = (id: string) => setHabits(prev => prev.filter(h => h.id !== id));
  const reorderHabits = (newHabits: Habit[]) => setHabits(newHabits);
  const changeMonth = (offset: number) => {
    setViewDate(prev => {
      const nextDate = new Date(prev);
      nextDate.setMonth(prev.getMonth() + offset);
      nextDate.setDate(1);
      return nextDate;
    });
  };

  const monthName = new Intl.DateTimeFormat('en-US', { month: 'short', year: 'numeric' }).format(viewDate);

  return (
    <div className="min-h-screen pb-32 transition-colors duration-300 dark:bg-slate-950 dark:text-slate-100 bg-[#f8fafc]">
      <div className="hidden lg:block fixed inset-0 pointer-events-none opacity-[0.03] dark:opacity-[0.05] grid-mesh z-0"></div>

      <div className="max-w-5xl mx-auto relative min-h-screen px-4 md:px-8 z-10">
        <header className="pt-8 pb-6 flex items-center justify-between">
          <div className="flex flex-col">
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              Consistency
            </h1>
            <p className="text-[10px] md:text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-widest">
              Physical Grid Tracker
            </p>
          </div>
          <div className="flex items-center gap-2 md:gap-4">
            <button 
              onClick={() => setDarkMode(!darkMode)}
              className="p-2.5 rounded-full border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm active:scale-90 transition-all hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              {darkMode ? <Sun size={18} className="text-yellow-400" /> : <Moon size={18} className="text-slate-600" />}
            </button>
            <button 
              onClick={() => setShowSettings(true)}
              className="p-2.5 rounded-full border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm active:scale-90 transition-all hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <Settings size={18} className="text-slate-500" />
            </button>
          </div>
        </header>

        <div className="space-y-6 md:space-y-10">
          <div className="flex flex-col md:flex-row gap-4 items-stretch md:items-center justify-between">
            <div className="flex-1 max-w-sm flex items-center justify-between bg-white dark:bg-slate-900 p-2 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
              <button onClick={() => changeMonth(-1)} className="p-2 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-xl transition-colors text-slate-400">
                <ChevronLeft size={20} />
              </button>
              <div className="flex items-center gap-2">
                <Calendar size={14} className="text-indigo-500" />
                <span className="text-sm font-bold uppercase tracking-widest text-slate-800 dark:text-white">{monthName}</span>
              </div>
              <button onClick={() => changeMonth(1)} className="p-2 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-xl transition-colors text-slate-400">
                <ChevronRight size={20} />
              </button>
            </div>
            
            {fileHandle && (
              <div className="flex items-center gap-2 px-4 py-2 bg-emerald-500/10 border border-emerald-500/20 rounded-xl">
                 {isSaving ? (
                   <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
                 ) : (
                   <CheckCircle2 size={14} className="text-emerald-500" />
                 )}
                 <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider truncate max-w-[120px]">
                   {isSaving ? 'Saving to file...' : `Sync: ${fileHandle.name}`}
                 </span>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-indigo-500 rounded-3xl p-5 md:p-6 text-white shadow-xl shadow-indigo-500/10 transition-transform hover:scale-[1.02]">
                  <p className="text-[9px] md:text-[10px] font-black uppercase tracking-widest opacity-70 mb-1">Avg. Streak</p>
                  <p className="text-2xl md:text-3xl font-black">{stats.avgStreak} Days</p>
              </div>
              <div className="bg-emerald-500 rounded-3xl p-5 md:p-6 text-white shadow-xl shadow-emerald-500/10 transition-transform hover:scale-[1.02]">
                  <p className="text-[9px] md:text-[10px] font-black uppercase tracking-widest opacity-70 mb-1">Success Rate</p>
                  <p className="text-2xl md:text-3xl font-black">{stats.successRate}%</p>
              </div>
              <div className="bg-amber-500 rounded-3xl p-5 md:p-6 text-white shadow-xl shadow-amber-500/10 transition-transform hover:scale-[1.02]">
                  <p className="text-[9px] md:text-[10px] font-black uppercase tracking-widest opacity-70 mb-1">Active Trace</p>
                  <p className="text-2xl md:text-3xl font-black">{stats.activeTrace}</p>
              </div>
              <div className="bg-rose-500 rounded-3xl p-5 md:p-6 text-white shadow-xl shadow-rose-500/10 transition-transform hover:scale-[1.02]">
                  <p className="text-[9px] md:text-[10px] font-black uppercase tracking-widest opacity-70 mb-1">Missed Days</p>
                  <p className="text-2xl md:text-3xl font-black">{stats.missedDays}</p>
              </div>
          </div>

          <section>
              <div className="flex items-center justify-between mb-4">
                  <h2 className="text-xs md:text-sm font-black uppercase tracking-widest text-slate-400 dark:text-slate-600 flex items-center gap-2">
                      <Calendar size={14} /> Daily Persistence
                  </h2>
              </div>
              <div className="bg-white dark:bg-slate-900 rounded-[2rem] md:rounded-[2.5rem] border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm shadow-slate-200/50">
                  <HabitGrid 
                    habits={habits} 
                    daysInMonth={daysInMonth} 
                    viewDate={viewDate}
                    onToggle={toggleStatus}
                    onDelete={deleteHabit}
                    onReorder={reorderHabits}
                    theme={theme}
                  />
              </div>
          </section>

          <section className="pb-10">
              <div className="flex items-center justify-between mb-4">
                  <h2 className="text-xs md:text-sm font-black uppercase tracking-widest text-slate-400 dark:text-slate-600 flex items-center gap-2">
                      <BarChart3 size={14} /> Collective Momentum
                  </h2>
              </div>
              <div className="bg-white dark:bg-slate-900 rounded-[2rem] md:rounded-[2.5rem] border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
                  <div className="overflow-x-auto hide-scrollbar">
                      <ConsistencyGraph 
                        habits={habits} 
                        daysInMonth={daysInMonth} 
                        viewDate={viewDate}
                        maxScore={Math.max(5, habits.length)}
                        theme={theme}
                      />
                  </div>
              </div>
          </section>
        </div>

        <button 
          onClick={() => setShowAddModal(true)}
          style={{ backgroundColor: theme.primary }}
          className="fixed bottom-8 md:bottom-12 left-1/2 -translate-x-1/2 flex items-center gap-3 px-6 py-4 md:px-8 md:py-5 rounded-full text-white shadow-2xl shadow-indigo-500/40 hover:scale-105 hover:brightness-110 active:scale-95 transition-all z-40 font-bold border-4 border-white dark:border-slate-950"
        >
          <Plus size={22} strokeWidth={3} />
          <span className="hidden md:inline">Add New Objective</span>
          <span className="md:hidden">New Habit</span>
        </button>

        {showAddModal && (
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center z-[100] p-4" onClick={() => setShowAddModal(false)}>
            <div className="bg-white dark:bg-slate-900 rounded-[2rem] w-full max-w-sm p-6 shadow-2xl animate-in fade-in zoom-in-95 duration-200 relative" onClick={(e) => e.stopPropagation()}>
              <div className="flex justify-between items-start mb-6">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-indigo-500/10 flex items-center justify-center text-indigo-500"><Target size={20} /></div>
                  <div>
                    <h3 className="text-lg font-extrabold dark:text-white leading-tight">New Objective</h3>
                    <p className="text-[10px] text-slate-400 font-medium uppercase tracking-wider">Define consistency</p>
                  </div>
                </div>
                <button onClick={() => setShowAddModal(false)} className="p-2 text-slate-300 hover:text-slate-500 transition-colors bg-slate-50 dark:bg-slate-800 rounded-xl"><CloseIcon size={18} /></button>
              </div>
              <input 
                autoFocus type="text" placeholder="Morning Meditation..." 
                className="w-full px-5 py-4 rounded-xl border-2 border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 focus:border-indigo-500 outline-none transition-all mb-6 dark:text-white font-semibold text-sm"
                value={newHabitName} onChange={(e) => setNewHabitName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addHabit()}
              />
              <div className="flex gap-3">
                <button onClick={() => setShowAddModal(false)} className="flex-1 px-4 py-3.5 rounded-xl font-bold text-slate-400 dark:text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors text-sm">Cancel</button>
                <button onClick={addHabit} style={{ backgroundColor: theme.primary }} className="flex-1 px-4 py-3.5 rounded-xl font-bold text-white shadow-lg active:scale-95 transition-all text-sm">Begin Trace</button>
              </div>
            </div>
          </div>
        )}

        {showSettings && (
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center z-[100] p-4" onClick={() => setShowSettings(false)}>
            <div className="bg-white dark:bg-slate-900 rounded-[2rem] w-full max-w-sm p-6 shadow-2xl animate-in fade-in zoom-in-95 duration-200 relative max-h-[90vh] overflow-y-auto hide-scrollbar" onClick={(e) => e.stopPropagation()}>
              <div className="flex justify-between items-center mb-6">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-amber-500/10 flex items-center justify-center text-amber-500"><Palette size={20} /></div>
                    <div>
                        <h3 className="text-lg font-extrabold dark:text-white leading-tight">Interface</h3>
                        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-0.5">Palette</p>
                    </div>
                </div>
                <div className="flex items-center gap-2">
                  <button onClick={() => setTheme(DEFAULT_THEME)} title="Reset to Default" className="p-2 rounded-xl bg-slate-50 dark:bg-slate-800 text-slate-400 hover:text-indigo-500 transition-colors"><RotateCcw size={18} /></button>
                  <button onClick={() => setShowSettings(false)} className="p-2 text-slate-300 hover:text-slate-500 transition-colors bg-slate-50 dark:bg-slate-800 rounded-xl"><CloseIcon size={18} /></button>
                </div>
              </div>

              {/* Data Sync Section */}
              <div className="mb-8 p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-2 mb-3">
                  <FileJson size={16} className="text-indigo-500" />
                  <h4 className="text-[10px] font-black text-slate-600 dark:text-slate-300 uppercase tracking-[0.1em]">Local File Sync</h4>
                </div>
                
                {fileHandle ? (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-emerald-500 flex items-center gap-1.5">
                        <CheckCircle2 size={12} /> Connected
                      </span>
                      <button onClick={() => setFileHandle(null)} className="text-[10px] font-black text-slate-400 hover:text-rose-500 uppercase">Disconnect</button>
                    </div>
                    <p className="text-[10px] font-medium text-slate-500 dark:text-slate-400 truncate bg-white dark:bg-slate-900 p-2 rounded-lg border border-slate-100 dark:border-slate-800">
                      {fileHandle.name}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <p className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
                      Save data directly to a JSON file on your machine for permanent storage.
                    </p>
                    <button 
                      onClick={connectFile}
                      className="w-full flex items-center justify-center gap-2 py-3 bg-indigo-500 text-white rounded-xl text-xs font-bold shadow-lg shadow-indigo-500/20 active:scale-95 transition-all"
                    >
                      <Link size={14} /> Link Local File
                    </button>
                  </div>
                )}
              </div>

              <div className="mb-6">
                <h4 className="text-[9px] font-black text-slate-400 dark:text-slate-600 uppercase tracking-widest mb-3">Presets</h4>
                <div className="grid grid-cols-4 gap-2">
                  {THEME_PRESETS.map((p) => (
                    <button
                      key={p.name} onClick={() => setTheme(p.theme)}
                      className={`p-2.5 rounded-xl border-2 transition-all flex flex-col items-center gap-1.5 group ${theme.primary === p.theme.primary ? 'border-indigo-500/50 bg-indigo-50/30 dark:bg-indigo-900/10' : 'border-slate-50 dark:border-slate-800 hover:border-slate-200'}`}
                    >
                      <div className="w-6 h-6 rounded-full ring-2 ring-white dark:ring-slate-900 shadow-sm" style={{ backgroundColor: p.theme.primary }}></div>
                      <span className="text-[8px] font-bold text-slate-400 group-hover:text-slate-700 dark:group-hover:text-slate-200 truncate w-full text-center">{p.name}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2 mb-6">
                <h4 className="text-[9px] font-black text-slate-400 dark:text-slate-600 uppercase tracking-widest mb-2">Custom</h4>
                {[
                  { label: 'Primary', key: 'primary' },
                  { label: 'Success', key: 'success' },
                  { label: 'Failure', key: 'failure' },
                  { label: 'Accent', key: 'empty' },
                ].map((item) => (
                  <div key={item.key} className="flex items-center justify-between bg-slate-50/50 dark:bg-slate-800/30 px-3 py-2 rounded-xl border border-slate-100 dark:border-slate-800">
                    <label className="text-xs font-bold text-slate-500 dark:text-slate-400">{item.label}</label>
                    <input 
                      type="color" value={(theme as any)[item.key]}
                      onChange={(e) => setTheme({ ...theme, [item.key]: e.target.value })}
                      className="w-7 h-7 rounded-lg cursor-pointer border border-white dark:border-slate-700 bg-transparent overflow-hidden"
                    />
                  </div>
                ))}
              </div>
              <button onClick={() => setShowSettings(false)} style={{ backgroundColor: theme.primary }} className="w-full py-3.5 rounded-xl font-bold text-white shadow-lg active:scale-95 transition-all text-sm">Apply Changes</button>
            </div>
          </div>
        )}
      </div>
      <footer className="text-center text-slate-300 dark:text-slate-800 text-[10px] font-black uppercase tracking-[0.4em] py-16">Precision Continuity Tracking • 2025</footer>
    </div>
  );
};

export default App;
