'use client';

import * as React from 'react';
import { useState, useCallback, useRef, ChangeEvent, DragEvent } from 'react';
import { cn } from '@/lib/utils';
import { Button } from './button';
import { Upload, X, FileText, Image, Loader2 } from 'lucide-react';

export const ALLOWED_MIME_TYPES = [
  'application/pdf',
  'image/png',
  'image/jpeg',
] as const;

export const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
export const MAX_FILES = 5;

export type AllowedMimeType = (typeof ALLOWED_MIME_TYPES)[number];

export interface FileWithPreview extends File {
  preview?: string;
  id: string;
}

interface FileUploadProps {
  files: FileWithPreview[];
  onFilesChange: (files: FileWithPreview[]) => void;
  maxFiles?: number;
  maxFileSize?: number;
  acceptedTypes?: readonly AllowedMimeType[];
  disabled?: boolean;
  className?: string;
}

function getFileIcon(type: string) {
  if (type === 'application/pdf') {
    return <FileText className="w-8 h-8 text-[var(--color-error)]" />;
  }
  return <Image className="w-8 h-8 text-[var(--color-primary)]" />;
}

function formatFileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function validateFiles(
  files: File[],
  maxFiles: number,
  maxFileSize: number,
  acceptedTypes: readonly AllowedMimeType[]
): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  if (files.length > maxFiles) {
    errors.push(`Maximum ${maxFiles} files allowed`);
  }

  for (const file of files) {
    if (file.size > maxFileSize) {
      errors.push(`${file.name}: File size exceeds ${maxFileSize / (1024 * 1024)}MB limit`);
    }
    if (!acceptedTypes.includes(file.type as AllowedMimeType)) {
      errors.push(`${file.name}: File type not allowed. Allowed: PDF, PNG, JPEG`);
    }
  }

  return { valid: errors.length === 0, errors };
}

export function FileUpload({
  files,
  onFilesChange,
  maxFiles = MAX_FILES,
  maxFileSize = MAX_FILE_SIZE,
  acceptedTypes = ALLOWED_MIME_TYPES,
  disabled = false,
  className,
}: FileUploadProps) {
  const [isDragActive, setIsDragActive] = useState(false);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const generateId = () => Math.random().toString(36).substring(2, 15);

  const createPreviews = useCallback((newFiles: File[]): FileWithPreview[] => {
    return newFiles.map((file) => {
      const fileWithPreview = file as FileWithPreview;
      fileWithPreview.id = generateId();
      if (file.type.startsWith('image/')) {
        fileWithPreview.preview = URL.createObjectURL(file);
      }
      return fileWithPreview;
    });
  }, []);

  const handleFiles = useCallback(
    (newFiles: File[]) => {
      const validation = validateFiles(newFiles, maxFiles, maxFileSize, acceptedTypes);
      if (!validation.valid) {
        setValidationErrors(validation.errors);
        return;
      }

      setValidationErrors([]);
      const filesWithPreviews = createPreviews(newFiles);
      const updatedFiles = [...files, ...filesWithPreviews].slice(0, maxFiles);
      onFilesChange(updatedFiles);
    },
    [files, onFilesChange, createPreviews, maxFiles, maxFileSize, acceptedTypes]
  );

  const onDrop = useCallback(
    (e: DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragActive(false);

      if (disabled) return;

      const droppedFiles = Array.from(e.dataTransfer.files);
      handleFiles(droppedFiles);
    },
    [disabled, handleFiles]
  );

  const onDragOver = useCallback(
    (e: DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.stopPropagation();
      if (!disabled) setIsDragActive(true);
    },
    [disabled]
  );

  const onDragLeave = useCallback(
    (e: DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragActive(false);
    },
    []
  );

  const onFileInputChange = useCallback(
    (e: ChangeEvent<HTMLInputElement>) => {
      const selectedFiles = Array.from(e.target.files || []);
      handleFiles(selectedFiles);
      if (e.target) e.target.value = '';
    },
    [handleFiles]
  );

  const removeFile = useCallback(
    (fileId: string) => {
      if (disabled) return;
      const updatedFiles = files.filter((f) => f.id !== fileId);
      onFilesChange(updatedFiles);
    },
    [disabled, files, onFilesChange]
  );

  const availableSlots = maxFiles - files.length;

  return (
    <div className={cn('w-full', className)}>
      <div
        className={cn(
          'relative flex flex-col items-center justify-center p-6 border-2 rounded-xl transition-colors',
          'cursor-pointer',
          disabled
            ? 'opacity-50 cursor-not-allowed border-[var(--color-border)] bg-[var(--color-surface)]'
            : isDragActive
            ? 'border-[var(--color-primary)] bg-[var(--color-primary-bg)]'
            : 'border-[var(--color-border)] bg-[var(--color-surface)] hover:border-[var(--color-primary)] hover:bg-[var(--color-primary-bg)]'
        )}
        onDrop={onDrop}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onClick={() => !disabled && fileInputRef.current?.click()}
        role="button"
        tabIndex={disabled ? -1 : 0}
        onKeyDown={(e) => {
          if ((e.key === 'Enter' || e.key === ' ') && !disabled) {
            e.preventDefault();
            fileInputRef.current?.click();
          }
        }}
        aria-label={disabled ? 'File upload disabled' : 'Dropzone for file upload'}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept={acceptedTypes.join(',')}
          onChange={onFileInputChange}
          disabled={disabled}
          className="sr-only"
          aria-label="File upload input"
        />
        <Upload className="w-10 h-10 text-[var(--color-text-muted)] mb-3" aria-hidden="true" />
        <p className="text-center text-[var(--color-text)] font-medium">
          {isDragActive ? 'Drop files here...' : 'Drag & drop files here, or click to select'}
        </p>
        <p className="text-center text-sm text-[var(--color-text-muted)] mt-1">
          {availableSlots > 0
            ? `Up to ${availableSlots} file${availableSlots > 1 ? 's' : ''} (PDF, PNG, JPEG, max ${maxFileSize / (1024 * 1024)}MB each)`
            : 'Maximum files reached'}
        </p>
      </div>

      {validationErrors.length > 0 && (
        <div className="mt-3 p-3 text-sm text-[var(--color-error)] bg-[var(--color-error-bg)] border border-[var(--color-error-border)] rounded-lg" role="alert">
          <ul className="list-disc list-inside space-y-1">
            {validationErrors.map((err, i) => (
              <li key={i}>{err}</li>
            ))}
          </ul>
        </div>
      )}

      {files.length > 0 && (
        <div className="mt-4 space-y-2" role="list" aria-label="Uploaded files">
          {files.map((file) => (
            <div
              key={file.id}
              className="flex items-center justify-between p-3 bg-[var(--color-surface)] border border-[var(--color-border)] rounded-lg"
              role="listitem"
            >
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <div className="flex-shrink-0 w-10 h-10 rounded-lg flex items-center justify-center" style={{ backgroundColor: `var(--color-${file.type === 'application/pdf' ? 'error' : 'primary'}-bg)` }}>
                  {getFileIcon(file.type)}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[var(--color-text)] truncate" title={file.name}>
                    {file.name}
                  </p>
                  <p className="text-xs text-[var(--color-text-muted)]">{formatFileSize(file.size)}</p>
                </div>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => removeFile(file.id)}
                disabled={disabled}
                aria-label={`Remove ${file.name}`}
                className="text-[var(--color-error)] hover:bg-[var(--color-error-bg)]"
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}