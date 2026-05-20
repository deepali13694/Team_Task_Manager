import React from 'react';
import type { Metadata } from 'next';
import './globals.css';
import ClientLayout from '../components/ClientLayout.js';

export const metadata: Metadata = {
  title: 'TaskFlow – Team Task Manager',
  description: 'Manage projects, columns, and team members with ease.',
  viewport: 'width=device-width, initial-scale=1, maximum-scale=1',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <head>
        <link rel="icon" href="data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22><text y=%22.9em%22 font-size=%2290%22>⚡</text></svg>" />
      </head>
      <body className="antialiased">
        <ClientLayout>{children}</ClientLayout>
      </body>
    </html>
  );
}
