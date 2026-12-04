import { PickemLeg } from '@/types/models';

export interface FallbackCreatorProfile {
  id: string;
  is_creator: boolean;
  bio: string;
  subscription_price: number;
  subscription_price_coins: number;
  stripe_connect_id: string;
  updated_at: string;
}

export interface FallbackRealMoneyAccount {
  user_id: string;
  balance: number;
  kyc_status: 'unverified' | 'verified';
  state_residency: string;
  kyc_data?: Record<string, any>;
  updated_at: string;
}

export interface FallbackPickemEntry {
  id: string;
  entry_fee: number;
  multiplier: number;
  payout: number;
  status: 'pending' | 'won' | 'lost';
  legs: PickemLeg[];
  created_at: string;
}

export interface FallbackSyndicate {
  id: string;
  name: string;
  total_coins: number;
  member_count: number;
}

let creatorProfileState: FallbackCreatorProfile = {
  id: 'fallback-creator',
  is_creator: false,
  bio: '',
  subscription_price: 9.99,
  subscription_price_coins: 1000,
  stripe_connect_id: '',
  updated_at: new Date().toISOString(),
};

let realMoneyAccountState: FallbackRealMoneyAccount = {
  user_id: 'fallback-user',
  balance: 100,
  kyc_status: 'unverified',
  state_residency: 'NY',
  updated_at: new Date().toISOString(),
};

const pickemEntriesState: FallbackPickemEntry[] = [];
const syndicateChatsStore = new Map<string, Array<{ id: string; syndicate_id: string; username: string; message: string; created_at: string }>>();
const syndicatePoolStore = new Map<string, FallbackSyndicate>();

export function getCurrentUserCreatorProfile(): FallbackCreatorProfile {
  return { ...creatorProfileState };
}

export function updateCurrentUserCreatorProfile(body: Partial<FallbackCreatorProfile>): FallbackCreatorProfile {
  creatorProfileState = {
    ...creatorProfileState,
    ...body,
    updated_at: new Date().toISOString(),
  };
  return { ...creatorProfileState };
}

export function addSubscription(creatorId: string, paymentMethod: string) {
  return {
    id: `sub-${Date.now()}`,
    creator_id: creatorId || 'fallback-creator',
    payment_method: paymentMethod || 'stripe',
    status: 'active',
    expires_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
  };
}

export function getRealMoneyAccount(): FallbackRealMoneyAccount {
  return { ...realMoneyAccountState };
}

export function updateKyc(
  fullName: string,
  dob: string,
  ssnLast4: string,
  address: string,
  state: string
): FallbackRealMoneyAccount {
  realMoneyAccountState = {
    ...realMoneyAccountState,
    kyc_status: 'verified',
    kyc_data: { fullName, dob, ssnLast4, address },
    state_residency: state || realMoneyAccountState.state_residency,
    updated_at: new Date().toISOString(),
  };
  return { ...realMoneyAccountState };
}

export function depositFunds(amount: number): FallbackRealMoneyAccount {
  const safeAmount = Number.isFinite(amount) && amount > 0 ? amount : 0;
  realMoneyAccountState = {
    ...realMoneyAccountState,
    balance: Math.round((realMoneyAccountState.balance + safeAmount) * 100) / 100,
    updated_at: new Date().toISOString(),
  };
  return { ...realMoneyAccountState };
}

export function changeStateResidency(state: string): FallbackRealMoneyAccount {
  realMoneyAccountState = {
    ...realMoneyAccountState,
    state_residency: state || realMoneyAccountState.state_residency,
    updated_at: new Date().toISOString(),
  };
  return { ...realMoneyAccountState };
}

export function getPickemEntries(): FallbackPickemEntry[] {
  return [...pickemEntriesState];
}

