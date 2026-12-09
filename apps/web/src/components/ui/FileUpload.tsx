'use client';

import { useCallback, useRef, useState, DragEvent, ChangeEvent } from 'react';
import { validateFiles, ALLOWED_MIME_TYPES, MAX_FILE_SIZE, MAX_FILES, type FileWithPreview, type AllowedMimeType } from '@/lib/validation';
import { Alert } from './Alert';

interface FileUploadProps {
  files: FileWithPreview[];
  onFilesChange: (files: FileWithPreview[]) => void;
  maxFiles?: number;
  maxFileSize?: number;
  acceptedTypes?: readonly AllowedMimeType[];
  disabled?: boolean;
  testId?: string;
}

export function FileUpload({
  files,
  onFilesChange,
  maxFiles = MAX_FILES,
  maxFileSize = MAX_FILE_SIZE,
  acceptedTypes = ALLOWED_MIME_TYPES as readonly AllowedMimeType[],
  disabled = false,
  testId,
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
      const validation = validateFiles(newFiles);
      if (!validation.valid) {
        setValidationErrors(validation.errors);
        return;
      }

      setValidationErrors([]);
      const filesWithPreviews = createPreviews(newFiles);
      const updatedFiles = [...files, ...filesWithPreviews].slice(0, maxFiles);
      onFilesChange(updatedFiles);
    },
    [files, onFilesChange, createPreviews, maxFiles]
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

  const onDragOver = useCallback((e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!disabled) setIsDragActive(true);
  }, [disabled]);

  const onDragLeave = useCallback((e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);
  }, []);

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
      const fileToRemove = files.find((f) => f.id === fileId);
      if (fileToRemove?.preview) {
        URL.revokeObjectURL(fileToRemove.preview);
      }
      onFilesChange(files.filter((f) => f.id !== fileId));
    },
    [files, onFilesChange]
  );

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const getFileIcon = (type: string) => {
    if (type === 'application/pdf') {
      return (
        <svg className="w-8 h-8 text-[var(--color-error)]" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8l-6-6zm-2 16H8v-2h4v2zm0-4H8v-2h4v2zm0-4H8V8h4v2z" />
        </svg>
      );
    }
    return (
      <svg className="w-8 h-8 text-[var(--color-primary)]" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M21 19V5c0-1.1-.9-2-2-2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2zM8.5 13.5l2.5 3.01L14.5 12l4.5 6H5l3.5-4.5z" />
      </svg>
    );
  };

  return (
    <div className="w-full">
      <div
        className={`
          border-2 border-dashed rounded-xl p-6 text-center transition-all duration-150
          ${isDragActive ? 'border-[var(--color-primary)] bg-[var(--color-primary-bg)]' : 'border-[var(--color-border)]'}
          ${disabled ? 'opacity-50 cursor-not-allowed' : 'hover:border-[var(--color-primary)]'}
        `}
        onDrop={onDrop}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        role="button"
        tabIndex={disabled ? -1 : 0}
        onKeyDown={(e) => {
          if (!disabled && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            fileInputRef.current?.click();
          }
        }}
        aria-label="Área de upload de arquivos"
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept={acceptedTypes.join(',')}
          onChange={onFileInputChange}
          disabled={disabled || files.length >= maxFiles}
          className="sr-only"
          aria-label="Selecionar arquivos"
          data-testid={testId}
        />

        <div className="space-y-3">
          <div className="flex justify-center">
            <div className={`
              w-16 h-16 rounded-full flex items-center justify-center mx-auto
              ${isDragActive ? 'bg-[var(--color-primary-light)] text-[var(--color-primary)]' : 'bg-[var(--color-surface-hover)] text-[var(--color-text-muted)]'}
            `}>
              <svg
                className="w-8 h-8"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
                />
              </svg>
            </div>
          </div>

          <div>
            <p className="text-sm font-medium text-[var(--color-text)]">
              {isDragActive ? 'Solte os arquivos aqui...' : 'Arraste e solte arquivos aqui, ou clique para selecionar'}
            </p>
            <p className="text-xs text-[var(--color-text-muted)] mt-1">
              {acceptedTypes.map((t) => t.split('/')[1]?.toUpperCase() ?? t).join(', ')} · Máx {maxFileSize / (1024 * 1024)}MB cada · Até {maxFiles} arquivos
            </p>
          </div>
        </div>
      </div>

      {validationErrors.length > 0 && (
        <Alert variant="error" title="Erro na validação" className="mt-4">
          <ul className="list-disc list-inside space-y-1 text-sm">
            {validationErrors.map((error, index) => (
              <li key={index}>{error}</li>
            ))}
          </ul>
        </Alert>
      )}

      {files.length > 0 && (
        <div className="mt-4 space-y-2" role="list" aria-label="Arquivos selecionados">
          {files.map((file) => (
            <div
              key={file.id}
              className="flex items-center justify-between p-3 bg-[var(--color-surface-hover)] rounded-xl border border-[var(--color-border)]"
              role="listitem"
            >
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <div className="flex-shrink-0">{getFileIcon(file.type)}</div>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[var(--color-text)] truncate" title={file.name}>
                    {file.name}
                  </p>
                  <p className="text-xs text-[var(--color-text-muted)]">{formatFileSize(file.size)}</p>
                </div>
                {file.preview && (
                  <a
                    href={file.preview}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-shrink-0 p-1 text-[var(--color-text-muted)] hover:text-[var(--color-text)] transition-colors"
                    aria-label={`Visualizar ${file.name}`}
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                    </svg>
                  </a>
                )}
              </div>
              <button
                type="button"
                onClick={() => removeFile(file.id)}
                className="flex-shrink-0 p-1.5 text-[var(--color-text-muted)] hover:text-[var(--color-error)] hover:bg-[var(--color-error-bg)] rounded-lg transition-colors"
                aria-label={`Remover ${file.name}`}
                disabled={disabled}
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          ))}
        </div>
      )}

      {files.length >= maxFiles && (
        <p className="mt-2 text-xs text-[var(--color-text-muted)] text-center">
          Máximo de {maxFiles} arquivos atingido.
        </p>
      )}
    </div>
  );
}