'use client';

import React, { HTMLAttributes, forwardRef, useMemo, isValidElement, cloneElement } from 'react';

interface AvatarProps extends HTMLAttributes<HTMLDivElement> {
  src?: string | null;
  alt?: string;
  name?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  shape?: 'circle' | 'square';
}

function getInitials(name: string): string {
  return name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

const AVATAR_COLORS: string[] = [
  'bg-[var(--color-primary)]',
  'bg-[var(--color-success)]',
  'bg-[var(--color-warning)]',
  'bg-[var(--color-error)]',
  'bg-[var(--color-info)]',
  'bg-purple-500',
  'bg-pink-500',
  'bg-indigo-500',
  'bg-teal-500',
  'bg-orange-500',
];

function getColorFromName(name: string | undefined): string {
  if (!name) {
    return AVATAR_COLORS[0]!;
  }

  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  const color = AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length]!;
  return color;
}

const sizeClasses = {
  xs: 'w-6 h-6 text-xs',
  sm: 'w-8 h-8 text-sm',
  md: 'w-10 h-10 text-base',
  lg: 'w-12 h-12 text-lg',
  xl: 'w-16 h-16 text-xl',
};

export const Avatar = forwardRef<HTMLDivElement, AvatarProps>(
  ({ className = '', src, alt, name, size = 'md', shape = 'circle', ...props }, ref) => {
    const shapeClass = shape === 'circle' ? 'rounded-full' : 'rounded-xl';
    const sizeClass = sizeClasses[size];
    const bgColor = useMemo(() => getColorFromName(name), [name]);
    const initials = useMemo(() => (name ? getInitials(name) : '?'), [name]);

    const hasImage = src && src.length > 0;

    return (
      <div
        ref={ref}
        className={`inline-flex items-center justify-center overflow-hidden ${shapeClass} ${sizeClass} ${bgColor} text-[var(--color-text-on-primary)] font-medium ${className}`}
        {...props}
      >
        {hasImage ? (
          <img
            src={src}
            alt={alt || name || 'Avatar'}
            className="w-full h-full object-cover"
            loading="lazy"
          />
        ) : (
          <span aria-hidden="true">{initials}</span>
        )}
      </div>
    );
  }
);

Avatar.displayName = 'Avatar';

export interface AvatarGroupProps extends HTMLAttributes<HTMLDivElement> {
  max?: number;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  children: React.ReactNode;
}

function getShapeClass(): string {
  return 'rounded-full';
}

export function AvatarGroup({ className = '', max = 5, size = 'md', children, ...props }: AvatarGroupProps) {
  const childrenArray = React.Children.toArray(children);
  const visibleChildren = childrenArray.slice(0, max);
  const remainingCount = childrenArray.length - max;

  return (
    <div className={`flex -space-x-2 ${className}`} {...props} aria-label={`${childrenArray.length} usuários`}>
      {visibleChildren.map((child, index) => {
        if (!isValidElement(child)) return <React.Fragment key={index}>{child}</React.Fragment>;
        return (
          <div key={index} className="relative z-[auto]">
            {cloneElement(child as React.ReactElement<any>, { size })}
          </div>
        );
      })}
      {remainingCount > 0 && (
        <div
          className={`
            inline-flex items-center justify-center border-2 border-[var(--color-surface)]
            ${getShapeClass()} ${sizeClasses[size]}
            bg-[var(--color-surface-hover)] text-[var(--color-text-muted)] font-medium
          `}
          aria-label={`${remainingCount} mais usuários`}
        >
          +{remainingCount}
        </div>
      )}
    </div>
  );
}