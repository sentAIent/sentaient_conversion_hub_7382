/**
 * gitnexusService.js
 * Calls the Matrix local backend (/api/matrix/analyze-repo) to inspect
 * real GitHub repositories via GitHub REST API or the local workspace.
 */

export class GitNexusService {
    async analyzeRepository(repoUrl) {
        const res = await fetch('/api/matrix/analyze-repo', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ repoUrl }),
        });

        const data = await res.json();
        if (!res.ok) {
            throw new Error(data.error || `Repository analysis failed (${res.status})`);
        }
        return data;
    }
}

export const gitnexusService = new GitNexusService();
