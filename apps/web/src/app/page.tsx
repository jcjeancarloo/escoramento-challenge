'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { ThemeProvider } from '@/components/providers/ThemeProvider';
import { FileText, Shield, BarChart3, Loader2, Building2 } from 'lucide-react';

const features = [
  {
    icon: (
      <FileText className="w-6 h-6" aria-hidden="true" />
    ),
    title: 'Simple Request Flow',
    description: 'Submit equipment rental requests with documents in minutes. Track status in real-time with a secure consultation token.',
  },
  {
    icon: (
      <Shield className="w-6 h-6" aria-hidden="true" />
    ),
    title: 'Secure Document Handling',
    description: 'Upload PDFs and images (up to 10MB each). Files validated by magic bytes, stored privately with signed download URLs.',
  },
  {
    icon: (
      <BarChart3 className="w-6 h-6" aria-hidden="true" />
    ),
    title: 'Admin Dashboard',
    description: 'Review, approve, or cancel requests. Manage attachments, track status history, and maintain full audit trail.',
  },
];

const stats = [
  { value: '2.5k+', label: 'Requests Processed' },
  { value: '99.9%', label: 'Uptime SLA' },
  { value: '< 2min', label: 'Avg Response Time' },
  { value: '24/7', label: 'System Availability' },
];

