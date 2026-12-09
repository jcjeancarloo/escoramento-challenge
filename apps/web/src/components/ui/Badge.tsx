'use client';

import { HTMLAttributes, forwardRef } from 'react';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'primary' | 'success' | 'warning' | 'error' | 'info';
  size?: 'sm' | 'md' | 'lg';
  dot?: boolean;
  testId?: string;
}

const variantStyles = {
  default: 'bg-[var(--color-surface-hover)] text-[var(--color-text)] border border-[var(--color-border)]',
  primary: 'bg-[var(--color-primary-bg)] text-[var(--color-primary-text)] border border-[var(--color-primary-border)]',
  success: 'bg-[var(--color-success-bg)] text-[var(--color-success)] border border-[var(--color-success-border)]',
  warning: 'bg-[var(--color-warning-bg)] text-[var(--color-warning)] border border-[var(--color-warning-border)]',
  error: 'bg-[var(--color-error-bg)] text-[var(--color-error)] border border-[var(--color-error-border)]',
  info: 'bg-[var(--color-info-bg)] text-[var(--color-info)] border border-[var(--color-info-border)]',
};

const sizeStyles = {
  sm: 'px-2 py-0.5 text-xs',
  md: 'px-2.5 py-1 text-sm',
  lg: 'px-3 py-1.5 text-base',
};

const dotColors = {
  default: 'bg-[var(--color-text-muted)]',
  primary: 'bg-[var(--color-primary)]',
  success: 'bg-[var(--color-success)]',
  warning: 'bg-[var(--color-warning)]',
  error: 'bg-[var(--color-error)]',
  info: 'bg-[var(--color-info)]',
};

export const Badge = forwardRef<HTMLSpanElement, BadgeProps>(
  ({ className = '', variant = 'default', size = 'md', dot = false, testId, children, ...props }, ref) => {
    return (
      <span
        ref={ref}
        className={`
          inline-flex items-center gap-1.5 font-medium rounded-full border
          ${variantStyles[variant]}
          ${sizeStyles[size]}
          ${className}
        `}
        data-testid={testId}
        {...props}
      >
        {dot && <span className={`w-1.5 h-1.5 rounded-full ${dotColors[variant]}`} aria-hidden="true" />}
        {children}
      </span>
    );
  }
);

Badge.displayName = 'Badge';

// StatusBadge is a specialized badge for request statuses
export interface StatusBadgeProps extends Omit<BadgeProps, 'variant'> {
  status: 'PENDING' | 'UNDER_REVIEW' | 'APPROVED' | 'CANCELLED';
}

export const StatusBadge = forwardRef<HTMLSpanElement, StatusBadgeProps>(
  ({ className = '', status, size = 'md', dot = true, testId, children, ...props }, ref) => {
    const variantMap: Record<StatusBadgeProps['status'], BadgeProps['variant']> = {
      PENDING: 'warning',
      UNDER_REVIEW: 'info',
      APPROVED: 'success',
      CANCELLED: 'error',
    };

    const labelMap: Record<StatusBadgeProps['status'], string> = {
      PENDING: 'Pendente',
      UNDER_REVIEW: 'Em Análise',
      APPROVED: 'Aprovado',
      CANCELLED: 'Cancelado',
    };

    const variant = variantMap[status];
    const label = children || labelMap[status];

    return (
      <Badge
        ref={ref}
        variant={variant}
        size={size}
        dot={dot}
        testId={testId}
        className={className}
        {...props}
      >
        {label}
      </Badge>
    );
  }
);

StatusBadge.displayName = 'StatusBadge';