import React, { useState, useRef } from 'react';
import { analyzeBookStream } from './services/geminiService';
import { AnalysisState, AnalysisResult } from './types';
import ModuleCard from './components/ModuleCard';
import Legend from './components/Legend';
import { SAMPLE_TEXT } from './constants';

interface ProgressState {
  current: number;
  total: number;
}

const App: React.FC = () => {
  const [inputText, setInputText] = useState<string>(SAMPLE_TEXT);
  const [isLargeText, setIsLargeText] = useState<boolean>(false);
  const [progress, setProgress] = useState<ProgressState | null>(null);
  
  const [state, setState] = useState<AnalysisState>({
    isLoading: false,
    error: null,
    data: null,
  });
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      if (text.length > 500000) { // Approx 500k chars ~ 100k words check for UI optimization
        setIsLargeText(true);
      } else {
        setIsLargeText(false);
      }
      setInputText(text);
      // Auto-reset existing data if new file loaded
      if (state.data) handleReset();
    };
    reader.readAsText(file);
  };

  const handleAnalyze = async () => {
    if (!inputText.trim()) return;

    setState({ isLoading: true, error: null, data: null });
    setProgress({ current: 0, total: 100 }); // Indeterminate start

    try {
      const stream = analyzeBookStream(inputText);
      let currentData: AnalysisResult = {
        chapterTitle: "Analyzing...",
        mainIdea: "",
        thoughtProcess: "",
        modules: []
      };

      for await (const update of stream) {
        if (update.type === 'progress' && update.progress) {
          setProgress(update.progress);
        }
        
        if (update.type === 'overview' && update.data) {
          currentData = { ...currentData, ...update.data } as AnalysisResult;
          setState(prev => ({ ...prev, isLoading: true, data: currentData }));
        }
        
        if (update.type === 'modules_chunk' && update.data) {
          currentData = { 
            ...currentData, 
            modules: [...currentData.modules, ...(update.data.modules || [])] 
          };
          setState(prev => ({ ...prev, isLoading: true, data: currentData }));
        }
      }
      
      setState(prev => ({ ...prev, isLoading: false }));
      setProgress(null);

    } catch (err) {
      console.error(err);
      setState({ 
        isLoading: false, 
        error: "Analysis interrupted. Please check your API key or try a smaller section.", 
        data: state.data // Keep partial data if any
      });
    }
  };

  const handleReset = () => {
    setState({ isLoading: false, error: null, data: null });
    setProgress(null);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-20">
      
      {/* Navbar */}
      <nav className="bg-white border-b border-slate-200 px-6 py-4 flex justify-between items-center sticky top-0 z-30 shadow-sm">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center text-white font-serif font-bold">
            C
          </div>
          <span className="font-bold text-lg tracking-tight">Chapter<span className="text-indigo-600">Dissector</span></span>
        </div>
        {state.data && !state.isLoading && (
           <button 
             onClick={handleReset}
             className="text-sm font-medium text-slate-500 hover:text-indigo-600 transition-colors"
           >
             Analyze New Text
           </button>
        )}
      </nav>

      {/* Progress Bar (Fixed at top under nav) */}
      {state.isLoading && progress && (
        <div className="fixed top-[65px] left-0 w-full h-1 bg-slate-200 z-40">
          <div 
            className="h-full bg-indigo-600 transition-all duration-500 ease-out"
            style={{ width: `${(progress.current / (progress.total || 1)) * 100}%` }}
          />
        </div>
      )}

      <main className="max-w-4xl mx-auto mt-10 px-4 md:px-0">
        
        {/* Input Mode */}
        {!state.data && !state.isLoading && (
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-8 animate-fade-in">
            <div className="text-center mb-8">
              <h1 className="text-3xl font-serif font-bold text-slate-900 mb-3">Reveal the Author's Blueprint</h1>
              <p className="text-slate-500 max-w-lg mx-auto">
                Upload a book (TXT) or paste a chapter. We dissect it into logical modules, identifying arguments, examples, and the underlying thought process.
              </p>
            </div>

            <div className="mb-6">
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Content
              </label>
              
              {isLargeText ? (
                <div className="w-full h-32 p-6 rounded-xl border border-dashed border-indigo-300 bg-indigo-50 flex flex-col items-center justify-center text-indigo-700">
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-8 h-8 mb-2">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z" />
                  </svg>
                  <span className="font-semibold">Large Document Loaded</span>
                  <span className="text-xs opacity-75">{(inputText.length / 1000).toFixed(1)}k characters ready for analysis</span>
                </div>
              ) : (
                <textarea
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  className="w-full h-64 p-4 rounded-xl border border-slate-300 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-50 transition-all font-mono text-sm resize-none"
                  placeholder="Paste text here..."
                />
              )}
            </div>

            <div className="flex flex-col md:flex-row justify-between items-center gap-4">
              <div className="flex items-center gap-4 w-full md:w-auto">
                <input
                  type="file"
                  accept=".txt"
                  ref={fileInputRef}
                  onChange={handleFileUpload}
                  className="hidden"
                />
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-sm font-medium transition-colors w-full md:w-auto flex items-center justify-center gap-2"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5m-13.5-9L12 3m0 0 4.5 4.5M12 3v13.5" />
                  </svg>
                  Upload TXT File
                </button>
              </div>

              <button
                onClick={handleAnalyze}
                disabled={state.isLoading || !inputText}
                className={`px-8 py-3 rounded-lg font-bold text-white shadow-lg transition-all w-full md:w-auto flex items-center justify-center gap-2
                  ${state.isLoading || !inputText 
                    ? 'bg-slate-300 cursor-not-allowed shadow-none' 
                    : 'bg-indigo-600 hover:bg-indigo-700 hover:shadow-indigo-500/30'
                  }`}
              >
                <span>Analyze Structure</span>
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5 21 12m0 0-7.5 7.5M21 12H3" />
                </svg>
              </button>
            </div>

            {state.error && (
               <div className="mt-4 p-4 bg-red-50 text-red-600 rounded-lg text-sm border border-red-100 flex items-center gap-2">
                 <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-5 h-5">
                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                  </svg>
                 {state.error}
               </div>
            )}
          </div>
        )}

        {/* Results View */}
        {state.data && (
          <div className="animate-fade-in-up space-y-12">
            
            {/* 1. Content Summary */}
            <section className="text-center">
              {state.isLoading && state.data.modules.length === 0 ? (
                <div className="animate-pulse">
                   <div className="h-10 bg-slate-200 rounded w-1/2 mx-auto mb-6"></div>
                   <div className="h-32 bg-slate-100 rounded-2xl w-full max-w-3xl mx-auto"></div>
                </div>
              ) : (
                <>
                  <h2 className="text-4xl font-serif font-bold text-slate-800 mb-6">{state.data.chapterTitle || "Analyzing Title..."}</h2>
                  <div className="bg-white p-6 md:p-8 rounded-2xl shadow-sm border border-indigo-100 relative max-w-3xl mx-auto">
                    <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-indigo-600 text-white px-4 py-1.5 rounded-full text-sm font-bold uppercase tracking-wider shadow-sm">
                      Content Summary
                    </div>
                    <p className="text-lg text-slate-700 leading-relaxed font-serif">
                      {state.data.mainIdea || "Generating summary..."}
                    </p>
                  </div>
                </>
              )}
            </section>

            {/* 2. Content Divisions (Modules) */}
            <section>
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                  <span className="w-1.5 h-6 bg-indigo-600 rounded-full"></span>
                  Content Divisions
                </h3>
                {state.isLoading && (
                  <span className="text-sm text-indigo-600 font-medium animate-pulse">
                    Processing part {progress?.current} of {progress?.total}...
                  </span>
                )}
              </div>
              
              <Legend />

              <div className="space-y-4">
                {state.data.modules.map((mod, idx) => (
                  <ModuleCard key={mod.id} module={mod} index={idx} />
                ))}
                
                {state.isLoading && (
                  <div className="p-8 border-2 border-dashed border-slate-200 rounded-xl flex justify-center items-center text-slate-400">
                    <svg className="animate-spin h-6 w-6 mr-3 text-indigo-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Analyzing next section...
                  </div>
                )}
              </div>
            </section>

            {/* 3. Thought Process Explanation */}
            {state.data.thoughtProcess && (
              <section className="bg-slate-100 rounded-3xl p-8 md:p-10 border border-slate-200">
                <h3 className="text-2xl font-serif font-bold text-slate-800 mb-6 flex items-center gap-3">
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-8 h-8 text-indigo-600">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 18v-5.25m0 0a6.01 6.01 0 0 0 1.5-.189m-1.5.189a6.01 6.01 0 0 1-1.5-.189m3.75 7.478a12.06 12.06 0 0 1-4.5 0m3.75 2.383a14.406 14.406 0 0 1-3 0M14.25 18v-.192c0-.983.658-1.823 1.508-2.316a7.5 7.5 0 1 0-7.517 0c.85.493 1.509 1.333 1.509 2.316V18" />
                  </svg>
                  Author's Thought Process
                </h3>
                <div className="prose prose-lg prose-slate max-w-none">
                  <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200">
                     <p className="text-slate-700 leading-loose whitespace-pre-wrap">
                       {state.data.thoughtProcess}
                     </p>
                  </div>
                </div>
                <p className="mt-4 text-center text-slate-500 text-sm italic">
                  A comprehensive analysis of the logical progression and significance of expression.
                </p>
              </section>
            )}

          </div>
        )}

      </main>
    </div>
  );
};

export default App;
