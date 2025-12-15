import React from 'react';
import { SegmentType } from '../types';

const Legend: React.FC = () => {
  const items = [
    { type: SegmentType.ARGUMENT, label: "Topic / Argument", color: "bg-blue-100 border-blue-400 text-blue-900" },
    { type: SegmentType.DISCUSSION, label: "Discussion", color: "bg-yellow-100 border-yellow-400 text-yellow-900" },
    { type: SegmentType.EXAMPLE, label: "Example / Evidence", color: "bg-green-100 border-green-400 text-green-900" },
    { type: SegmentType.CONCLUSION, label: "Conclusion", color: "bg-purple-100 border-purple-400 text-purple-900" },
  ];

  return (
    <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-3 mb-6 flex flex-wrap gap-4 items-center justify-center sticky top-20 z-20 mx-4 md:mx-0 backdrop-blur-md bg-white/90">
      <span className="text-xs font-bold text-slate-400 uppercase tracking-widest mr-2 hidden sm:inline">Annotations:</span>
      {items.map((item) => (
        <div key={item.type} className="flex items-center gap-2">
          <span className={`w-3 h-3 rounded-full border ${item.color.split(' ')[0]} ${item.color.split(' ')[1]}`}></span>
          <span className="text-xs sm:text-sm font-medium text-slate-600">{item.label}</span>
        </div>
      ))}
    </div>
  );
};

export default Legend;
