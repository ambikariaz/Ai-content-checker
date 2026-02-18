import React from 'react';
import { Segment, SuggestedAudio } from '../types';

interface AnalysisResultsProps {
  geminiDescription: string;
  copyrightedSegments: Segment[];
  suggestedAudioAlternatives: SuggestedAudio[];
}

export const AnalysisResults: React.FC<AnalysisResultsProps> = ({
  geminiDescription,
  copyrightedSegments,
  suggestedAudioAlternatives,
}) => {
  const formatTime = (seconds: number) => {
    if (isNaN(seconds) || seconds < 0) return '00:00';
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = Math.floor(seconds % 60);
    return `${minutes.toString().padStart(2, '0')}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  const getSegmentSuggestions = (segment: Segment): string[] => {
    const found = suggestedAudioAlternatives.find(item => item.segment === segment);
    return found ? found.suggestions : [];
  };

  const generalSuggestions = suggestedAudioAlternatives.find(item => item.segment.description === "General background music")?.suggestions || [];


  return (
    <div className="bg-gray-700 p-6 rounded-lg shadow-md" aria-labelledby="analysis-report-heading">
      <h2 id="analysis-report-heading" className="text-2xl font-bold mb-4 text-blue-300">Analysis Report</h2>

      <section className="mb-6" aria-labelledby="ai-description-heading">
        <h3 id="ai-description-heading" className="text-xl font-semibold mb-2 text-gray-200">AI Content Description:</h3>
        <p className="text-gray-300 leading-relaxed whitespace-pre-wrap" aria-live="polite">{geminiDescription}</p>
      </section>

      <section className="mb-6" aria-labelledby="copyrighted-segments-heading">
        <h3 id="copyrighted-segments-heading" className="text-xl font-semibold mb-2 text-red-300">
          Potentially Copyrighted Segments (Simulated):
        </h3>
        {copyrightedSegments.length > 0 ? (
          <ul className="list-none space-y-4" role="list">
            {copyrightedSegments.map((segment, index) => (
              <li key={`copyright-${index}`} className="border-l-4 border-red-500 pl-4 py-2 bg-gray-800 rounded-lg">
                <p className="text-gray-300">
                  <span className="font-bold">Time:</span> {formatTime(segment.startTime)} - {formatTime(segment.endTime)}
                </p>
                <p className="text-gray-300">
                  <span className="font-bold">Description:</span> {segment.description}
                </p>
                {segment.reason && (
                  <p className="text-sm text-red-200 italic mt-1">{segment.reason}</p>
                )}
                <div className="mt-2 pl-2" aria-labelledby={`suggestions-for-segment-${index}`}>
                  <h4 id={`suggestions-for-segment-${index}`} className="font-semibold text-blue-300">Suggested Alternatives:</h4>
                  {getSegmentSuggestions(segment).length > 0 ? (
                    <ul className="list-disc list-inside ml-4 text-gray-400" role="list">
                      {getSegmentSuggestions(segment).map((suggestion, sIndex) => (
                        <li key={`suggestion-${index}-${sIndex}`}>{suggestion}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-gray-400 italic text-sm">No specific suggestions for this segment.</p>
                  )}
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-gray-400 italic" role="status">No potentially copyrighted segments identified in this simulation.</p>
        )}
      </section>

      <section className="mb-6" aria-labelledby="general-audio-suggestions-heading">
        <h3 id="general-audio-suggestions-heading" className="text-xl font-semibold mb-2 text-green-300">General Royalty-Free Audio Suggestions:</h3>
        <p className="text-gray-300 leading-relaxed">
            Based on the overall content and to proactively avoid copyright issues, consider exploring royalty-free music from these genres and styles. Always ensure you have the proper licenses for any third-party audio you use.
        </p>
        {generalSuggestions.length > 0 ? (
          <ul className="list-disc list-inside ml-4 mt-4 text-gray-300 space-y-1" role="list">
            {generalSuggestions.map((suggestion, index) => (
              <li key={`general-suggestion-${index}`}>{suggestion}</li>
            ))}
          </ul>
        ) : (
          <ul className="list-disc list-inside ml-4 mt-4 text-gray-300 space-y-1" role="list">
              <li>Electronic / Synthwave</li>
              <li>Acoustic Folk / Indie Pop</li>
              <li>Ambient / Chillwave</li>
              <li>Cinematic / Orchestral</li>
              <li>Upbeat / Corporate Background Music</li>
              <li>Lo-fi Hip Hop Beats</li>
              <li>Sound Effects (SFX) libraries</li>
          </ul>
        )}
      </section>

      <p className="text-sm text-gray-400 italic text-center mt-6" role="note">
        Note: The "copyrighted" segments are identified by a simplified keyword-based simulation.
        Always verify copyright status and licensing independently. This tool does not provide legal advice.
      </p>
    </div>
  );
};