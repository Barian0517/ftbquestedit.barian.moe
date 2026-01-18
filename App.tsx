import React, { useState, useRef, useEffect } from 'react';
import { Chapter, Quest, ViewMode, Language } from './types';
import { parseSNBT, stringifySNBT } from './services/snbtParser';
import QuestNode from './components/QuestNode';
import QuestEditor from './components/QuestEditor';
import ConverterView from './components/ConverterView';
import { Upload, Download, ZoomIn, ZoomOut, FileText, Trash2, Plus, LayoutGrid, ArrowRightLeft, Globe } from 'lucide-react';

const App: React.FC = () => {
  // Navigation State
  const [viewMode, setViewMode] = useState<ViewMode>('EDITOR');
  const [lang, setLang] = useState<Language>('zh'); // Default to Chinese as requested

  // State for multiple chapters
  const [chapters, setChapters] = useState<Chapter[]>([
    { id: 'default', title: lang === 'zh' ? '新章節' : 'New Chapter', quests: [], filename: 'chapter.snbt' }
  ]);
  const [activeChapterId, setActiveChapterId] = useState<string>('default');
  
  // Selection & View State
  const [selectedQuestId, setSelectedQuestId] = useState<string | null>(null);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [isDraggingCanvas, setIsDraggingCanvas] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  
  // Dragging Quest State
  const [draggingQuestId, setDraggingQuestId] = useState<string | null>(null);
  
  const canvasRef = useRef<HTMLDivElement>(null);

  // Derived Active Chapter
  const activeChapter = chapters.find(c => c.id === activeChapterId) || chapters[0];
  const selectedQuest = activeChapter.quests.find(q => q.id === selectedQuestId) || null;

  // File Upload Handler (Supports Multiple Files)
  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    const newChapters: Chapter[] = [];

    for (let i = 0; i < files.length; i++) {
        const file = files[i];
        try {
            const text = await file.text();
            const parsed = parseSNBT(text);
            
            // Normalize structure
            const newQuests: Quest[] = (parsed.quests || []).map((q: any) => ({
                ...q,
                x: Number(q.x || 0),
                y: Number(q.y || 0),
                id: q.id || Math.random().toString(36).substr(2, 9)
            }));

            // Use parsed title or filename fallback
            const chapterTitle = parsed.title || file.name.replace(/\.snbt$/i, '');
            const chapterId = parsed.id || Math.random().toString(36).substr(2, 9);

            newChapters.push({
                id: chapterId,
                title: chapterTitle,
                quests: newQuests,
                filename: file.name
            });
        } catch (err) {
            console.error(`Error parsing ${file.name}`, err);
            alert(lang === 'zh' ? `導入失敗 ${file.name}` : `Failed to import ${file.name}`);
        }
    }

    if (newChapters.length > 0) {
        setChapters(prev => {
            // Filter out the default empty chapter if we are importing real ones and it's untouched
            const filtered = prev.filter(c => c.id !== 'default' || c.quests.length > 0);
            return [...filtered, ...newChapters];
        });
        setActiveChapterId(newChapters[0].id);
        
        // Center view on first quest of the first imported chapter
        if (newChapters[0].quests.length > 0) {
            const firstQ = newChapters[0].quests[0];
            setPan({ x: window.innerWidth / 2 - firstQ.x * 48, y: window.innerHeight / 2 - firstQ.y * 48 });
        }
    }
    
    // Reset input
    event.target.value = '';
  };

  // Add Empty Chapter
  const handleAddChapter = () => {
    const newId = Math.random().toString(36).substr(2, 9);
    const newChapter: Chapter = {
        id: newId,
        title: lang === 'zh' ? '新章節' : 'New Chapter',
        quests: [],
        filename: `chapter_${newId}.snbt`
    };
    setChapters(prev => [...prev, newChapter]);
    setActiveChapterId(newId);
  };

  // Remove Chapter
  const handleRemoveChapter = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    
    // If it's the last chapter, confirm reset
    if (chapters.length === 1) {
        const msg = lang === 'zh' 
            ? "這是最後一個章節。刪除它將會重置整個工作區並清空所有內容。確定要繼續嗎？" 
            : "This is the last chapter. Deleting it will reset the workspace and clear all content. Are you sure?";
            
        if (window.confirm(msg)) {
            const newId = Math.random().toString(36).substr(2, 9);
            const newChapter: Chapter = {
                id: newId,
                title: lang === 'zh' ? '新章節' : 'New Chapter',
                quests: [],
                filename: 'chapter.snbt'
            };
            setChapters([newChapter]);
            setActiveChapterId(newId);
            setSelectedQuestId(null);
        }
        return;
    }

    // Normal deletion
    const confirm = window.confirm(lang === 'zh' ? "確定要刪除此章節嗎？" : "Are you sure you want to remove this chapter?");
    if (confirm) {
        // Find a new active chapter if we are deleting the current one
        let nextActiveId = activeChapterId;
        if (activeChapterId === id) {
            const next = chapters.find(c => c.id !== id);
            nextActiveId = next ? next.id : '';
        }

        setChapters(prev => prev.filter(c => c.id !== id));
        setActiveChapterId(nextActiveId);
        if (activeChapterId === id) setSelectedQuestId(null);
    }
  };

  // Export Active Chapter
  const handleDownload = () => {
    if (!activeChapter) return;
    
    const exportData = {
        id: activeChapter.id,
        title: activeChapter.title,
        ...activeChapter,
        quests: activeChapter.quests
    };
    delete (exportData as any).filename;

    const snbt = stringifySNBT(exportData);
    const blob = new Blob([snbt], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = activeChapter.filename || 'chapter.snbt';
    a.click();
    URL.revokeObjectURL(url);
  };

  // Canvas Interactions
  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.button === 0 && !draggingQuestId) { // Left click canvas
        setIsDraggingCanvas(true);
        setDragStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (isDraggingCanvas) {
      setPan({
        x: e.clientX - dragStart.x,
        y: e.clientY - dragStart.y,
      });
    }

    if (draggingQuestId && activeChapter) {
        setChapters(prev => prev.map(ch => {
            if (ch.id === activeChapterId) {
                return {
                    ...ch,
                    quests: ch.quests.map(q => {
                        if (q.id === draggingQuestId) {
                            return {
                                ...q,
                                x: q.x + (e.movementX / zoom) / 48,
                                y: q.y + (e.movementY / zoom) / 48
                            };
                        }
                        return q;
                    })
                };
            }
            return ch;
        }));
    }
  };

  const handleMouseUp = () => {
    setIsDraggingCanvas(false);
    setDraggingQuestId(null);
  };

  const handleWheel = (e: React.WheelEvent) => {
    if (e.ctrlKey) {
        e.preventDefault();
        const delta = -e.deltaY * 0.001;
        setZoom(z => Math.min(Math.max(0.1, z + delta), 3));
    } else {
        setPan(p => ({ x: p.x - e.deltaX, y: p.y - e.deltaY }));
    }
  };

  const handleQuestChange = (updated: Quest) => {
    setChapters(prev => prev.map(ch => {
        if (ch.id === activeChapterId) {
            return {
                ...ch,
                quests: ch.quests.map(q => q.id === updated.id ? updated : q)
            };
        }
        return ch;
    }));
  };
  
  return (
    <div className="w-screen h-screen flex bg-mc-bg text-mc-text overflow-hidden">
      
      {/* Main App Sidebar (Navigation) */}
      <nav className="w-16 bg-[#1a1a1a] border-r border-mc-border flex flex-col items-center py-4 gap-4 z-50">
        <div className="mb-4">
            <div className="w-10 h-10 bg-mc-accent rounded flex items-center justify-center font-bold text-lg text-white">
                FA
            </div>
        </div>
        
        <button 
            onClick={() => setViewMode('EDITOR')}
            className={`p-3 rounded-xl transition-all ${viewMode === 'EDITOR' ? 'bg-white/10 text-mc-accent' : 'text-gray-500 hover:text-white hover:bg-white/5'}`}
            title={lang === 'zh' ? "編輯器" : "Editor"}
        >
            <LayoutGrid size={24} />
        </button>
        
        <button 
            onClick={() => setViewMode('CONVERTER')}
            className={`p-3 rounded-xl transition-all ${viewMode === 'CONVERTER' ? 'bg-white/10 text-mc-accent' : 'text-gray-500 hover:text-white hover:bg-white/5'}`}
            title={lang === 'zh' ? "轉換器 (未完成)" : "Converter (WIP)"}
        >
            <ArrowRightLeft size={24} />
        </button>

        <div className="flex-1" />

        <button 
            onClick={() => setLang(l => l === 'zh' ? 'en' : 'zh')}
            className="p-3 rounded-xl text-gray-400 hover:text-white hover:bg-white/5 transition-all font-bold text-xs flex flex-col items-center gap-1"
            title="Switch Language"
        >
            <Globe size={20} />
            <span>{lang === 'zh' ? '中文' : 'EN'}</span>
        </button>
      </nav>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        
        {viewMode === 'EDITOR' ? (
            <>
                {/* Editor Header */}
                <header className="h-14 bg-mc-panel border-b border-mc-border flex items-center px-4 justify-between z-20 shadow-md shrink-0">
                    <div className="flex items-center gap-3">
                    <div className="font-bold text-xl text-mc-accent">FTB Architect</div>
                    </div>
                    
                    <div className="flex items-center gap-2">
                        <label className="flex items-center gap-2 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 rounded cursor-pointer text-sm font-medium transition-colors">
                            <Upload size={16} />
                            <span>{lang === 'zh' ? '導入 SNBT' : 'Import SNBT'}</span>
                            <input type="file" multiple accept=".snbt,.txt" className="hidden" onChange={handleFileUpload} />
                        </label>
                        
                        <button 
                            onClick={handleDownload}
                            className="flex items-center gap-2 px-3 py-1.5 bg-green-600 hover:bg-green-700 rounded text-sm font-medium transition-colors"
                            title={`Export "${activeChapter.title}"`}
                        >
                            <Download size={16} />
                            <span>{lang === 'zh' ? '導出當前' : 'Export Active'}</span>
                        </button>
                    </div>
                </header>

                <div className="flex-1 flex overflow-hidden">
                     {/* Left Sidebar: Chapters List */}
                    <aside className="w-64 bg-[#222] border-r border-mc-border flex flex-col z-10 shrink-0">
                        <div className="p-3 border-b border-mc-border flex justify-between items-center bg-mc-panel">
                            <span className="text-sm font-bold text-gray-400 uppercase tracking-wider">
                                {lang === 'zh' ? '章節列表' : 'Chapters'}
                            </span>
                            <button onClick={handleAddChapter} className="p-1 hover:bg-white/10 rounded text-mc-accent" title={lang === 'zh' ? '新增章節' : 'New Chapter'}>
                                <Plus size={18} />
                            </button>
                        </div>
                        <div className="flex-1 overflow-y-auto p-2 space-y-1">
                            {chapters.map(chapter => (
                                <div 
                                    key={chapter.id}
                                    onClick={() => {
                                        setActiveChapterId(chapter.id);
                                        setSelectedQuestId(null);
                                    }}
                                    className={`
                                        group flex items-center justify-between p-2 rounded cursor-pointer transition-all border border-transparent
                                        ${activeChapterId === chapter.id 
                                            ? 'bg-mc-accent/20 border-mc-accent/50 text-white' 
                                            : 'text-gray-400 hover:bg-white/5 hover:text-gray-200'
                                        }
                                    `}
                                >
                                    <div className="flex items-center gap-2 overflow-hidden">
                                        <FileText size={16} className={activeChapterId === chapter.id ? 'text-mc-accent' : 'text-gray-600'} />
                                        <div className="flex flex-col truncate">
                                            <span className="text-sm font-medium truncate">{chapter.title}</span>
                                            <span className="text-[10px] text-gray-500 truncate">{chapter.filename}</span>
                                        </div>
                                    </div>
                                    
                                    <button 
                                        onClick={(e) => handleRemoveChapter(e, chapter.id)}
                                        className="opacity-0 group-hover:opacity-100 p-1 hover:text-red-400 transition-opacity"
                                        title={lang === 'zh' ? '刪除章節' : 'Delete Chapter'}
                                    >
                                        <Trash2 size={14} />
                                    </button>
                                </div>
                            ))}
                        </div>
                    </aside>

                    {/* Center: Canvas Area */}
                    <div className="flex-1 flex relative overflow-hidden">
                        <div 
                            className="flex-1 relative bg-[#121212] overflow-hidden cursor-grab active:cursor-grabbing"
                            onMouseDown={handleMouseDown}
                            onMouseMove={handleMouseMove}
                            onMouseUp={handleMouseUp}
                            onMouseLeave={handleMouseUp}
                            onWheel={handleWheel}
                        >
                            {/* Grid Pattern Background */}
                            <div 
                                className="absolute inset-0 opacity-10 pointer-events-none"
                                style={{
                                    backgroundImage: 'radial-gradient(#555 1px, transparent 1px)',
                                    backgroundSize: `${48 * zoom}px ${48 * zoom}px`,
                                    backgroundPosition: `${pan.x}px ${pan.y}px`
                                }}
                            />

                            {/* Transform Container */}
                            <div 
                                ref={canvasRef}
                                className="absolute origin-top-left will-change-transform"
                                style={{
                                    transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                                }}
                            >
                                {/* Dependency Lines */}
                                <svg className="absolute top-0 left-0 overflow-visible pointer-events-none" style={{ width: 1, height: 1 }}>
                                    {activeChapter.quests.map(q => (
                                        q.dependencies?.map(depId => {
                                            const parent = activeChapter.quests.find(p => p.id === depId);
                                            if (!parent) return null;
                                            const x1 = parent.x * 48;
                                            const y1 = parent.y * 48;
                                            const x2 = q.x * 48;
                                            const y2 = q.y * 48;
                                            return (
                                                <line 
                                                    key={`${parent.id}-${q.id}`}
                                                    x1={x1} y1={y1} x2={x2} y2={y2}
                                                    stroke="#555"
                                                    strokeWidth="2"
                                                    opacity="0.5"
                                                />
                                            );
                                        })
                                    ))}
                                </svg>

                                {activeChapter.quests.map(quest => (
                                    <QuestNode 
                                        key={quest.id}
                                        quest={quest}
                                        selected={selectedQuestId === quest.id}
                                        onSelect={(id) => setSelectedQuestId(id)}
                                        onMouseDown={(e, id) => {
                                            setDraggingQuestId(id);
                                        }}
                                        lang={lang}
                                    />
                                ))}
                            </div>

                            {/* Canvas Controls */}
                            <div className="absolute bottom-4 left-4 flex flex-col gap-2 bg-mc-panel border border-mc-border p-2 rounded shadow-lg z-20">
                                <button onClick={() => setZoom(z => Math.min(z + 0.1, 3))} className="p-1 hover:bg-white/10 rounded"><ZoomIn size={20} /></button>
                                <span className="text-center text-xs text-gray-500">{Math.round(zoom * 100)}%</span>
                                <button onClick={() => setZoom(z => Math.max(z - 0.1, 0.1))} className="p-1 hover:bg-white/10 rounded"><ZoomOut size={20} /></button>
                            </div>
                            
                            <div className="absolute bottom-4 right-4 text-xs text-gray-600 pointer-events-none select-none z-0">
                                {lang === 'zh' ? '滾輪縮放 • Ctrl+滾輪縮放 • 拖拽節點' : 'Scroll to Pan/Zoom • Ctrl+Scroll to Zoom • Drag Nodes'}
                            </div>
                        </div>

                        {/* Right Sidebar: Quest Editor (Overlay) */}
                        <div className={`absolute right-0 top-0 bottom-0 z-30 transition-transform duration-300 ease-in-out ${selectedQuestId ? 'translate-x-0' : 'translate-x-full'}`}>
                            <QuestEditor 
                                quest={selectedQuest} 
                                onChange={handleQuestChange} 
                                onClose={() => setSelectedQuestId(null)} 
                                lang={lang}
                            />
                        </div>
                    </div>
                </div>
            </>
        ) : (
            <ConverterView chapters={chapters} lang={lang} />
        )}

      </div>
    </div>
  );
};

export default App;