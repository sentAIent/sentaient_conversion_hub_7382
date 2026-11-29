/**
 * Real-Time Collaboration Presence & Sync Service
 * Manages active reviewers on a contract using Supabase Realtime Presence channels.
 * Displays live co-reviewers, active clause viewing, and multiplayer lock badges.
 */

import { supabase } from '@/lib/supabase';

export interface ReviewerPresence {
    userId: string;
    userName: string;
    avatarUrl?: string;
    activeClauseId?: string;
    color: string;
    joinedAt: number;
}

const REVIEWER_COLORS = [
    '#6366f1', '#ec4899', '#10b981', '#f59e0b', '#3b82f6', '#8b5cf6'
];

export class RealtimeService {
    private channel: any = null;
    private currentDocumentId: string | null = null;
    private listeners: ((reviewers: ReviewerPresence[]) => void)[] = [];

    /**
     * Joins a document collaboration room.
     */
    joinDocument(
        documentId: string,
        user: { id: string; name?: string; email?: string }
    ): void {
        if (this.currentDocumentId === documentId && this.channel) return;
        this.leaveDocument();

        this.currentDocumentId = documentId;
        const color = REVIEWER_COLORS[Math.abs(user.id.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0)) % REVIEWER_COLORS.length];

        const myPresence: ReviewerPresence = {
            userId: user.id,
            userName: user.name || user.email?.split('@')[0] || 'Reviewer',
            color,
            joinedAt: Date.now()
        };

        this.channel = supabase.channel(`doc_${documentId}`, {
            config: { presence: { key: user.id } }
        });

        this.channel
            .on('presence', { event: 'sync' }, () => {
                const state = this.channel.presenceState();
                const reviewers: ReviewerPresence[] = [];
                for (const key in state) {
                    if (state[key]?.length > 0) {
                        reviewers.push(state[key][0] as ReviewerPresence);
                    }
                }
                this.notifyListeners(reviewers);
            })
            .subscribe(async (status: string) => {
                if (status === 'SUBSCRIBED') {
                    await this.channel.track(myPresence);
                }
            });
    }

    /**
     * Updates currently focused clause.
     */
    updateActiveClause(clauseId: string): void {
        if (this.channel) {
            this.channel.track({ activeClauseId: clauseId });
        }
    }

    leaveDocument(): void {
        if (this.channel) {
            this.channel.unsubscribe();
            this.channel = null;
            this.currentDocumentId = null;
            this.notifyListeners([]);
        }
    }

    onReviewersChange(callback: (reviewers: ReviewerPresence[]) => void): () => void {
        this.listeners.push(callback);
        return () => {
            this.listeners = this.listeners.filter(cb => cb !== callback);
        };
    }

    private notifyListeners(reviewers: ReviewerPresence[]): void {
        this.listeners.forEach(cb => cb(reviewers));
    }
}

export const realtimeService = new RealtimeService();
