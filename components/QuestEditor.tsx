import React, { useState, useEffect } from 'react';
import { Quest, Language } from '../types';
import { generateQuestDescription } from '../services/geminiService';
import { Sparkles, X, AlertCircle } from 'lucide-react';

interface QuestEditorProps {
  quest: Quest | null;
  onChange: (updated: Quest) => void;
  onClose: () => void;
  lang: Language;
}

const QuestEditor: React.FC<QuestEditorProps> = ({ quest, onChange, onClose, lang }) => {
  const [isGenerating, setIsGenerating] = useState(false);
  const [rawInput, setRawInput] = useState('');
  const [jsonError, setJsonError] = useState<boolean>(false);

  // Sync raw input when quest changes
  useEffect(() => {
    if (quest) {
        const data = {
            tasks: quest.tasks,
            rewards: quest.rewards,
        };
        setRawInput(JSON.stringify(data, null, 2));
        setJsonError(false);
    }
  }, [quest?.id, quest?.tasks, quest?.rewards]);

  const t = {
    title: lang === 'zh' ? '編輯任務' : 'Edit Quest',
    selectHint: lang === 'zh' ? '選擇一個任務進行編輯' : 'Select a quest to edit',
    questId: lang === 'zh' ? '任務 ID' : 'Quest ID',
    questTitle: lang === 'zh' ? '標題' : 'Title',
    questSubtitle: lang === 'zh' ? '副標題' : 'Subtitle',
    description: lang === 'zh' ? '描述' : 'Description',
    genLore: lang === 'zh' ? '生成背景故事' : 'Generate Lore',
    dreaming: lang === 'zh' ? '思考中...' : 'Dreaming...',
    advanced: lang === 'zh' ? '高級：原始數據 (Tasks/Rewards)' : 'Advanced: Raw Tasks/Rewards',
    placeholderTitle: lang === 'zh' ? '任務標題' : 'Quest Title',
    placeholderDesc: lang === 'zh' ? '輸入描述...' : 'Enter description...',
    rawError: lang === 'zh' ? 'JSON 格式錯誤' : 'Invalid JSON Syntax',
    rawSaveHint: lang === 'zh' ? '失去焦點自動保存' : 'Auto-saves on blur'
  };

  if (!quest) {
    return (
      <div className="w-80 h-full bg-mc-panel border-l border-mc-border p-4 flex flex-col justify-center items-center text-gray-500">
        <p>{t.selectHint}</p>
      </div>
    );
  }

  const handleChange = (field: keyof Quest, value: any) => {
    onChange({ ...quest, [field]: value });
  };

  const handleAiDescription = async () => {
    if (!quest.title) return;
    setIsGenerating(true);
    try {
      const desc = await generateQuestDescription(quest.title);
      handleChange('description', [desc]);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleRawBlur = () => {
      try {
          const parsed = JSON.parse(rawInput);
          onChange({
              ...quest,
              tasks: parsed.tasks || quest.tasks,
              rewards: parsed.rewards || quest.rewards,
          });
          setJsonError(false);
      } catch (e) {
          setJsonError(true);
      }
  };

  return (
    <div className="w-96 h-full bg-mc-panel border-l border-mc-border flex flex-col shadow-xl overflow-hidden">
      <div className="flex justify-between items-center p-4 border-b border-mc-border bg-mc-bg">
        <h2 className="text-lg font-bold text-mc-text">{t.title}</h2>
        <button onClick={onClose} className="p-1 hover:bg-red-500/20 rounded text-gray-400 hover:text-red-500">
          <X size={20} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-6">
        
        {/* ID Readonly */}
        <div>
          <label className="block text-xs font-mono text-gray-500 mb-1">{t.questId}</label>
          <input 
            type="text" 
            value={quest.id} 
            disabled 
            className="w-full bg-black/30 border border-mc-border rounded p-2 text-sm text-gray-500 font-mono"
          />
        </div>

        {/* Title */}
        <div>
          <label className="block text-sm font-bold text-gray-300 mb-1">{t.questTitle}</label>
          <input
            type="text"
            value={quest.title || ''}
            onChange={(e) => handleChange('title', e.target.value)}
            className="w-full bg-black/20 border border-mc-border rounded p-2 text-white focus:border-mc-accent outline-none"
            placeholder={t.placeholderTitle}
        />
        </div>

        {/* Subtitle */}
        <div>
          <label className="block text-sm font-bold text-gray-300 mb-1">{t.questSubtitle}</label>
          <input
            type="text"
            value={quest.subtitle || ''}
            onChange={(e) => handleChange('subtitle', e.target.value)}
            className="w-full bg-black/20 border border-mc-border rounded p-2 text-white focus:border-mc-accent outline-none"
          />
        </div>

        {/* Description */}
        <div>
            <div className="flex justify-between items-center mb-1">
                <label className="block text-sm font-bold text-gray-300">{t.description}</label>
                <button 
                    onClick={handleAiDescription}
                    disabled={isGenerating || !quest.title}
                    className="flex items-center gap-1 text-xs text-purple-300 hover:text-purple-100 disabled:opacity-50"
                >
                    <Sparkles size={12} />
                    {isGenerating ? t.dreaming : t.genLore}
                </button>
            </div>
            <textarea
                value={quest.description?.join('\n') || ''}
                onChange={(e) => handleChange('description', e.target.value.split('\n'))}
                rows={5}
                className="w-full bg-black/20 border border-mc-border rounded p-2 text-sm text-gray-300 focus:border-mc-accent outline-none resize-none"
                placeholder={t.placeholderDesc}
            />
        </div>

        {/* Coordinates */}
        <div className="grid grid-cols-2 gap-4">
            <div>
                <label className="block text-xs text-gray-500 mb-1">X</label>
                <input 
                    type="number" 
                    step="0.5"
                    value={quest.x}
                    onChange={(e) => handleChange('x', parseFloat(e.target.value))}
                    className="w-full bg-black/20 border border-mc-border rounded p-2 text-white outline-none"
                />
            </div>
            <div>
                <label className="block text-xs text-gray-500 mb-1">Y</label>
                <input 
                    type="number" 
                    step="0.5"
                    value={quest.y}
                    onChange={(e) => handleChange('y', parseFloat(e.target.value))}
                    className="w-full bg-black/20 border border-mc-border rounded p-2 text-white outline-none"
                />
            </div>
        </div>
        
        {/* Raw Data Editor */}
        <div className="pt-4 border-t border-mc-border">
            <details open>
                <summary className="cursor-pointer text-xs text-gray-500 hover:text-gray-300 mb-2">{t.advanced}</summary>
                <div className="relative">
                    <textarea 
                        value={rawInput}
                        onChange={(e) => setRawInput(e.target.value)}
                        onBlur={handleRawBlur}
                        rows={10}
                        className={`w-full bg-black/40 border rounded p-2 text-[10px] font-mono text-green-400 focus:outline-none resize-y ${jsonError ? 'border-red-500' : 'border-mc-border focus:border-mc-accent'}`}
                        spellCheck={false}
                    />
                    {jsonError && (
                        <div className="absolute top-2 right-2 text-red-500 flex items-center gap-1 text-xs bg-black/80 px-2 py-1 rounded">
                            <AlertCircle size={12} /> {t.rawError}
                        </div>
                    )}
                    <div className="text-[10px] text-gray-600 mt-1 text-right">{t.rawSaveHint}</div>
                </div>
            </details>
        </div>

      </div>
    </div>
  );
};

export default QuestEditor;