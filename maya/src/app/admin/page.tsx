import React from 'react';
import AdminDashboard from '@/components/admin-dashboard';
import TranslationAdminPanel from '@/components/translation-admin-panel';

export default function AdminPage() {
  return (
    <div className="container mx-auto py-10">
      <h1 className="text-3xl font-bold mb-8">Admin & Telemetry Dashboard</h1>
      <AdminDashboard />
      <TranslationAdminPanel />
    </div>
  );
}
