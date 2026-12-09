'use client';

import { TableHTMLAttributes, forwardRef, TdHTMLAttributes, ThHTMLAttributes, HTMLAttributes } from 'react';

interface TableProps extends TableHTMLAttributes<HTMLTableElement> {
  _variant?: 'default' | 'striped';
}

export const Table = forwardRef<HTMLTableElement, TableProps>(
  ({ className = '', children, ...props }, ref) => {
    return (
      <div className="overflow-x-auto rounded-xl border border-[var(--color-border)]">
        <table ref={ref} className={`w-full text-sm ${className}`} {...props}>
          {children}
        </table>
      </div>
    );
  }
);

Table.displayName = 'Table';

type TheadProps = HTMLAttributes<HTMLTableSectionElement>;

export const Thead = forwardRef<HTMLTableSectionElement, TheadProps>(
  ({ className = '', children, ...props }, ref) => {
    return (
      <thead ref={ref} className={`bg-[var(--color-surface-hover)] border-b border-[var(--color-border)] ${className}`} {...props}>
        {children}
      </thead>
    );
  }
);

Thead.displayName = 'Thead';

type TbodyProps = HTMLAttributes<HTMLTableSectionElement>;

export const Tbody = forwardRef<HTMLTableSectionElement, TbodyProps>(
  ({ className = '', children, ...props }, ref) => {
    return (
      <tbody ref={ref} className={`divide-y divide-[var(--color-border)] ${className}`} {...props}>
        {children}
      </tbody>
    );
  }
);

Tbody.displayName = 'Tbody';

type TrProps = HTMLAttributes<HTMLTableRowElement>;

export const Tr = forwardRef<HTMLTableRowElement, TrProps>(
  ({ className = '', children, ...props }, ref) => {
    return (
      <tr ref={ref} className={`hover:bg-[var(--color-surface-hover)] transition-colors ${className}`} {...props}>
        {children}
      </tr>
    );
  }
);

Tr.displayName = 'Tr';

type ThProps = ThHTMLAttributes<HTMLTableCellElement>;

export const Th = forwardRef<HTMLTableCellElement, ThProps>(
  ({ className = '', children, ...props }, ref) => {
    return (
      <th
        ref={ref}
        scope="col"
        className={`px-4 py-3 text-left text-xs font-semibold text-[var(--color-text-muted)] uppercase tracking-wider ${className}`}
        {...props}
      >
        {children}
      </th>
    );
  }
);

Th.displayName = 'Th';

type TdProps = TdHTMLAttributes<HTMLTableCellElement>;

export const Td = forwardRef<HTMLTableCellElement, TdProps>(
  ({ className = '', children, ...props }, ref) => {
    return (
      <td ref={ref} className={`px-4 py-3 text-[var(--color-text)] ${className}`} {...props}>
        {children}
      </td>
    );
  }
);

Td.displayName = 'Td';