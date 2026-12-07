import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Escoramento Challenge',
  description: 'Equipment rental request management',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
