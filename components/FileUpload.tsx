import React, { useState, useCallback, useRef } from 'react';
import { FileData } from '../types';

interface FileUploadProps {
  onFileChange: (fileData: FileData) => void;
}

export const FileUpload: React.FC<FileUploadProps> = ({ onFileChange }) => {
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback((file: File) => {
    if (!file) {
      setError('No file selected.');
      return;
    }

    if (!file.type.startsWith('audio/') && !file.type.startsWith('video/')) {
      setError('Invalid file type. Please upload an audio or video file.');
      return;
    }

    // Limit file size to 50MB for demonstration to avoid long uploads/API calls
    const MAX_FILE_SIZE_MB = 50;
    if (file.size > MAX_FILE_SIZE_MB * 1024 * 1024) {
      setError(`File size exceeds ${MAX_FILE_SIZE_MB}MB limit. Please upload a smaller file.`);
      return;
    }

    setError(null);

    const reader = new FileReader();
    reader.onload = (event) => {
      if (event.target && typeof event.target.result === 'string') {
        onFileChange({
          name: file.name,
          type: file.type,
          size: file.size,
          base64: event.target.result,
        });
      }
    };
    reader.onerror = () => {
      setError('Failed to read file.');
    };
    reader.readAsDataURL(file);
  }, [onFileChange]);

  const handleDragEnter = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setDragging(false);
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
  }, []);

  const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setDragging(false);

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFile(e.dataTransfer.files[0]);
      e.dataTransfer.clearData();
    }
  }, [handleFile]);

  const handleFileInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      handleFile(e.target.files[0]);
    }
  }, [handleFile]);

  const handleClick = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  return (
    <div
      className={`relative w-full max-w-2xl p-8 border-4 border-dashed rounded-lg cursor-pointer transition-colors duration-200
        ${dragging ? 'border-blue-500 bg-blue-900/20' : 'border-gray-600 hover:border-blue-500 bg-gray-800'}
        flex flex-col items-center justify-center text-center`}
      onDragEnter={handleDragEnter}
      onDragLeave={handleDragLeave}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
      onClick={handleClick}
      role="button"
      tabIndex={0}
      aria-label="Upload media file"
    >
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileInputChange}
        className="hidden"
        accept="audio/*,video/*"
      />
      <svg
        className={`w-16 h-16 mb-4 ${dragging ? 'text-blue-400' : 'text-gray-400'}`}
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="2"
          d="M7 16a4 4 0 01-.88-7.903A5 5 0 0115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
        ></path>
      </svg>
      <p className={`text-lg md:text-xl font-semibold ${dragging ? 'text-blue-300' : 'text-gray-200'}`}>
        Drag & Drop your media here, or <span className="text-blue-400 hover:underline">click to upload</span>
      </p>
      <p className="mt-2 text-sm text-gray-400">
        (Audio: MP3, WAV; Video: MP4, MOV - Max 50MB for demo)
      </p>
      {error && <p className="text-red-400 mt-4 text-sm" role="alert">{error}</p>}
    </div>
  );
};