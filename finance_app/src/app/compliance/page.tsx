"use client";

import { useState } from "react";
import { MFASetup } from "@/components/MFASetup";
import DeleteAccount from "@/components/DeleteAccount";

export default function CompliancePage() {
  const [loading, setLoading] = useState(false);

  const handleExport = async () => {
    setLoading(true);
    try {
      // Basic implementation for MVP data export
      const response = await fetch("/api/export-data", { method: "POST" });
      if (!response.ok) throw new Error("Failed to export data");
      
      // Prompt user to download the blob
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "user_data_export.json";
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error(err);
      alert("Error exporting data.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 pb-20">
      <div>
        <h1 className="text-3xl font-bold mb-2 bg-gradient-to-r from-blue-400 to-indigo-400 bg-clip-text text-transparent">
          Compliance & Security
        </h1>
        <p className="text-gray-400 text-sm">
          Manage data portability, cryptographic authentication, and account privacy rights.
        </p>
      </div>

        <div className="max-w-4xl space-y-6">
          {/* GDPR / CCPA Export Card */}
          <div className="bg-slate-900/50 backdrop-blur-xl border border-slate-800 rounded-2xl p-6">
            <h2 className="text-xl font-semibold mb-2">Data Portability (GDPR/CCPA)</h2>
            <p className="text-slate-400 mb-6 text-sm">
              Download a complete archive of your personal data, transaction history, invoices, and audit logs.
            </p>
            <button
              onClick={handleExport}
              disabled={loading}
              className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 transition-colors px-4 py-2 rounded-lg font-medium"
            >
              {loading ? "Exporting..." : "Export My Data"}
            </button>
          </div>

          {/* MFA Security Card */}
          <div className="bg-slate-900/50 backdrop-blur-xl border border-slate-800 rounded-2xl p-6">
            <h2 className="text-xl font-semibold mb-2">Multi-Factor Authentication (MFA)</h2>
            <p className="text-slate-400 mb-6 text-sm">
              Secure your account by requiring an authenticator app code during sign-in.
            </p>
            <MFASetup />
          </div>

          {/* Danger Zone: GDPR Account Deletion */}
          <DeleteAccount />
        </div>
      </div>
  );
}
