import React, { useState, memo } from 'react';
import { ChapterModule } from '../types';
import TextSegmentDisplay from './TextSegmentDisplay';

interface Props {
  module: ChapterModule;
  index: number;
}

const ModuleCard: React.FC<Props> = memo(({ module, index }) => {
  const [isExpanded, setIsExpanded] = useState(true);

  return (
    <div className="flex gap-4 mb-8 items-start relative animate-fade-in-up">
      {/* Number Badge */}
      <div className="hidden md:flex flex-col items-center mt-6 w-8 shrink-0 relative self-stretch">
        <div className="w-8 h-8 rounded-full bg-slate-800 text-white flex items-center justify-center font-bold text-sm shadow-md z-10 border-4 border-slate-50">
          {index + 1}
        </div>
        <div className="w-0.5 bg-slate-200 grow mt-2 -mb-8"></div>
      </div>

      <div className="grow bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden transition-all duration-300 hover:shadow-md">
        
        {/* Header */}
        <div 
          className="p-4 border-b border-slate-100 bg-slate-50 flex justify-between items-center cursor-pointer hover:bg-slate-100 transition-colors"
          onClick={() => setIsExpanded(!isExpanded)}
        >
          <div className="flex items-center gap-3">
             <span className="md:hidden bg-slate-800 text-white text-xs font-bold w-6 h-6 flex items-center justify-center rounded-full">
               {index + 1}
             </span>
             <h3 className="text-lg font-serif font-bold text-slate-800">{module.subheading}</h3>
          </div>
          <button className="text-slate-400 hover:text-slate-600">
            {isExpanded ? (
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 15.75 7.5-7.5 7.5 7.5" />
              </svg>
            ) : (
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                <path strokeLinecap="round" strokeLinejoin="round" d="m19.5 8.25-7.5 7.5-7.5-7.5" />
              </svg>
            )}
          </button>
        </div>

        {isExpanded && (
          <div className="flex flex-col lg:flex-row divide-y lg:divide-y-0 lg:divide-x divide-slate-100">
            
            {/* Division Summary */}
            <div className="lg:w-1/3 bg-slate-50/50 p-5 text-sm">
              <h4 className="font-semibold text-slate-700 mb-2 uppercase tracking-wider text-xs flex items-center gap-2">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4 text-indigo-500">
                  <path d="M10 2a.75.75 0 01.75.75v1.5a.75.75 0 01-1.5 0v-1.5A.75.75 0 0110 2zM10 15a.75.75 0 01.75.75v1.5a.75.75 0 01-1.5 0v-1.5A.75.75 0 0110 15zM3.5 10a.75.75 0 01.75-.75h1.5a.75.75 0 010 1.5h-1.5A.75.75 0 013.5 10zM14.25 10a.75.75 0 01.75-.75h1.5a.75.75 0 010 1.5h-1.5a.75.75 0 01-.75-.75zM5.318 5.318a.75.75 0 011.06 0l1.06 1.06a.75.75 0 01-1.06 1.06l-1.06-1.06a.75.75 0 010-1.06zM13.622 13.622a.75.75 0 011.06 0l1.06 1.06a.75.75 0 01-1.06 1.06l-1.06-1.06a.75.75 0 010-1.06zM5.318 14.682a.75.75 0 010-1.06l1.06-1.06a.75.75 0 011.06 1.06l-1.06 1.06a.75.75 0 01-1.06 0zM13.622 6.378a.75.75 0 010-1.06l1.06-1.06a.75.75 0 011.06 1.06l-1.06 1.06a.75.75 0 01-1.06 0z" />
                </svg>
                Section Summary
              </h4>
              <p className="text-slate-600 leading-relaxed">
                {module.summary}
              </p>
            </div>

            {/* Annotated Text */}
            <div className="lg:w-2/3 p-6 font-serif text-lg text-slate-800 leading-loose">
              {module.segments.map((seg, idx) => (
                <TextSegmentDisplay key={idx} segment={seg} />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
});

export default ModuleCard;
