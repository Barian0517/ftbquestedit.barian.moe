import React, { useState } from 'react';
import { Chapter, Language } from '../types';
import { parseSNBT, stringifySNBT } from '../services/snbtParser';
import { convertTo1_20, convertTo1_21 } from '../services/converterService';
import { ArrowRightLeft, FileUp, Download, Code, ArrowRight } from 'lucide-react';

interface ConverterViewProps {
  chapters: Chapter[];
  lang: Language;
}

type ConversionDirection = '1.20_TO_1.21' | '1.21_TO_1.20';

const ConverterView: React.FC<ConverterViewProps> = ({ chapters, lang }) => {
  const [direction, setDirection] = useState<ConversionDirection>('1.20_TO_1.21');
  const [selectedSource, setSelectedSource] = useState<string>('upload'); // 'upload' or chapterId
  const [sourceContent, setSourceContent] = useState<string>('');
  const [convertedContent, setConvertedContent] = useState<string>('');
  const [parseError, setParseError] = useState<string | null>(null);

  const t = {
    title: lang === 'zh' ? '版本轉換器' : 'Version Converter',
    subtitle: lang === 'zh' ? '在 1.20.1 (Forge) 和 1.21.1 (NeoForge) 格式之間轉換 FTB Quests。' : 'Convert FTB Quests between 1.20.1 (Forge) and 1.21.1 (NeoForge) formats.',
    source: lang === 'zh' ? '來源' : 'Source',
    uploadOption: lang === 'zh' ? '上傳文件 / 貼上' : 'Upload File / Paste',
    importedGroup: lang === 'zh' ? '已導入的章節' : 'Imported Chapters',
    uploadHint: lang === 'zh' ? '點擊上傳 .snbt 文件' : 'Click to upload .snbt',
    convertBtn: lang === 'zh' ? '轉換 (未完成)' : 'Convert (WIP)', // Added incomplete marker
    ready: lang === 'zh' ? '完成' : 'Ready',
    waiting: lang === 'zh' ? '等待中' : 'Waiting',
    successMsg: lang === 'zh' ? '轉換成功' : 'Conversion successful',
    waitingMsg: lang === 'zh' ? '選擇來源並點擊轉換' : 'Select source and click convert',
    download: lang === 'zh' ? '下載' : 'Download',
    inputLabel: lang === 'zh' ? '輸入 SNBT' : 'Input SNBT',
    outputLabel: lang === 'zh' ? '輸出 SNBT' : 'Output SNBT',
    pastePlaceholder: lang === 'zh' ? '在此貼上 SNBT 或上傳文件...' : 'Paste SNBT here or upload a file...',
    resultPlaceholder: lang === 'zh' ? '結果將顯示在這裡...' : 'Result will appear here...',
    errorMsg: lang === 'zh' ? '解析 SNBT 失敗。請確保輸入格式正確。' : 'Failed to parse SNBT. Please ensure the input is valid.'
  };

  const handleSourceSelect = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value;
    setSelectedSource(val);
    setConvertedContent('');
    
    if (val !== 'upload') {
      const ch = chapters.find(c => c.id === val);
      if (ch) {
        // We stringify the current memory state to simulate the "File" content
        // We strip filename for the view
        const exportData = { ...ch };
        delete (exportData as any).filename;
        setSourceContent(stringifySNBT(exportData));
      }
    } else {
      setSourceContent('');
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const text = await file.text();
      setSourceContent(text);
      setConvertedContent('');
      setParseError(null);
    }
  };

  const handleConvert = () => {
    setParseError(null);
    try {
      // 1. Parse Input
      const rawObj = parseSNBT(sourceContent);
      
      // Ensure it's a chapter-like structure (FTB usually wrapped in { ... })
      // If it's just raw data, we wrap it loosely for the converter service
      let chapterData: Chapter = rawObj;
      
      // Basic normalization if quests are missing (e.g. user pasted partial snbt)
      if (!chapterData.quests) chapterData.quests = [];

      let resultObj: any;

      if (direction === '1.20_TO_1.21') {
        resultObj = convertTo1_21(chapterData);
      } else {
        resultObj = convertTo1_20(chapterData);
      }

      setConvertedContent(stringifySNBT(resultObj));
    } catch (err) {
      console.error(err);
      setParseError(t.errorMsg);
    }
  };

  const handleDownload = () => {
    if (!convertedContent) return;
    const blob = new Blob([convertedContent], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `converted_quest.snbt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-[#121212] p-8 overflow-y-auto">
      <div className="max-w-6xl mx-auto w-full flex flex-col gap-6">
        
        {/* Header */}
        <div className="flex items-center gap-4 border-b border-mc-border pb-6">
          <div className="p-3 bg-purple-900/30 rounded-lg text-purple-400">
            <ArrowRightLeft size={32} />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white">
                {t.title} <span className="text-sm font-normal text-yellow-500 ml-2">(未完成)</span>
            </h1>
            <p className="text-gray-400">{t.subtitle}</p>
          </div>
        </div>

        {/* Controls */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          
          {/* Source Selection */}
          <div className="bg-mc-panel p-4 rounded-lg border border-mc-border flex flex-col gap-4">
            <h3 className="font-bold text-gray-200 flex items-center gap-2">
              <Code size={16} /> {t.source}
            </h3>
            
            <select 
              value={selectedSource} 
              onChange={handleSourceSelect}
              className="w-full bg-black/30 border border-mc-border rounded p-2 text-gray-300 outline-none focus:border-mc-accent"
            >
              <option value="upload">{t.uploadOption}</option>
              <optgroup label={t.importedGroup}>
                {chapters.map(c => (
                  <option key={c.id} value={c.id}>{c.title}</option>
                ))}
              </optgroup>
            </select>

            {selectedSource === 'upload' && (
              <label className="flex flex-col items-center justify-center h-24 border-2 border-dashed border-mc-border rounded hover:bg-white/5 cursor-pointer transition-colors">
                <FileUp className="mb-2 text-gray-500" />
                <span className="text-xs text-gray-500">{t.uploadHint}</span>
                <input type="file" className="hidden" onChange={handleFileUpload} />
              </label>
            )}
          </div>

          {/* Direction */}
          <div className="bg-mc-panel p-4 rounded-lg border border-mc-border flex flex-col gap-4 justify-center">
             <div className="flex items-center justify-between bg-black/30 p-1 rounded">
                <button 
                  onClick={() => setDirection('1.20_TO_1.21')}
                  className={`flex-1 py-2 text-sm font-bold rounded transition-colors ${direction === '1.20_TO_1.21' ? 'bg-blue-600 text-white' : 'text-gray-500 hover:text-gray-300'}`}
                >
                  1.20 → 1.21
                </button>
                <button 
                  onClick={() => setDirection('1.21_TO_1.20')}
                  className={`flex-1 py-2 text-sm font-bold rounded transition-colors ${direction === '1.21_TO_1.20' ? 'bg-blue-600 text-white' : 'text-gray-500 hover:text-gray-300'}`}
                >
                  1.21 → 1.20
                </button>
             </div>
             
             <button 
                onClick={handleConvert}
                disabled={!sourceContent}
                className="w-full py-3 bg-mc-accent hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold rounded flex items-center justify-center gap-2 transition-all shadow-lg shadow-blue-900/20"
             >
                {t.convertBtn} <ArrowRight size={16} />
             </button>
          </div>

          {/* Result Action */}
          <div className="bg-mc-panel p-4 rounded-lg border border-mc-border flex flex-col gap-4 justify-center items-center">
             <div className="text-center">
                <div className={`text-4xl font-bold mb-1 ${convertedContent ? 'text-green-500' : 'text-gray-600'}`}>
                    {convertedContent ? t.ready : t.waiting}
                </div>
                <div className="text-xs text-gray-500">
                    {convertedContent ? t.successMsg : t.waitingMsg}
                </div>
             </div>
             
             {convertedContent && (
                 <button 
                    onClick={handleDownload}
                    className="w-full py-2 bg-green-600 hover:bg-green-500 text-white font-bold rounded flex items-center justify-center gap-2"
                 >
                    <Download size={16} /> {t.download}
                 </button>
             )}
          </div>
        </div>

        {/* Code Preview Areas */}
        <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-6 min-h-[400px]">
             {/* Input Preview */}
             <div className="flex flex-col gap-2">
                <label className="text-sm font-bold text-gray-400">{t.inputLabel}</label>
                <textarea 
                    value={sourceContent}
                    onChange={(e) => {
                        setSourceContent(e.target.value);
                        if(selectedSource !== 'upload') setSelectedSource('upload');
                    }}
                    className="flex-1 w-full bg-[#0a0a0a] border border-mc-border rounded p-4 font-mono text-xs text-gray-300 resize-none focus:border-gray-500 outline-none"
                    placeholder={t.pastePlaceholder}
                />
             </div>

             {/* Output Preview */}
             <div className="flex flex-col gap-2">
                <label className="text-sm font-bold text-gray-400">{t.outputLabel}</label>
                <div className="relative flex-1">
                    <textarea 
                        readOnly
                        value={parseError || convertedContent}
                        className={`absolute inset-0 w-full h-full bg-[#0a0a0a] border border-mc-border rounded p-4 font-mono text-xs resize-none outline-none ${parseError ? 'text-red-400' : 'text-green-400'}`}
                        placeholder={t.resultPlaceholder}
                    />
                </div>
             </div>
        </div>

      </div>
    </div>
  );
};

export default ConverterView;