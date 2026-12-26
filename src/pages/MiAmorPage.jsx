import React from 'react';
import { useSearchParams } from 'react-router-dom';
import MiAmorPlaygroundWorkspace from '../components/mi-amor/MiAmorPlaygroundWorkspace';

export default function MiAmorPage() {
  const [searchParams] = useSearchParams();
  const inviteCode = searchParams.get('invite') || '';

  return (
    <div className="min-h-screen bg-[#14070e]">
      <MiAmorPlaygroundWorkspace
        embedded={false}
        initialInviteCode={inviteCode}
      />
    </div>
  );
}
