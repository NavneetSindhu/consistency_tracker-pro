
import React, { useMemo, useState } from 'react';
import { Habit, ThemeConfig } from '../types';
import { Check } from 'lucide-react';

interface ConsistencyGraphProps {
  habits: Habit[];
  daysInMonth: number;
  viewDate: Date;
  maxScore: number;
  theme: ThemeConfig;
}

const ConsistencyGraph: React.FC<ConsistencyGraphProps> = ({ habits, daysInMonth, viewDate, maxScore, theme }) => {
  const [hoveredDay, setHoveredDay] = useState<number | null>(null);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });

  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);
  const scores = Array.from({ length: maxScore + 1 }, (_, i) => maxScore - i);

  const dailyStats = useMemo(() => {
    return days.map(day => {
      const month = String(viewDate.getMonth() + 1).padStart(2, '0');
      const dayStr = String(day).padStart(2, '0');
      const dateKey = `${viewDate.getFullYear()}-${month}-${dayStr}`;
      
      const completed: string[] = [];
      habits.forEach(habit => {
        if (habit.data[dateKey] === 1) completed.push(habit.name);
      });
      
      return { day, count: completed.length, completed };
    });
  }, [habits, days, viewDate]);

  const cellWidth = 44;
  const cellHeight = 36;
  
  const pathData = useMemo(() => {
    if (habits.length === 0) return "";
    return dailyStats.reduce((acc, stat, i) => {
      const x = (i * cellWidth) + (cellWidth / 2);
      const y = (maxScore - stat.count) * cellHeight + (cellHeight / 2);
      return acc === "" ? `M ${x} ${y}` : `${acc} L ${x} ${y}`;
    }, "");
  }, [dailyStats, maxScore, cellWidth, cellHeight, habits.length]);

  const areaData = useMemo(() => {
    if (habits.length === 0) return "";
    const firstX = cellWidth / 2;
    const lastX = ((dailyStats.length - 1) * cellWidth) + (cellWidth / 2);
    const bottomY = (maxScore + 1) * cellHeight - (cellHeight / 2);
    
    return `${pathData} L ${lastX} ${bottomY} L ${firstX} ${bottomY} Z`;
  }, [pathData, dailyStats, cellWidth, cellHeight, maxScore, habits.length]);

  const handleMouseMove = (e: React.MouseEvent) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setMousePos({ x: e.clientX - rect.left, y: e.clientY - rect.top });
  };

  const hoveredData = hoveredDay ? dailyStats[hoveredDay - 1] : null;

  return (
    <div className="relative min-w-max select-none p-4 pb-12 pt-8 overflow-visible">
      {/* Tooltip Card */}
      {hoveredData && (
        <div 
          className="absolute z-[100] pointer-events-none transition-all duration-200 animate-in fade-in zoom-in-95"
          style={{ 
            left: `${(hoveredDay - 1) * cellWidth + cellWidth + 20}px`,
            top: `${(maxScore - hoveredData.count) * cellHeight - 20}px`
          }}
        >
          <div className="bg-white/80 dark:bg-slate-900/90 backdrop-blur-xl border border-slate-200 dark:border-slate-800 p-4 rounded-2xl shadow-2xl min-w-[160px]">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Day {hoveredDay}</span>
              <span className="bg-emerald-500/10 text-emerald-500 text-[10px] font-black px-2 py-0.5 rounded-full">{hoveredData.count} Done</span>
            </div>
            <div className="space-y-1.5">
              {hoveredData.completed.length > 0 ? (
                hoveredData.completed.map((name, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-500"></div>
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-200 truncate">{name}</span>
                  </div>
                ))
              ) : (
                <p className="text-xs text-slate-400 font-medium italic">No objectives met</p>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="flex" onMouseMove={handleMouseMove}>
        {/* Y Axis Labels */}
        <div className="flex flex-col w-10">
          {scores.map(s => (
            <div key={s} className="h-[36px] flex items-center justify-end pr-3 text-[9px] font-black text-slate-300 dark:text-slate-600">
              {s}
            </div>
          ))}
        </div>

        {/* Grid and SVG Overlay */}
        <div className="relative flex-1">
          <div className="flex flex-col border-t border-slate-100 dark:border-slate-800" style={{ width: daysInMonth * cellWidth }}>
            {scores.map(s => (
              <div key={s} className="flex h-[36px]">
                {days.map(d => (
                  <div 
                    key={d} 
                    className="flex-1 border-b border-slate-50 dark:border-slate-800/50 flex items-center justify-center relative group"
                    onMouseEnter={() => setHoveredDay(d)}
                    onMouseLeave={() => setHoveredDay(null)}
                  >
                  </div>
                ))}
              </div>
            ))}
          </div>

          <svg 
            className="absolute inset-0 pointer-events-none z-10 overflow-visible"
            width={daysInMonth * cellWidth}
            height={scores.length * cellHeight}
            viewBox={`0 0 ${daysInMonth * cellWidth} ${scores.length * cellHeight}`}
          >
            <defs>
              <linearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={theme.primary} stopOpacity="0.15" />
                <stop offset="100%" stopColor={theme.primary} stopOpacity="0" />
              </linearGradient>
            </defs>

            <path 
              d={areaData}
              fill="url(#areaGradient)"
              className="transition-all duration-700"
            />

            <path 
              d={pathData}
              fill="none"
              stroke={theme.primary}
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="opacity-90 transition-all duration-700"
            />
            
            {dailyStats.map((stat, i) => (
              <g key={i}>
                <circle 
                    cx={(i * cellWidth) + (cellWidth / 2)}
                    cy={(maxScore - stat.count) * cellHeight + (cellHeight / 2)}
                    r={hoveredDay === (i + 1) ? "7" : "4.5"}
                    fill={hoveredDay === (i + 1) ? theme.primary : "white"}
                    stroke={theme.primary}
                    className="transition-all duration-200 shadow-lg"
                    strokeWidth="2.5"
                />
              </g>
            ))}
          </svg>

          <div className="flex h-10 pt-4" style={{ width: daysInMonth * cellWidth }}>
            {days.map(d => (
              <div key={d} className={`flex-1 flex items-center justify-center text-[9px] font-black transition-colors ${hoveredDay === d ? 'text-indigo-500' : 'text-slate-300 dark:text-slate-600'}`}>
                {d}
              </div>
            ))}
          </div>
        </div>
      </div>
      
      <div className="absolute -left-14 top-1/2 -rotate-90 text-[8px] uppercase tracking-[0.4em] font-black text-slate-200 dark:text-slate-700 whitespace-nowrap">
        Consistency Curve
      </div>
    </div>
  );
};

export default ConsistencyGraph;
