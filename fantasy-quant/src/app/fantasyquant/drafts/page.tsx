import { redirect } from 'next/navigation';

export default function LegacyDraftsRedirect() {
  redirect('/draft-copilot');
}
