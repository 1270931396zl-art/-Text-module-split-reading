import { GoogleGenAI, Type, Schema } from "@google/genai";
import { AnalysisResult, SegmentType, ChapterModule } from "../types";

// --- Schemas ---

const segmentTypeSchema: Schema = {
  type: Type.STRING,
  enum: [
    SegmentType.NORMAL,
    SegmentType.ARGUMENT,
    SegmentType.EXAMPLE,
    SegmentType.DISCUSSION,
    SegmentType.CONCLUSION
  ]
};

const textSegmentSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    text: { type: Type.STRING },
    type: segmentTypeSchema
  },
  required: ["text", "type"]
};

const moduleSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    id: { type: Type.STRING },
    subheading: { type: Type.STRING },
    summary: { type: Type.STRING },
    segments: {
      type: Type.ARRAY,
      items: textSegmentSchema
    }
  },
  required: ["id", "subheading", "summary", "segments"]
};

// Schema for the first pass (Overview)
const overviewSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    chapterTitle: { type: Type.STRING, description: "Title of the book or chapter." },
    mainIdea: { type: Type.STRING, description: "Main idea summary." },
    thoughtProcess: { type: Type.STRING, description: "Comprehensive analysis of thought process." }
  },
  required: ["chapterTitle", "mainIdea", "thoughtProcess"]
};

// Schema for the second pass (Chunks)
const chunkAnalysisSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    modules: {
      type: Type.ARRAY,
      items: moduleSchema
    }
  },
  required: ["modules"]
};

// --- Helpers ---

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

// Split text into chunks of approximately targetSize characters, respecting paragraph boundaries
const splitTextIntoChunks = (text: string, targetSize: number = 25000): string[] => {
  const paragraphs = text.split(/\n\s*\n/);
  const chunks: string[] = [];
  let currentChunk = "";

  for (const para of paragraphs) {
    if ((currentChunk.length + para.length) > targetSize && currentChunk.length > 0) {
      chunks.push(currentChunk);
      currentChunk = "";
    }
    currentChunk += (currentChunk ? "\n\n" : "") + para;
  }
  if (currentChunk) {
    chunks.push(currentChunk);
  }
  return chunks;
};

// --- API Functions ---

const getAIClient = () => new GoogleGenAI({ apiKey: process.env.API_KEY });
const MODEL_ID = "gemini-2.5-flash";

export interface StreamUpdate {
  type: 'overview' | 'modules_chunk' | 'progress';
  data?: Partial<AnalysisResult>;
  progress?: { current: number; total: number };
}

export async function* analyzeBookStream(text: string): AsyncGenerator<StreamUpdate, void, unknown> {
  const ai = getAIClient();
  
  // 1. Overview Pass (Full Text - allowed by 1M context window)
  // We trim extremely large texts just in case, but 500k words is ~2.5MB, fits in 1M tokens easily.
  // Note: We only ask for high-level metadata here to keep output tokens low.
  try {
    yield { type: 'progress', progress: { current: 0, total: 100 } };
    
    const overviewPrompt = `
      You are an expert literary editor. Analyze the provided book/text.
      1. Identify the Title.
      2. Provide a Content Summary (Main Idea).
      3. Provide a Comprehensive Explanation (Thought Process) outlining the author's logic, progression, and significance.
      
      Do NOT split into modules yet. Return only the overview data.
      
      Text (truncated for overview if needed):
      ${text.slice(0, 5000000)}
    `;

    const overviewResponse = await ai.models.generateContent({
      model: MODEL_ID,
      contents: overviewPrompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: overviewSchema,
        temperature: 0.2,
      },
    });

    const overviewData = JSON.parse(overviewResponse.text || "{}");
    yield { 
      type: 'overview', 
      data: {
        chapterTitle: overviewData.chapterTitle,
        mainIdea: overviewData.mainIdea,
        thoughtProcess: overviewData.thoughtProcess,
        modules: []
      }
    };

  } catch (error) {
    console.error("Overview generation failed", error);
    throw new Error("Failed to generate book overview.");
  }

  // 2. Module Analysis Pass (Chunked)
  // We split the text to ensure the JSON output for modules (with annotated segments) 
  // doesn't exceed the max output token limit (8192).
  const chunks = splitTextIntoChunks(text, 20000); // ~20k chars per chunk
  
  for (let i = 0; i < chunks.length; i++) {
    const chunk = chunks[i];
    yield { type: 'progress', progress: { current: i + 1, total: chunks.length } };

    try {
      // Add a small delay to respect rate limits (especially for free tier)
      if (i > 0) await delay(2000);

      const chunkPrompt = `
        Analyze this section (Part ${i + 1} of ${chunks.length}) of the book.
        Split this specific text section into logical Content Divisions (Modules).
        For each module:
         - Create a Subheading.
         - Provide a Summary.
         - Split content into Segments and classify (Topic/Argument, Discussion, Example, Conclusion, Normal).
        
        Return JSON with a 'modules' array.
        
        Text Segment:
        ${chunk}
      `;

      const chunkResponse = await ai.models.generateContent({
        model: MODEL_ID,
        contents: chunkPrompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: chunkAnalysisSchema,
          temperature: 0.2,
        },
      });

      const chunkData = JSON.parse(chunkResponse.text || "{}");
      
      // Post-process IDs to ensure uniqueness across chunks
      const processedModules = (chunkData.modules || []).map((m: any, idx: number) => ({
        ...m,
        id: `chunk-${i}-mod-${idx}`
      }));

      yield {
        type: 'modules_chunk',
        data: { modules: processedModules }
      };

    } catch (error) {
      console.error(`Chunk ${i + 1} analysis failed`, error);
      // We continue to next chunk even if one fails, to salvage the rest
    }
  }
}

// Backward compatibility for simple calls if needed, but App will use stream
export const analyzeText = async (text: string): Promise<AnalysisResult> => {
  const iterator = analyzeBookStream(text);
  let finalResult: AnalysisResult = {
    chapterTitle: "",
    mainIdea: "",
    thoughtProcess: "",
    modules: []
  };

  for await (const update of iterator) {
    if (update.data) {
      if (update.type === 'overview') {
        finalResult = { ...finalResult, ...update.data } as AnalysisResult;
      } else if (update.type === 'modules_chunk') {
        finalResult.modules = [...finalResult.modules, ...(update.data.modules || [])];
      }
    }
  }
  return finalResult;
};
