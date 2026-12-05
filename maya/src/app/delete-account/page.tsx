'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/hooks/use-auth';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { downloadUserDataJson } from '@/lib/gdpr-export';
import { Trash2, Download, ShieldCheck } from 'lucide-react';

export default function DeleteAccountPage() {
  const { deleteAccount, loading } = useAuth();
  const [status, setStatus] = useState<string | null>(null);
  const [confirmChecked, setConfirmChecked] = useState(false);

  const handleDelete = async () => {
    if (!confirmChecked) {
      setStatus('Please confirm permanent deletion first.');
      return;
    }
    const res = await deleteAccount();
    if (res.success) {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.clear();
      }
      setStatus('Your account and associated data have been permanently deleted.');
    } else {
      setStatus(res.error || 'Please sign in first or contact privacy@sentaient.ai to complete deletion.');
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-6">
      <Card className="w-full max-w-lg bg-slate-900/90 border-rose-500/30 text-white">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-rose-400">
            <Trash2 className="w-5 h-5" />
            Delete Maya / Sentaient Account
          </CardTitle>
          <CardDescription className="text-slate-300">
            Permanently remove your account, Supabase profile, conversation logs, and language progress.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 text-sm text-slate-300">
          <div className="p-3 rounded-lg bg-slate-800/70 border border-slate-700 space-y-1 text-xs">
            <div className="font-semibold text-cyan-300 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4" />
              What is deleted immediately:
            </div>
            <p>• Authentication credentials & user profile</p>
            <p>• Cloud conversation history, settings, SRS cards & progress</p>
            <p>• Local browser/device storage for Maya</p>
          </div>

          <Button
            type="button"
            variant="outline"
            onClick={() => downloadUserDataJson()}
            className="w-full border-cyan-500/40 text-cyan-300 hover:bg-cyan-500/10"
          >
            <Download className="w-4 h-4 mr-2" />
            Export My Data First (GDPR JSON)
          </Button>

          <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={confirmChecked}
              onChange={(e) => setConfirmChecked(e.target.checked)}
              className="rounded border-slate-600"
            />
            I understand this action is permanent and cannot be undone.
          </label>

          <Button
            type="button"
            variant="destructive"
            onClick={handleDelete}
            disabled={loading}
            className="w-full"
          >
            {loading ? 'Deleting Account...' : 'Permanently Delete My Account'}
          </Button>

          {status && (
            <p className="text-xs text-amber-300 bg-amber-950/40 border border-amber-500/30 rounded p-2">
              {status}
            </p>
          )}

          <div className="text-xs text-slate-400 pt-2">
            Need assistance? Email <span className="text-cyan-300">privacy@sentaient.ai</span> or return to{' '}
            <Link href="/" className="text-cyan-300 underline">Maya Home</Link>.
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
