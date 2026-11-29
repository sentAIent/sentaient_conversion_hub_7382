/**
 * GDPR Article 20 User Data Portability & Export Service
 * Compiles all user profile records, saved contracts, document versions, custom clauses,
 * e-signature audit trails, and review logs into a standardized, machine-readable JSON archive.
 */

import { supabase } from '@/lib/supabase';
import { saveAs } from 'file-saver';
import { localDbService } from './localDbService';

export interface UserDataArchive {
    exportMetadata: {
        exportedAt: string;
        formatVersion: string;
        compliance: string;
        userId?: string;
    };
    userProfile: any;
    documents: any[];
    versions: any[];
    customClauses: any[];
    auditLogs: any[];
    offlineDocuments: any[];
}

export async function exportAllUserData(): Promise<void> {
    const { data: { user } } = await supabase.auth.getUser();

    // 1. Fetch Cloud Profile
    let profile = null;
    let documents: any[] = [];
    let versions: any[] = [];
    let customClauses: any[] = [];
    let auditLogs: any[] = [];

    if (user?.id) {
        const [profileRes, docsRes, clausesRes, logsRes] = await Promise.all([
            supabase.from('profiles').select('*').eq('id', user.id).single(),
            supabase.from('documents').select('*').eq('user_id', user.id),
            supabase.from('clauses').select('*').eq('user_id', user.id),
            supabase.from('audit_logs').select('*').eq('user_id', user.id)
        ]);

        profile = profileRes.data;
        documents = docsRes.data || [];
        customClauses = clausesRes.data || [];
        auditLogs = logsRes.data || [];

        if (documents.length > 0) {
            const docIds = documents.map(d => d.id);
            const { data: verData } = await supabase
                .from('document_versions')
                .select('*')
                .in('document_id', docIds);
            versions = verData || [];
        }
    }

    // 2. Fetch Offline Contracts
    const offlineDocs = await localDbService.getAllContracts().catch(() => []);

    const archive: UserDataArchive = {
        exportMetadata: {
            exportedAt: new Date().toISOString(),
            formatVersion: '2.0-GDPR-CCPA',
            compliance: 'GDPR Article 20 (Right to Data Portability)',
            userId: user?.id || 'offline-anonymous-user'
        },
        userProfile: profile || { email: user?.email, status: 'unregistered-or-local' },
        documents,
        versions,
        customClauses,
        auditLogs,
        offlineDocuments: offlineDocs
    };

    // Serialize and download
    const jsonBlob = new Blob([JSON.stringify(archive, null, 2)], {
        type: 'application/json;charset=utf-8'
    });

    const timestamp = new Date().toISOString().split('T')[0];
    saveAs(jsonBlob, `LegalEagle_UserDataExport_${timestamp}.json`);
}
