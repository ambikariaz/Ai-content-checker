import React, { useState, useCallback, useRef } from 'react';
import { GoogleGenAI } from '@google/genai';
import { FileUpload } from './components/FileUpload';
import { ContentPlayer } from './components/ContentPlayer';
import { AnalysisResults } from './components/AnalysisResults';
import { Button } from './components/Button';
import { analyzeContent, suggestSafeAudio } from './services/geminiService';
import { FileData, AnalysisReport, SuggestedAudio, MediaPart, Segment } from './types';

// Helper function to decode base64 for audio/video playback in the browser
function base64ToBlobUrl(base64: string, mimeType: string): string {
  const binary = atob(base64);
  const array = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    array[i] = binary.charCodeAt(i);
  }
  const blob = new Blob([array], { type: mimeType });
  return URL.createObjectURL(blob);
}

const App: React.FC = () => {
  const [fileData, setFileData] = useState<FileData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [analysisReport, setAnalysisReport] = useState<AnalysisReport | null>(null);
  const audioPlayerRef = useRef<HTMLAudioElement | HTMLVideoElement>(null);
  const [currentTime, setCurrentTime] = useState(0);

  const handleFileChange = useCallback((data: FileData) => {
    setFileData(data);
    setError(null);
    setAnalysisReport(null);
  }, []);

  const handleTimeUpdate = useCallback(() => {
    if (audioPlayerRef.current) {
      setCurrentTime(audioPlayerRef.current.currentTime);
    }
  }, []);

  const simulateCopyrightDetection = useCallback(async (geminiDescription: string): Promise<Segment[]> => {
    // This is a SIMULATED copyright detection. In a real app, this would involve
    // complex audio/video fingerprinting against a copyright database.
    // For demonstration, we'll look for keywords indicating music.
    const copyrightedSegments: Segment[] = [];
    const musicKeywords = ['music', 'song', 'track', 'melody', 'instrumental', 'jingle', 'tune'];
    const descriptionLower = geminiDescription.toLowerCase();

    // Generate random start times and durations for demonstration
    // In a real system, these would be precise timestamps from an actual detection engine
    const totalDurationEstimate = 300; // Assume a max duration for a typical short content piece for random segment generation

    for (const keyword of musicKeywords) {
      if (descriptionLower.includes(keyword)) {
        // Create 1 to 3 random segments if a music keyword is found
        const numSegments = Math.floor(Math.random() * 3) + 1; // 1 to 3 segments
        for (let i = 0; i < numSegments; i++) {
          const startTime = Math.random() * (totalDurationEstimate - 60); // Start at least 60s before end
          const duration = 20 + Math.random() * 40; // 20-60 seconds long
          const endTime = Math.min(startTime + duration, totalDurationEstimate); // Ensure it doesn't exceed total estimate

          copyrightedSegments.push({
            startTime: parseFloat(startTime.toFixed(2)),
            endTime: parseFloat(endTime.toFixed(2)),
            description: `Detected potential background ${keyword}.`,
            reason: 'Simulated: Based on textual analysis identifying music keywords. Actual copyright status requires advanced fingerprinting.',
          });
        }
      }
    }


    // Sort by start time and merge overlapping segments for a cleaner report
    copyrightedSegments.sort((a, b) => a.startTime - b.startTime);
    const mergedSegments: Segment[] = [];
    if (copyrightedSegments.length > 0) {
      let current = { ...copyrightedSegments[0] };
      for (let i = 1; i < copyrightedSegments.length; i++) {
        const next = copyrightedSegments[i];
        if (next.startTime <= current.endTime + 5) { // Allow a 5-second gap for merging
          current.endTime = Math.max(current.endTime, next.endTime);
          current.description = `${current.description.split(',')[0]}, ${next.description.toLowerCase()}`; // Keep primary description, append new keywords
        } else {
          mergedSegments.push(current);
          current = { ...next };
        }
      }
      mergedSegments.push(current);
    }

    return mergedSegments;
  }, []);

  const handleAnalyze = useCallback(async () => {
    if (!fileData) {
      setError('Please upload a file first.');
      return;
    }

    setLoading(true);
    setError(null);
    setAnalysisReport(null);

    try {
      const mediaPart: MediaPart = {
        inlineData: {
          mimeType: fileData.type,
          data: fileData.base64.split(',')[1], // Remove "data:mime/type;base64," prefix
        },
      };

      // Ensure a new GoogleGenAI instance is created for each API call to pick up latest API key
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });

      const geminiResponseText = await analyzeContent(ai, mediaPart);
      if (!geminiResponseText) {
        throw new Error('AI analysis failed to return content.');
      }

      const simulatedCopyrights = await simulateCopyrightDetection(geminiResponseText);

      const allSuggestedAudio: SuggestedAudio[] = [];
      // Generate suggestions for each detected segment
      for (const segment of simulatedCopyrights) {
        const suggested = await suggestSafeAudio(ai, segment.description);
        allSuggestedAudio.push({
          segment,
          suggestions: suggested || [],
        });
      }
      // Also generate a set of general suggestions if there are no specific segments or if needed
      if (simulatedCopyrights.length === 0) {
          const generalSuggestions = await suggestSafeAudio(ai, "general royalty-free background music");
          allSuggestedAudio.push({
              segment: { startTime: 0, endTime: 0, description: "General background music" }, // Dummy segment for general suggestions
              suggestions: generalSuggestions || [],
          });
      }


      const blobUrl = base64ToBlobUrl(fileData.base64.split(',')[1], fileData.type);

      setAnalysisReport({
        geminiDescription: geminiResponseText,
        copyrightedSegments: simulatedCopyrights,
        suggestedAudioAlternatives: allSuggestedAudio,
        mediaUrl: blobUrl,
        mediaType: fileData.type,
      });

    } catch (err: any) {
      console.error('Analysis error:', err);
      // Check for specific API key related errors
      if (err.message && err.message.includes('Requested entity was not found.')) {
        setError('API Key error: The selected API key might be invalid or not properly configured for this service. Please ensure you have a valid, paid GCP project API key and try again. A new GoogleGenAI instance created.');
        // If window.aistudio is available, prompt for API key selection
        if (window.aistudio && typeof window.aistudio.openSelectKey === 'function') {
          await window.aistudio.openSelectKey();
        }
      } else {
        setError(`Failed to analyze content: ${err.message || 'Unknown error'}. Please try again with a smaller file or different content.`);
      }
    } finally {
      setLoading(false);
    }
  }, [fileData, simulateCopyrightDetection]);

  const handleReset = useCallback(() => {
    setFileData(null);
    setLoading(false);
    setError(null);
    setAnalysisReport(null);
    setCurrentTime(0);
    if (audioPlayerRef.current) {
      audioPlayerRef.current.pause();
      audioPlayerRef.current.currentTime = 0;
    }
    // Revoke object URL to prevent memory leaks
    if (analysisReport?.mediaUrl) {
      URL.revokeObjectURL(analysisReport.mediaUrl);
    }
  }, [analysisReport]); // Added analysisReport to dependency array to revoke URL

  return (
    <div className="flex flex-col items-center justify-center min-h-screen p-4 md:p-8 w-full max-w-6xl">
      <h1 className="text-4xl md:text-5xl font-extrabold mb-6 text-center text-transparent bg-clip-text bg-gradient-to-r from-teal-400 to-blue-500">
        AI Content Checker
      </h1>
      <p className="text-lg md:text-xl text-gray-200 mb-8 text-center max-w-2xl">
        Scan your video/audio content for potentially copyrighted parts (simulated) and get suggestions for alternative safe audio.
        Ideal for bloggers and creators.
      </p>

      {!fileData && (
        <FileUpload onFileChange={handleFileChange} />
      )}

      {fileData && !analysisReport && !loading && (
        <div className="w-full max-w-xl bg-gray-800 rounded-lg shadow-xl p-6 flex flex-col items-center space-y-4">
          <p className="text-gray-300 text-center">
            File ready: <span className="font-semibold text-blue-300">{fileData.name}</span> ({(fileData.size / 1024 / 1024).toFixed(2)} MB)
          </p>
          <div className="flex space-x-4">
            <Button onClick={handleAnalyze} disabled={loading} className="bg-green-600 hover:bg-green-700">
              {loading ? 'Analyzing...' : 'Analyze Content'}
            </Button>
            <Button onClick={handleReset} variant="secondary">
              Upload New File
            </Button>
          </div>
          {error && <p className="text-red-400 text-center mt-4 text-sm">{error}</p>}
          <p className="text-sm text-gray-400 text-center mt-2">
            Disclaimer: Copyright detection in this app is for demonstration purposes only and is a simplified simulation. It does not provide legal advice or guarantee actual copyright status. Always consult legal professionals for copyright concerns. Processing large files may take time.
          </p>
          {window.aistudio && typeof window.aistudio.openSelectKey === 'function' && (
            <Button onClick={async () => await window.aistudio?.openSelectKey()} variant="primary" className="mt-4">
              Select API Key
            </Button>
          )}
        </div>
      )}

      {loading && (
        <div className="w-full max-w-xl bg-gray-800 rounded-lg shadow-xl p-8 flex flex-col items-center space-y-4">
          <div className="animate-spin rounded-full h-12 w-12 border-t-4 border-b-4 border-blue-500"></div>
          <p className="text-blue-300 text-xl font-medium">Analyzing content with AI...</p>
          <p className="text-gray-400 text-center text-sm">This may take a moment, especially for larger files.</p>
        </div>
      )}

      {analysisReport && (
        <div className="w-full max-w-6xl bg-gray-800 rounded-lg shadow-xl p-6 md:p-8 flex flex-col space-y-8">
          <ContentPlayer
            mediaUrl={analysisReport.mediaUrl}
            mediaType={analysisReport.mediaType}
            copyrightedSegments={analysisReport.copyrightedSegments}
            suggestedAudioAlternatives={analysisReport.suggestedAudioAlternatives} // Pass suggestions to player for tooltip
            playerRef={audioPlayerRef}
            onTimeUpdate={handleTimeUpdate}
            currentTime={currentTime}
          />

          <AnalysisResults
            geminiDescription={analysisReport.geminiDescription}
            copyrightedSegments={analysisReport.copyrightedSegments}
            suggestedAudioAlternatives={analysisReport.suggestedAudioAlternatives}
          />
          <div className="flex justify-center">
            <Button onClick={handleReset} className="bg-indigo-600 hover:bg-indigo-700">
              Analyze Another File
            </Button>
          </div>
        </div>
      )}

      {error && !loading && !fileData && ( // Only show global error if no file is selected and not loading
        <div className="w-full max-w-xl bg-red-800 rounded-lg shadow-xl p-6 flex flex-col items-center space-y-4">
          <p className="text-red-200 text-center font-bold">Error:</p>
          <p className="text-red-100 text-center text-sm">{error}</p>
          <Button onClick={handleReset} variant="secondary">
            Try Again
          </Button>
          {window.aistudio && typeof window.aistudio.openSelectKey === 'function' && (
            <Button onClick={async () => await window.aistudio?.openSelectKey()} variant="primary" className="mt-4">
              Select API Key
            </Button>
          )}
        </div>
      )}

    </div>
  );
};

export default App;