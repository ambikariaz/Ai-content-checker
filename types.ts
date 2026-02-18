// types.ts

export interface FileData {
  name: string;
  type: string;
  size: number;
  base64: string;
}

export interface MediaPart {
  inlineData: {
    mimeType: string;
    data: string; // base64 encoded string
  };
}

export interface Segment {
  startTime: number;
  endTime: number;
  description: string;
  reason?: string;
}

export interface SuggestedAudio {
  segment: Segment;
  suggestions: string[];
}

export interface AnalysisReport {
  geminiDescription: string;
  copyrightedSegments: Segment[];
  suggestedAudioAlternatives: SuggestedAudio[];
  mediaUrl: string; // Blob URL for playback
  mediaType: string;
}