export default function Home() {
  return (
    <ThemeProvider>
      <div className="min-h-screen bg-[var(--color-bg)]">
        {/* Hero Section */}
        <section className="relative overflow-hidden py-20 lg:py-32">
          <div className="absolute inset-0 bg-[var(--color-primary)]/5" aria-hidden="true" />
          <div className="absolute top-0 right-0 w-96 h-96 bg-[var(--color-primary)]/10 rounded-full blur-3xl" aria-hidden="true" />
          <div className="absolute bottom-0 left-0 w-96 h-96 bg-[var(--color-success)]/10 rounded-full blur-3xl" aria-hidden="true" />

          <div className="container relative">
            <div className="max-w-3xl mx-auto text-center">
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[var(--color-primary-bg)] border border-[var(--color-primary-border)] text-[var(--color-primary-text)] text-sm font-medium mb-6">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[var(--color-primary)] opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-[var(--color-primary)]" />
                </span>
                Now with Dark Mode & Redesigned UI
              </div>
              <h1 className="text-4xl lg:text-6xl font-bold text-[var(--color-text)] tracking-tight mb-6">
                Equipment Rental
                <br />
                <span className="text-[var(--color-primary)]">Request Management</span>
              </h1>
              <p className="text-lg lg:text-xl text-[var(--color-text-muted)] mb-10 max-w-2xl mx-auto">
                Streamline your equipment rental workflow. Customers submit requests with documents,
                operators review and approve — all with full audit trail and secure file handling.
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-16">
                <Link href="/customer/new">
                  <Button size="lg" className="w-full sm:w-auto" variant="default">
                    Create Request
                  </Button>
                </Link>
                <Link href="/admin-login">
                  <Button size="lg" className="w-full sm:w-auto" variant="outline">
                    Admin Login
                  </Button>
                </Link>
              </div>

              {/* Stats */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 md:gap-8 max-w-4xl mx-auto">
                {stats.map((stat, i) => (
                  <div key={i} className="text-center p-6 rounded-2xl bg-[var(--color-surface)] border border-[var(--color-border)]">
                    <p className="text-3xl lg:text-4xl font-bold text-[var(--color-primary)]">{stat.value}</p>
                    <p className="text-sm text-[var(--color-text-muted)] mt-1">{stat.label}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section className="py-20 lg:py-28 bg-[var(--color-surface)] border-y border-[var(--color-border)]">
          <div className="container">
            <div className="text-center max-w-2xl mx-auto mb-16">
              <h2 className="text-3xl lg:text-4xl font-bold text-[var(--color-text)] mb-4">
                Built for Rental Operations
              </h2>
              <p className="text-[var(--color-text-muted)] text-lg">
                Everything you need to manage equipment rental requests from submission to completion.
              </p>
            </div>
            <div className="grid md:grid-cols-3 gap-6 max-w-5xl mx-auto">
              {features.map((feature, i) => (
                <Card key={i} className="h-full transition-all hover:shadow-lg hover:border-[var(--color-primary-border)] border-[var(--color-border)]">
                  <CardHeader className="pb-4">
                    <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-[var(--color-primary-bg)] text-[var(--color-primary)] mb-4">
                      {feature.icon}
                    </div>
                    <h3 className="text-xl font-semibold text-[var(--color-text)]">{feature.title}</h3>
                  </CardHeader>
                  <CardContent>
                    <p className="text-[var(--color-text-muted)]">{feature.description}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* How it works Section */}
        <section className="py-20 lg:py-28">
          <div className="container">
            <div className="text-center max-w-2xl mx-auto mb-16">
              <h2 className="text-3xl lg:text-4xl font-bold text-[var(--color-text)] mb-4">
                How It Works
              </h2>
              <p className="text-[var(--color-text-muted)] text-lg">
                A streamlined process for both customers and operators.
              </p>
            </div>
            <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
              {[
                {
                  step: '01',
                  title: 'Customer Submits Request',
                  description: 'Fill out the request form with details and attach up to 5 documents (PDF, PNG, JPEG). Receive a unique consultation token.',
                },
                {
                  step: '02',
                  title: 'Admin Reviews & Approves',
                  description: 'Operators review requests in the dashboard, manage attachments, and update status through validated transitions (Pending → Under Review → Approved/Cancelled).',
                },
                {
                  step: '03',
                  title: 'Track & Download',
                  description: 'Customers track status using their request ID and consultation token. Admins access signed download URLs for attachments (5 min expiry).',
                },
              ].map((step, i) => (
                <div key={i} className="relative">
                  <div className="absolute left-1/2 -translate-x-1/2 top-0 w-1 h-full bg-[var(--color-border)] hidden md:block" aria-hidden="true" />
                  <div className="relative pl-8 pb-12 last:pb-0">
                    <div className="absolute left-0 top-0 w-10 h-10 rounded-full bg-[var(--color-primary)] flex items-center justify-center text-white font-bold text-sm z-10">
                      {step.step}
                    </div>
                    <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl p-6 h-full">
                      <h3 className="text-lg font-semibold text-[var(--color-text)] mb-2">{step.title}</h3>
                      <p className="text-[var(--color-text-muted)]">{step.description}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="py-20 lg:py-28 bg-[var(--color-primary)]">
          <div className="container text-center">
            <h2 className="text-3xl lg:text-4xl font-bold text-white mb-4">
              Ready to Streamline Your Rental Process?
            </h2>
            <p className="text-[var(--color-primary-light)] text-lg mb-8 max-w-2xl mx-auto">
              Start managing equipment rental requests efficiently. Secure, auditable, and built for teams.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link href="/customer/new">
                <Button size="lg" variant="secondary" className="w-full sm:w-auto bg-white text-[var(--color-primary)] hover:bg-[var(--color-primary-light)]">
                  Create Your First Request
                </Button>
              </Link>
              <Link href="/admin-login">
                <Button size="lg" variant="ghost" className="w-full sm:w-auto text-white hover:bg-white/10 border-white/20">
                  Access Admin Dashboard
                </Button>
              </Link>
            </div>
          </div>
        </section>

        {/* Footer */}
        <footer className="py-8 border-t border-[var(--color-border)] bg-[var(--color-surface)]">
          <div className="container">
            <div className="flex flex-col md:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <Building2 className="w-8 h-8 text-[var(--color-primary)]" aria-hidden="true" />
                <span className="font-semibold text-[var(--color-text)]">Escoramento Challenge</span>
              </div>
              <p className="text-sm text-[var(--color-text-muted)]">
                Technical Challenge Submission — Full Stack Equipment Rental Request Management
              </p>
            </div>
          </div>
        </footer>
      </div>
    </ThemeProvider>
  );
}