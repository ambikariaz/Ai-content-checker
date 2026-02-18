import React, { useEffect, useState, useRef, useCallback } from 'react';
import { Segment, SuggestedAudio } from '../types';

interface ContentPlayerProps {
  mediaUrl: string;
  mediaType: string;
  copyrightedSegments: Segment[];
  suggestedAudioAlternatives: SuggestedAudio[]; // Added to provide context for tooltips
  playerRef: React.RefObject<HTMLAudioElement | HTMLVideoElement>;
  onTimeUpdate: () => void;
  currentTime: number;
}

export const ContentPlayer: React.FC<ContentPlayerProps> = ({
  mediaUrl,
  mediaType,
  copyrightedSegments,
  suggestedAudioAlternatives,
  playerRef,
  onTimeUpdate,
  currentTime,
}) => {
  const [duration, setDuration] = useState(0);
  const progressBarRef = useRef<HTMLDivElement>(null);

  const isVideo = mediaType.startsWith('video/');

  const handleLoadedMetadata = useCallback(() => {
    if (playerRef.current) {
      setDuration(playerRef.current.duration);
    }
  }, [playerRef]);

  const handleProgressBarClick = useCallback((event: React.MouseEvent<HTMLDivElement>) => {
    if (playerRef.current && progressBarRef.current) {
      const clickX = event.clientX - progressBarRef.current.getBoundingClientRect().left;
      const newTime = (clickX / progressBarRef.current.offsetWidth) * duration;
      playerRef.current.currentTime = newTime;
    }
  }, [playerRef, duration]);

  useEffect(() => {
    const player = playerRef.current;
    if (player) {
      player.addEventListener('loadedmetadata', handleLoadedMetadata);
      player.addEventListener('timeupdate', onTimeUpdate);
      return () => {
        player.removeEventListener('loadedmetadata', handleLoadedMetadata);
        player.removeEventListener('timeupdate', onTimeUpdate);
      };
    }
  }, [playerRef, handleLoadedMetadata, onTimeUpdate]);

  const formatTime = (seconds: number) => {
    if (isNaN(seconds) || seconds < 0) return '00:00';
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = Math.floor(seconds % 60);
    return `${minutes.toString().padStart(2, '0')}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  const getSegmentTooltip = (segment: Segment, index: number) => {
    const suggestions = suggestedAudioAlternatives.find(s => s.segment === segment)?.suggestions;
    let tooltip = `${segment.description} (${formatTime(segment.startTime)} - ${formatTime(segment.endTime)})`;
    if (segment.reason) {
      tooltip += `\nReason: ${segment.reason}`;
    }
    if (suggestions && suggestions.length > 0) {
      tooltip += `\nSuggestions: ${suggestions.join(', ')}`;
    }
    return tooltip;
  };

  return (
    <div className="bg-gray-700 p-6 rounded-lg shadow-md" aria-label="Content Player and Timeline">
      <h2 className="text-2xl font-bold mb-4 text-blue-300">Content Playback</h2>
      <div className="relative w-full bg-gray-900 rounded-lg overflow-hidden">
        {isVideo ? (
          <video
            ref={playerRef as React.RefObject<HTMLVideoElement>}
            src={mediaUrl}
            controls
            className="w-full h-auto max-h-[500px] object-contain rounded-t-lg bg-black"
            aria-label="Video player"
          >
            Your browser does not support the video tag.
          </video>
        ) : (
          <audio
            ref={playerRef as React.RefObject<HTMLAudioElement>}
            src={mediaUrl}
            controls
            className="w-full rounded-t-lg"
            aria-label="Audio player"
          >
            Your browser does not support the audio tag.
          </audio>
        )}
      </div>

      <div className="mt-4">
        <div
          ref={progressBarRef}
          className="relative w-full h-2 bg-gray-500 rounded-full cursor-pointer overflow-hidden group"
          onClick={handleProgressBarClick}
          role="progressbar"
          aria-valuenow={currentTime}
          aria-valuemin={0}
          aria-valuemax={duration}
          aria-label="Playback progress bar"
        >
          <div
            className="absolute h-full bg-blue-500 rounded-full"
            style={{ width: `${(currentTime / duration) * 100}%` }}
          ></div>
          {copyrightedSegments.map((segment, index) => {
            const left = (segment.startTime / duration) * 100;
            const width = ((segment.endTime - segment.startTime) / duration) * 100;
            // Ensure width and left are valid numbers before rendering
            if (isNaN(left) || isNaN(width) || width <= 0) return null;

            return (
              <div
                key={`segment-${index}`}
                className="absolute h-full bg-red-600 opacity-70 group-hover:opacity-100 transition-opacity duration-150"
                style={{ left: `${left}%`, width: `${width}%` }}
                title={getSegmentTooltip(segment, index)}
                aria-label={`Potentially copyrighted segment from ${formatTime(segment.startTime)} to ${formatTime(segment.endTime)}`}
              ></div>
            );
          })}
        </div>
        <div className="flex justify-between text-sm text-gray-300 mt-2">
          <span aria-live="polite">Current Time: {formatTime(currentTime)}</span>
          <span>Total Duration: {formatTime(duration)}</span>
        </div>
      </div>

      {copyrightedSegments.length > 0 && (
        <p className="text-red-300 text-sm mt-4 text-center" role="status">
          Red sections in the timeline indicate potentially copyrighted content (simulated). Hover for details.
        </p>
      )}
    </div>
  );
};