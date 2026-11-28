import { create } from 'zustand';

export type JurisdictionCode = 'US' | 'UK' | 'EU' | 'CA' | 'AU';

export interface JurisdictionMeta {
    code: JurisdictionCode;
    name: string;
    flag: string;
    governingFramework: string;
    primaryAuthorities: string[];
    description: string;
}

export const JURISDICTIONS: Record<JurisdictionCode, JurisdictionMeta> = {
    US: {
        code: 'US',
        name: 'United States',
        flag: '🇺🇸',
        governingFramework: 'US Federal & Commercial Law',
        primaryAuthorities: [
            'UCC Articles 1-9',
            'Restatement (Second) of Contracts',
            'Delaware General Corporation Law (DGCL)',
            'Cal. Civ. Code § 1668 (Exculpatory clauses)'
        ],
        description: 'UCC standards, consequential damages waivers, indemnification caps, Delaware corporate standards.'
    },
    UK: {
        code: 'UK',
        name: 'United Kingdom',
        flag: '🇬🇧',
        governingFramework: 'English Common Law',
        primaryAuthorities: [
            'Unfair Contract Terms Act 1977 (UCTA § 2(1), § 3)',
            'Consumer Rights Act 2015 (CRA Part 2)',
            'Sale of Goods Act 1979',
            'Hadley v Baxendale [1854] (Remoteness of damage)'
        ],
        description: 'English law reasonableness test under UCTA, statutory consumer protection, strict non-reliance clauses.'
    },
    EU: {
        code: 'EU',
        name: 'European Union',
        flag: '🇪🇺',
        governingFramework: 'EU Civil & Regulatory Law',
        primaryAuthorities: [
            'GDPR (Regulation EU 2016/679 Art. 28 - DPA)',
            'Directive 93/13/EEC on Unfair Terms in Consumer Contracts',
            'Brussels I Regulation (Recast) (Jurisdiction & judgments)',
            'eIDAS Regulation (EU 910/2014 - Electronic signatures)'
        ],
        description: 'Mandatory Article 28 data processing mandates, strict unfair terms regulation, eIDAS compliance.'
    },
    CA: {
        code: 'CA',
        name: 'Canada',
        flag: '🇨🇦',
        governingFramework: 'Canadian Commercial & Privacy Law',
        primaryAuthorities: [
            'Personal Information Protection and Electronic Documents Act (PIPEDA)',
            'Competition Act (R.S.C., 1985, c. C-34)',
            'Canada Business Corporations Act (CBCA)',
            'Civil Code of Québec (where applicable)'
        ],
        description: 'PIPEDA compliance, Canadian good faith contractual performance (Bhasin v Hrynew).'
    },
    AU: {
        code: 'AU',
        name: 'Australia',
        flag: '🇦🇺',
        governingFramework: 'Australian Consumer & Commercial Law',
        primaryAuthorities: [
            'Australian Consumer Law (ACL - CCA 2010 Schedule 2)',
            'Treasury Laws Amendment (Unfair Contract Terms) Act 2022',
            'Corporations Act 2001 (Cth)',
            'Privacy Act 1988 (APPs)'
        ],
        description: 'Mandatory penalties for unfair contract terms under ACL 2022 amendments, consumer guarantees.'
    }
};

interface JurisdictionState {
    activeJurisdiction: JurisdictionCode;
    setJurisdiction: (jurisdiction: JurisdictionCode) => void;
    getActiveMeta: () => JurisdictionMeta;
}

const STORAGE_KEY = 'legal_eagle_jurisdiction';

export const useJurisdictionStore = create<JurisdictionState>((set, get) => ({
    activeJurisdiction: (localStorage.getItem(STORAGE_KEY) as JurisdictionCode) || 'US',
    setJurisdiction: (jurisdiction: JurisdictionCode) => {
        try {
            localStorage.setItem(STORAGE_KEY, jurisdiction);
        } catch (e) {
            console.warn('Failed to save jurisdiction to localStorage', e);
        }
        set({ activeJurisdiction: jurisdiction });
    },
    getActiveMeta: () => {
        const active = get().activeJurisdiction;
        return JURISDICTIONS[active] || JURISDICTIONS.US;
    }
}));
