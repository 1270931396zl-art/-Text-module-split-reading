export enum SegmentType {
  NORMAL = 'Normal',
  ARGUMENT = 'Topic/Argument',
  EXAMPLE = 'Example',
  DISCUSSION = 'Discussion',
  CONCLUSION = 'Conclusion'
}

export interface TextSegment {
  text: string;
  type: SegmentType;
}

export interface ChapterModule {
  id: string;
  subheading: string;
  summary: string;
  segments: TextSegment[];
}

export interface AnalysisResult {
  chapterTitle: string;
  mainIdea: string;
  thoughtProcess: string;
  modules: ChapterModule[];
}

export interface AnalysisState {
  isLoading: boolean;
  error: string | null;
  data: AnalysisResult | null;
}
