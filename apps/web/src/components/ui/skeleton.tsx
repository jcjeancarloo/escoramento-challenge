'use client';

import { cn } from '@/lib/utils';

interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'text' | 'circular' | 'rectangular';
  width?: string | number;
  height?: string | number;
}

function Skeleton({
  className,
  variant = 'text',
  width,
  height,
  ...props
}: SkeletonProps) {
  return (
    <div
      className={cn(
        'animate-pulse rounded-xl bg-[var(--color-border)]',
        {
          'h-4 w-full': variant === 'text',
          'rounded-full': variant === 'circular',
          'rounded-lg': variant === 'rectangular',
        },
        className
      )}
      style={{
        width: width ? (typeof width === 'number' ? `${width}px` : width) : undefined,
        height: height ? (typeof height === 'number' ? `${height}px` : height) : undefined,
      }}
      {...props}
    />
  );
}

export function SkeletonText({ lines = 3, className, ...props }: Omit<SkeletonProps, 'variant'> & { lines?: number }) {
  return (
    <div className={cn('space-y-2', className)} {...props}>
      {Array.from({ length: lines }, (_, i) => (
        <Skeleton key={i} variant="text" width={i === lines - 1 ? '60%' : '100%' } />
      ))}
    </div>
  );
}

export function SkeletonCard({ className, ...props }: Omit<SkeletonProps, 'variant'>) {
  return (
    <div className={cn('bg-[var(--color-surface)] rounded-2xl shadow-sm border border-[var(--color-border)] overflow-hidden', className)} {...props}>
      <Skeleton variant="rectangular" height="200" className="w-full" />
      <div className="p-6 space-y-4">
        <Skeleton variant="text" width="30%" />
        <Skeleton variant="text" />
        <Skeleton variant="text" width="80%" />
      </div>
    </div>
  );
}

export function SkeletonTable({ rows = 5, columns = 5, className, ...props }: Omit<SkeletonProps, 'variant'> & { rows?: number; columns?: number }) {
  return (
    <div className={cn('overflow-x-auto rounded-xl border border-[var(--color-border)]', className)} {...props}>
      <table className="w-full text-sm">
        <thead className="bg-[var(--color-surface-hover)] border-b border-[var(--color-border)]">
          <tr>
            {Array.from({ length: columns }, (_, i) => (
              <th key={i} className="px-4 py-3 text-left text-xs font-semibold text-[var(--color-text-muted)] uppercase tracking-wider">
                <Skeleton variant="text" width="80%" />
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--color-border)]">
          {Array.from({ length: rows }, (_, rowIndex) => (
            <tr key={rowIndex} className="hover:bg-[var(--color-surface-hover)]">
              {Array.from({ length: columns }, (_, colIndex) => (
                <td key={colIndex} className="px-4 py-3 text-[var(--color-text)]">
                  <Skeleton variant="text" width="100%" height="1rem" />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function SkeletonForm({ fields = 5, className, ...props }: Omit<SkeletonProps, 'variant'> & { fields?: number }) {
  return (
    <div className={cn('space-y-5', className)} {...props}>
      {Array.from({ length: fields }, (_, i) => (
        <div key={i} className="space-y-1.5">
          <Skeleton variant="text" width="30%" height="0.875rem" />
          <Skeleton variant="text" width="100%" height="2.5rem" />
        </div>
      ))}
    </div>
  );
}

export function SkeletonDetailRow({ className, ...props }: Omit<SkeletonProps, 'variant'>) {
  return (
    <div className={cn('flex items-center gap-4 p-4 bg-[var(--color-surface-hover)] rounded-lg', className)} {...props}>
      <Skeleton variant="circular" width="48" height="48" />
      <div className="flex-1 space-y-2">
        <Skeleton variant="text" width="40%" />
        <Skeleton variant="text" width="60%" />
      </div>
    </div>
  );
}

export { Skeleton };