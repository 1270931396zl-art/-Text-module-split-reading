import React from 'react';
import { TextSegment, SegmentType } from '../types';

interface Props {
  segment: TextSegment;
}

const TextSegmentDisplay: React.FC<Props> = ({ segment }) => {
  const getStyle = (type: SegmentType) => {
    switch (type) {
      case SegmentType.ARGUMENT:
        return "bg-blue-50 border-b-2 border-blue-200 text-blue-900 hover:bg-blue-100";
      case SegmentType.EXAMPLE:
        return "bg-green-50 border-b-2 border-green-200 text-green-900 hover:bg-green-100";
      case SegmentType.DISCUSSION:
        return "bg-yellow-50 border-b-2 border-yellow-200 text-yellow-900 hover:bg-yellow-100";
      case SegmentType.CONCLUSION:
        return "bg-purple-50 border-b-2 border-purple-200 text-purple-900 hover:bg-purple-100";
      default:
        return "text-gray-800";
    }
  };

  const getLabel = (type: SegmentType) => {
    switch (type) {
      case SegmentType.ARGUMENT: return "Topic";
      case SegmentType.EXAMPLE: return "Ex";
      case SegmentType.DISCUSSION: return "Disc";
      case SegmentType.CONCLUSION: return "Conc";
      default: return null;
    }
  };

  const styleClass = getStyle(segment.type);
  const label = getLabel(segment.type);

  return (
    <span className={`relative inline leading-relaxed py-0.5 px-0.5 rounded mx-0.5 group transition-colors duration-200 ${styleClass}`}>
      {segment.text}
      {label && (
        <span className="absolute -top-3 left-0 text-[0.6rem] font-bold uppercase tracking-wider opacity-0 group-hover:opacity-100 transition-opacity bg-slate-800 text-white px-1.5 rounded shadow-sm z-10 pointer-events-none">
          {label}
        </span>
      )}
    </span>
  );
};

export default TextSegmentDisplay;
