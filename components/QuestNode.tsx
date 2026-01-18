import React from 'react';
import { Quest, Language } from '../types';

interface QuestNodeProps {
  quest: Quest;
  selected: boolean;
  onSelect: (id: string) => void;
  onMouseDown: (e: React.MouseEvent, id: string) => void;
  lang?: Language;
}

const QuestNode: React.FC<QuestNodeProps> = ({ quest, selected, onSelect, onMouseDown, lang = 'en' }) => {
  // FTB Quest coordinates are usually grid based or pixel based. 
  // Let's assume standard 1 unit = 32px roughly for display, but typical FTB coordinates can be anything.
  // Usually in FTB Quests, x and y are roughly 1.0 = 1 slot. 
  const SCALE_FACTOR = 48; 
  
  const style: React.CSSProperties = {
    position: 'absolute',
    left: quest.x * SCALE_FACTOR,
    top: quest.y * SCALE_FACTOR,
    width: SCALE_FACTOR * 0.8,
    height: SCALE_FACTOR * 0.8,
    transform: 'translate(-50%, -50%)', // Center anchor
  };

  const getIconLabel = (icon: any) => {
    if (!icon) return null;
    if (typeof icon === 'string') return icon.replace('minecraft:', '');
    if (typeof icon === 'object') {
        // Handle item stack objects e.g. { id: "minecraft:stone", Count: 1b }
        if (icon.id && typeof icon.id === 'string') return icon.id.replace('minecraft:', '');
        if (icon.item && typeof icon.item === 'string') return icon.item.replace('minecraft:', '');
        return '{Item}';
    }
    return String(icon);
  };

  const iconLabel = getIconLabel(quest.icon);
  const noDesc = lang === 'zh' ? '無描述' : 'No description';
  const untitled = lang === 'zh' ? '未命名任務' : 'Untitled Quest';

  return (
    <div
      style={style}
      onMouseDown={(e) => {
        e.stopPropagation();
        onSelect(quest.id);
        onMouseDown(e, quest.id);
      }}
      className={`
        cursor-pointer group flex items-center justify-center rounded-md border-2 transition-all
        ${selected 
            ? 'border-mc-accent bg-mc-accent/20 shadow-[0_0_15px_rgba(59,130,246,0.5)] scale-110 z-10' 
            : 'border-mc-border bg-mc-panel hover:border-gray-400 z-0'
        }
      `}
    >
        {/* Simple visual representation. In a real app, render the Item Icon. */}
        <div className="text-xs text-center font-bold overflow-hidden px-1 pointer-events-none select-none text-gray-300">
            {iconLabel ? (
                <span className="text-[10px] break-all">{iconLabel}</span>
            ) : (
                quest.title ? quest.title.substring(0, 2).toUpperCase() : '??'
            )}
        </div>
        
        {/* Tooltip on hover */}
        <div className="absolute top-full mt-2 left-1/2 -translate-x-1/2 hidden group-hover:block bg-black/90 text-white text-xs p-2 rounded whitespace-nowrap z-50 border border-mc-border">
            <div className="font-bold text-mc-accent">{quest.title || untitled}</div>
            <div className="text-gray-400">{quest.description?.[0] || noDesc}</div>
            <div className="text-[10px] text-gray-500 mt-1">ID: {quest.id}</div>
        </div>
    </div>
  );
};

export default QuestNode;