'use client';

import { TableHTMLAttributes, forwardRef, TdHTMLAttributes, ThHTMLAttributes, HTMLAttributes } from 'react';

// eslint-disable-next-line @typescript-eslint/no-empty-object-type
interface TableProps extends TableHTMLAttributes<HTMLTableElement> {}

export const Table = forwardRef<HTMLTableElement, TableProps>(
  ({ className = '', children, ...props }, ref) => {
    return (
      <div className="overflow-x-auto">
        <table ref={ref} className={`w-full text-sm ${className}`} {...props}>
          {children}
        </table>
      </div>
    );
  }
);

Table.displayName = 'Table';

// eslint-disable-next-line @typescript-eslint/no-empty-object-type
interface TheadProps extends HTMLAttributes<HTMLTableSectionElement> {}

export const Thead = forwardRef<HTMLTableSectionElement, TheadProps>(
  ({ className = '', children, ...props }, ref) => {
    return (
      <thead ref={ref} className={`bg-gray-50 border-b border-gray-200 ${className}`} {...props}>
        {children}
      </thead>
    );
  }
);

Thead.displayName = 'Thead';

// eslint-disable-next-line @typescript-eslint/no-empty-object-type
interface TbodyProps extends HTMLAttributes<HTMLTableSectionElement> {}

export const Tbody = forwardRef<HTMLTableSectionElement, TbodyProps>(
  ({ className = '', children, ...props }, ref) => {
    return (
      <tbody ref={ref} className={`divide-y divide-gray-200 ${className}`} {...props}>
        {children}
      </tbody>
    );
  }
);

Tbody.displayName = 'Tbody';

// eslint-disable-next-line @typescript-eslint/no-empty-object-type
interface TrProps extends HTMLAttributes<HTMLTableRowElement> {}

export const Tr = forwardRef<HTMLTableRowElement, TrProps>(
  ({ className = '', children, ...props }, ref) => {
    return (
      <tr ref={ref} className={`hover:bg-gray-50 ${className}`} {...props}>
        {children}
      </tr>
    );
  }
);

Tr.displayName = 'Tr';

// eslint-disable-next-line @typescript-eslint/no-empty-object-type
interface ThProps extends ThHTMLAttributes<HTMLTableCellElement> {}

export const Th = forwardRef<HTMLTableCellElement, ThProps>(
  ({ className = '', children, ...props }, ref) => {
    return (
      <th
        ref={ref}
        scope="col"
        className={`px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider ${className}`}
        {...props}
      >
        {children}
      </th>
    );
  }
);

Th.displayName = 'Th';

// eslint-disable-next-line @typescript-eslint/no-empty-object-type
interface TdProps extends TdHTMLAttributes<HTMLTableCellElement> {}

export const Td = forwardRef<HTMLTableCellElement, TdProps>(
  ({ className = '', children, ...props }, ref) => {
    return (
      <td ref={ref} className={`px-4 py-3 text-gray-900 ${className}`} {...props}>
        {children}
      </td>
    );
  }
);

Td.displayName = 'Td';