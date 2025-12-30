
import React, { useState, useEffect, useRef } from 'react';
import { Habit, ThemeConfig } from '../types';
import { Check, X, Trash2, GripVertical, Lock } from 'lucide-react';

interface HabitGridProps {
  habits: Habit[];
  daysInMonth: number;
  viewDate: Date;
  onToggle: (habitId: string, day: number, type: 'check' | 'cross') => void;
  onDelete: (id: string) => void;
  onReorder: (newHabits: Habit[]) => void;
  theme: ThemeConfig;
}

const HabitGrid: React.FC<HabitGridProps> = ({ habits, daysInMonth, viewDate, onToggle, onDelete, onReorder, theme }) => {
  const [draggedIdx, setDraggedIdx] = useState<number | null>(null);
  const [dragOverIdx, setDragOverIdx] = useState<number | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // Width constants to ensure sticky offsets match
  const nameWidthClass = "w-40 md:w-48";
  const iconWidthClass = "w-10";
  const iconStickyOffset = "left-40 md:left-48";
  const cellWidth = 40; 

  // Helper to check if a specific day is today
  const isDayToday = (day: number) => {
    return today.getDate() === day && 
           today.getMonth() === viewDate.getMonth() && 
           today.getFullYear() === viewDate.getFullYear();
  };

  // Auto-scroll logic: scroll to today if current month, else reset to start
  useEffect(() => {
    if (scrollContainerRef.current) {
      const isCurrentMonth = today.getFullYear() === viewDate.getFullYear() && today.getMonth() === viewDate.getMonth();
      if (isCurrentMonth) {
        const currentDay = today.getDate();
        // Offset scrolling slightly to center the current day or provide context
        const scrollAmount = Math.max(0, (currentDay - 1) * cellWidth);
        scrollContainerRef.current.scrollTo({
          left: scrollAmount,
          behavior: 'smooth'
        });
      } else {
        // Reset scroll state to the beginning for other months
        scrollContainerRef.current.scrollTo({
          left: 0,
          behavior: 'smooth'
        });
      }
    }
  }, [viewDate]);

  const handleDragStart = (e: React.DragEvent, index: number) => {
    const target = e.target as HTMLElement;
    if (target.closest('.delete-habit-btn')) {
      e.preventDefault();
      return;
    }
    setDraggedIdx(index);
    e.dataTransfer.effectAllowed = "move";
    const img = new Image();
    img.src = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
    e.dataTransfer.setDragImage(img, 0, 0);
  };

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    if (draggedIdx === null) return;
    setDragOverIdx(index);
  };

  const handleDragEnd = () => {
    if (draggedIdx !== null && dragOverIdx !== null && draggedIdx !== dragOverIdx) {
      const newHabits = [...habits];
      const [reorderedItem] = newHabits.splice(draggedIdx, 1);
      newHabits.splice(dragOverIdx, 0, reorderedItem);
      onReorder(newHabits);
    }
    setDraggedIdx(null);
    setDragOverIdx(null);
  };

  return (
    <div ref={scrollContainerRef} className="overflow-x-auto hide-scrollbar cursor-grab active:cursor-grabbing">
      <div className="min-w-max border-collapse select-none">
        {/* Header Row */}
        <div className="flex border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/50">
          <div className={`${nameWidthClass} p-4 font-black text-slate-400 dark:text-slate-600 text-[10px] uppercase tracking-widest border-r border-slate-100 dark:border-slate-800 sticky left-0 bg-slate-50 dark:bg-slate-900 z-40 flex items-center justify-between`}>
            <div className="w-5"></div>
            <span>Objective</span>
          </div>
          
          <div className={`${iconWidthClass} flex-shrink-0 border-r border-slate-100 dark:border-slate-800 sticky ${iconStickyOffset} bg-slate-50 dark:bg-slate-900 z-40 shadow-[4px_0_8px_-4px_rgba(0,0,0,0.05)]`}></div>
          
          {days.map(day => {
            const activeToday = isDayToday(day);
            return (
              <div key={day} className={`w-10 h-10 flex-shrink-0 flex items-center justify-center text-[10px] font-black border-r border-slate-100 dark:border-slate-800 last:border-r-0 ${activeToday ? 'text-indigo-500 bg-indigo-500/10' : 'text-slate-400 dark:text-slate-500 opacity-60'}`}>
                {day}
              </div>
            );
          })}
        </div>

        {/* Habit Rows */}
        {habits.map((habit, idx) => {
          const isDragging = draggedIdx === idx;
          const isOver = dragOverIdx === idx && draggedIdx !== idx;

          return (
            <div 
              key={habit.id} 
              draggable
              onDragStart={(e) => handleDragStart(e, idx)}
              onDragOver={(e) => handleDragOver(e, idx)}
              onDragEnd={handleDragEnd}
              className={`group border-b border-slate-100 dark:border-slate-800 last:border-b-0 transition-all duration-200 
                ${isDragging ? 'opacity-30 bg-indigo-50 dark:bg-indigo-950/20 grayscale scale-[0.98]' : ''} 
                ${isOver ? 'bg-indigo-50/50 dark:bg-indigo-900/10 border-t-2 border-indigo-500/30' : ''}`}
            >
              <div className="flex">
                {/* 1. Habit Name Column (Sticky) */}
                <div className={`${nameWidthClass} p-4 flex-shrink-0 flex items-center gap-3 border-r border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 sticky left-0 z-40 group-hover:bg-slate-50 dark:group-hover:bg-slate-800 transition-colors`}>
                  <div className="cursor-grab active:cursor-grabbing text-slate-200 dark:text-slate-800 hover:text-slate-400 dark:hover:text-slate-600 transition-colors p-1 -ml-2">
                    <GripVertical size={16} />
                  </div>
                  <div className="flex flex-col gap-0.5 overflow-hidden flex-1">
                    <span className="text-[9px] font-black text-indigo-400 dark:text-indigo-800 leading-none">0{idx + 1}</span>
                    <span className="font-bold text-slate-700 dark:text-slate-200 tracking-tight text-xs md:text-sm truncate">
                      {habit.name}
                    </span>
                  </div>
                  <button 
                    type="button"
                    className="delete-habit-btn relative z-[70] p-2.5 -mr-2 text-slate-300 dark:text-slate-600 hover:text-rose-500 dark:hover:text-rose-400 transition-all rounded-xl hover:bg-rose-50 dark:hover:bg-rose-950/30 active:scale-90 outline-none focus:ring-2 focus:ring-rose-500/20 cursor-pointer pointer-events-auto touch-manipulation"
                    onPointerDown={(e) => e.stopPropagation()}
                    onMouseDown={(e) => e.stopPropagation()}
                    onClick={(e) => {
                      e.stopPropagation();
                      e.preventDefault();
                      if (window.confirm(`Permanently delete "${habit.name}"?`)) {
                        onDelete(habit.id);
                      }
                    }}
                  >
                    <Trash2 size={16} strokeWidth={2.5} className="pointer-events-none" />
                  </button>
                </div>

                {/* 2. Sub-rows Area */}
                <div className="flex-1 flex flex-col">
                  {/* Check Row */}
                  <div className="flex border-b border-slate-50/50 dark:border-slate-800/40">
                    <div className={`${iconWidthClass} h-10 flex-shrink-0 flex items-center justify-center border-r border-slate-100 dark:border-slate-800 bg-emerald-500/5 dark:bg-emerald-500/10 sticky ${iconStickyOffset} z-30 shadow-[4px_0_8px_-4px_rgba(0,0,0,0.1)]`}>
                      <div className="absolute inset-0 bg-white dark:bg-slate-900 -z-10"></div>
                      <Check size={12} strokeWidth={4} style={{ color: theme.success }} />
                    </div>
                    {days.map(day => {
                      const month = String(viewDate.getMonth() + 1).padStart(2, '0');
                      const dayStr = String(day).padStart(2, '0');
                      const dateKey = `${viewDate.getFullYear()}-${month}-${dayStr}`;
                      const isActive = habit.data[dateKey] === 1;
                      const activeToday = isDayToday(day);
                      const isBlocked = !activeToday;
                      
                      return (
                        <div 
                          key={day} 
                          className={`w-10 h-10 flex-shrink-0 flex items-center justify-center border-r border-slate-100 dark:border-slate-800 last:border-r-0 transition-all ${activeToday ? 'bg-emerald-500/5 cursor-pointer active:bg-slate-100 dark:active:bg-slate-800' : 'cursor-not-allowed opacity-40'}`}
                          onClick={() => !isBlocked && onToggle(habit.id, day, 'check')}
                        >
                          <div 
                            className={`w-4 h-4 rounded-[5px] border-2 transition-all duration-300 ${isActive ? 'scale-100 shadow-md shadow-emerald-500/20' : 'scale-90 opacity-20'}`}
                            style={{ 
                              backgroundColor: isActive ? theme.success : 'transparent', 
                              borderColor: isActive ? theme.success : theme.empty 
                            }}
                          >
                            {isActive ? (
                               <Check size={10} className="text-white mx-auto mt-0.5" strokeWidth={5} />
                            ) : null}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Cross Row */}
                  <div className="flex">
                    <div className={`${iconWidthClass} h-10 flex-shrink-0 flex items-center justify-center border-r border-slate-100 dark:border-slate-800 bg-rose-500/5 dark:bg-rose-500/10 sticky ${iconStickyOffset} z-30 shadow-[4px_0_8px_-4px_rgba(0,0,0,0.1)]`}>
                      <div className="absolute inset-0 bg-white dark:bg-slate-900 -z-10"></div>
                      <X size={12} strokeWidth={4} style={{ color: theme.failure }} />
                    </div>
                    {days.map(day => {
                      const month = String(viewDate.getMonth() + 1).padStart(2, '0');
                      const dayStr = String(day).padStart(2, '0');
                      const dateKey = `${viewDate.getFullYear()}-${month}-${dayStr}`;
                      const isActive = habit.data[dateKey] === -1;
                      const activeToday = isDayToday(day);
                      const isBlocked = !activeToday;

                      return (
                        <div 
                          key={day} 
                          className={`w-10 h-10 flex-shrink-0 flex items-center justify-center border-r border-slate-100 dark:border-slate-800 last:border-r-0 transition-all ${activeToday ? 'bg-rose-500/5 cursor-pointer active:bg-slate-100 dark:active:bg-slate-800' : 'cursor-not-allowed opacity-40'}`}
                          onClick={() => !isBlocked && onToggle(habit.id, day, 'cross')}
                        >
                          <div 
                            className={`w-4 h-4 rounded-[5px] border-2 transition-all duration-300 ${isActive ? 'scale-100 shadow-md shadow-rose-500/20' : 'scale-90 opacity-20'}`}
                            style={{ 
                              backgroundColor: isActive ? theme.failure : 'transparent', 
                              borderColor: isActive ? theme.failure : theme.empty 
                            }}
                          >
                            {isActive ? (
                              <X size={10} className="text-white mx-auto mt-0.5" strokeWidth={5} />
                            ) : null}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          );
        })}

        {habits.length === 0 && (
          <div className="p-20 text-center bg-slate-50/30 dark:bg-slate-800/10">
              <p className="text-[10px] font-black text-slate-300 dark:text-slate-700 uppercase tracking-widest">Awaiting Objectives...</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default HabitGrid;
