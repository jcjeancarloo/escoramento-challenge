'use client';

import * as React from 'react';
import { Card, CardContent } from './card';
import { cn } from '@/lib/utils';

interface StatsCardProps {
  title: string;
  value: number | string;
  icon: React.ReactNode;
  trend?: string;
  trendUp?: boolean;
  className?: string;
}

export function StatsCard({ title, value, icon, trend, trendUp, className }: StatsCardProps) {
  return (
    <Card className={cn(className)}>
      <CardContent className="p-6">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-sm font-medium text-[var(--color-text-muted)]">{title}</p>
            <p className="mt-2 text-3xl font-bold text-[var(--color-text)]">{value}</p>
            {trend && (
              <p className={cn('mt-2 text-sm font-medium', trendUp ? 'text-[var(--color-success)]' : 'text-[var(--color-error)]')}>
                {trend}
              </p>
            )}
          </div>
          <div className="p-3 bg-[var(--color-primary-bg)] rounded-xl text-[var(--color-primary)]">
            {icon}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}