export function placePickemEntry(legs: PickemLeg[] = [], entryFee = 10): FallbackPickemEntry {
  const safeFee = Number.isFinite(entryFee) && entryFee > 0 ? entryFee : 10;
  if (realMoneyAccountState.balance < safeFee) {
    throw new Error('Insufficient balance.');
  }
  const len = Array.isArray(legs) ? legs.length : 0;
  const multiplier = len >= 5 ? 10.0 : len === 4 ? 8.0 : len === 3 ? 5.0 : 3.0;
  realMoneyAccountState = {
    ...realMoneyAccountState,
    balance: Math.round((realMoneyAccountState.balance - safeFee) * 100) / 100,
    updated_at: new Date().toISOString(),
  };
  const entry: FallbackPickemEntry = {
    id: `entry-${Date.now()}`,
    entry_fee: safeFee,
    multiplier,
    payout: Math.round(safeFee * multiplier * 100) / 100,
    status: 'pending',
    legs: Array.isArray(legs) ? legs : [],
    created_at: new Date().toISOString(),
  };
  pickemEntriesState.unshift(entry);
  return entry;
}

export function getSyndicateChats(syndicateId: string) {
  return [...(syndicateChatsStore.get(syndicateId) ?? [])];
}

export function addSyndicateChat(syndicateId: string, username: string, message: string) {
  const existing = syndicateChatsStore.get(syndicateId) ?? [];
  const item = {
    id: `chat-${Date.now()}`,
    syndicate_id: syndicateId,
    username: username || 'Anonymous',
    message: message || '',
    created_at: new Date().toISOString(),
  };
  syndicateChatsStore.set(syndicateId, [...existing, item]);
  return item;
}

export function contributeToSyndicate(syndicateId: string, amount: number): FallbackSyndicate | null {
  if (!syndicateId) return null;
  const safeAmount = Number.isFinite(amount) && amount > 0 ? amount : 0;
  const current = syndicatePoolStore.get(syndicateId) ?? {
    id: syndicateId,
    name: `Syndicate ${syndicateId}`,
    total_coins: 0,
    member_count: 1,
  };
  const updated: FallbackSyndicate = {
    ...current,
    total_coins: current.total_coins + safeAmount,
  };
  syndicatePoolStore.set(syndicateId, updated);
  return updated;
}

export const initialDraftPicks = [
  { round: 1, player: 'Ja\'Marr Chase', position: 'WR', projectedPts: 284.5 },
  { round: 2, player: 'Bijan Robinson', position: 'RB', projectedPts: 262.0 },
  { round: 3, player: 'Josh Allen', position: 'QB', projectedPts: 348.2 },
];

export const roundAlternatives: Record<number, Array<{ player: string; position: string; projectedPts: number }>> = {
  1: [
    { player: 'Justin Jefferson', position: 'WR', projectedPts: 279.1 },
    { player: 'CeeDee Lamb', position: 'WR', projectedPts: 274.8 },
  ],
  2: [
    { player: 'Saquon Barkley', position: 'RB', projectedPts: 258.4 },
    { player: 'Jahmyr Gibbs', position: 'RB', projectedPts: 254.0 },
  ],
  3: [
    { player: 'Lamar Jackson', position: 'QB', projectedPts: 344.6 },
    { player: 'Trey McBride', position: 'TE', projectedPts: 221.3 },
  ],
};

export function getWeeklySimulation(swappedPicks: Record<number, string> = {}) {
  const finalRoster = initialDraftPicks.map((pick) => {
    const swapName = swappedPicks[pick.round];
    if (!swapName) return pick;
    const alt = (roundAlternatives[pick.round] ?? []).find((a) => a.player === swapName);
    return alt ? { round: pick.round, ...alt } : pick;
  });
  const baselineTotal = initialDraftPicks.reduce((sum, p) => sum + p.projectedPts, 0);
  const simulatedTotal = finalRoster.reduce((sum, p) => sum + p.projectedPts, 0);
  return {
    roster: finalRoster,
    baselineTotal: Math.round(baselineTotal * 10) / 10,
    simulatedTotal: Math.round(simulatedTotal * 10) / 10,
    delta: Math.round((simulatedTotal - baselineTotal) * 10) / 10,
  };
}
