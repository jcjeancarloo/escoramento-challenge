'use client';

import { HTMLAttributes, forwardRef } from 'react';

interface SkeletonProps extends HTMLAttributes<HTMLDivElement> {
  variant?: 'text' | 'circular' | 'rectangular';
  width?: string | number;
  height?: string | number;
  animation?: 'pulse' | 'wave' | 'none';
}

export const Skeleton = forwardRef<HTMLDivElement, SkeletonProps>(
  ({ className = '', variant = 'text', width, height, animation = 'pulse', ...props }, ref) => {
    const baseStyles = `
      bg-[var(--color-border)]
      rounded
      overflow-hidden
      ${animation === 'pulse' ? 'animate-pulse' : animation === 'wave' ? 'animate-[shimmer_1.5s_infinite]' : ''}
    `;

    const variantStyles = {
      text: 'h-4 rounded',
      circular: 'rounded-full',
      rectangular: 'rounded-xl',
    };

    const sizeStyles = `
      ${width ? `w-[${width}]` : 'w-full'}
      ${height ? `h-[${height}]` : ''}
    `;

    return (
      <div
        ref={ref}
        className={`${baseStyles} ${variantStyles[variant]} ${sizeStyles} ${className}`}
        {...props}
        aria-hidden="true"
      />
    );
  }
);

Skeleton.displayName = 'Skeleton';

export function SkeletonText({ lines = 3, className = '', ...props }: Omit<SkeletonProps, 'variant'> & { lines?: number }) {
  return (
    <div className={`space-y-2 ${className}`} {...props}>
      {Array.from({ length: lines }, (_, i) => (
        <Skeleton key={i} variant="text" width={i === lines - 1 ? '60%' : '100%'} />
      ))}
    </div>
  );
}

export function SkeletonCard({ className = '', ...props }: Omit<SkeletonProps, 'variant'>) {
  return (
    <div className={`bg-[var(--color-surface)] rounded-2xl shadow-sm border border-[var(--color-border)] overflow-hidden ${className}`} {...props}>
      <Skeleton variant="rectangular" height="200" className="w-full" />
      <div className="p-6 space-y-4">
        <SkeletonText lines={1} width="30%" />
        <SkeletonText lines={3} />
      </div>
    </div>
  );
}

export function SkeletonTable({ rows = 5, columns = 5, className = '', ...props }: Omit<SkeletonProps, 'variant'> & { rows?: number; columns?: number }) {
  return (
    <div className={`overflow-x-auto ${className}`} {...props}>
      <table className="w-full" role="table">
        <thead>
          <tr>
            {Array.from({ length: columns }, (_, i) => (
              <th key={i} className="px-4 py-3 text-left text-xs font-medium text-[var(--color-text-muted)] uppercase tracking-wider">
                <Skeleton variant="text" width="80%" height="1rem" />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: rows }, (_, rowIndex) => (
            <tr key={rowIndex}>
              {Array.from({ length: columns }, (_, colIndex) => (
                <td key={colIndex} className="px-4 py-3">
                  <Skeleton variant="text" width={colIndex === 0 ? '40%' : '60%'} height="1rem" />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function SkeletonForm({ fields = 4, className = '', ...props }: Omit<SkeletonProps, 'variant'> & { fields?: number }) {
  return (
    <div className={`space-y-4 ${className}`} {...props}>
      {Array.from({ length: fields }, (_, i) => (
        <div key={i} className="space-y-1">
          <Skeleton variant="text" width="25%" height="0.875rem" />
          <Skeleton variant="rectangular" height="2.5rem" />
        </div>
      ))}
    </div>
  );
}

export function SkeletonDetailRow({ className = '', ...props }: Omit<SkeletonProps, 'variant'>) {
  return (
    <div className={`grid grid-cols-1 sm:grid-cols-2 gap-4 ${className}`} {...props}>
      <div className="space-y-1">
        <Skeleton variant="text" width="30%" height="0.75rem" />
        <Skeleton variant="text" width="60%" height="1rem" />
      </div>
      <div className="space-y-1">
        <Skeleton variant="text" width="30%" height="0.75rem" />
        <Skeleton variant="text" width="60%" height="1rem" />
      </div>
    </div>
  );
}