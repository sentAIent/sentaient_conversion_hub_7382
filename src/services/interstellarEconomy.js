import { supabase } from '../config/supabase';

const LOCAL_CREDITS_KEY = 'interstellar_compute_credits';

/**
 * Server-authoritative Interstellar Economy & Escrow Service.
 * Uses Supabase RPCs when authenticated and falls back to local persistence offline.
 */
export async function getCreditBalance(userId) {
  const localRaw = Number(localStorage.getItem(LOCAL_CREDITS_KEY) || 1250);
  if (!userId || !supabase) return localRaw;

  try {
    const { data, error } = await supabase
      .from('interstellar_ledgers')
      .select('compute_credits')
      .eq('user_id', userId)
      .maybeSingle();

    if (!error && data && typeof data.compute_credits === 'number') {
      localStorage.setItem(LOCAL_CREDITS_KEY, String(data.compute_credits));
      return data.compute_credits;
    }
  } catch (err) {
    console.warn('[InterstellarEconomy] Falling back to local balance:', err);
  }
  return localRaw;
}

export async function awardComputeCredits(userId, amount, reason = 'gameplay_reward') {
  const safeAmount = Math.max(0, Math.floor(Number(amount) || 0));
  if (safeAmount <= 0) return getCreditBalance(userId);

  const currentLocal = Number(localStorage.getItem(LOCAL_CREDITS_KEY) || 1250);
  const optimisticNext = currentLocal + safeAmount;
  localStorage.setItem(LOCAL_CREDITS_KEY, String(optimisticNext));

  if (!userId || !supabase) return optimisticNext;

  try {
    const { data, error } = await supabase.rpc('credit_interstellar_ledger', {
      p_amount: safeAmount,
      p_reason: reason,
    });
    if (!error && typeof data === 'number') {
      localStorage.setItem(LOCAL_CREDITS_KEY, String(data));
      return data;
    }
  } catch (err) {
    console.warn('[InterstellarEconomy] Server ledger credit failed, keeping local:', err);
  }
  return optimisticNext;
}

export async function settleEscrowMatch({ userId, resourceType, stakeAmount, won }) {
  const safeStake = Math.max(0, Math.floor(Number(stakeAmount) || 0));
  const delta = won ? safeStake : -safeStake;

  if (resourceType === 'credits') {
    const currentLocal = Number(localStorage.getItem(LOCAL_CREDITS_KEY) || 1250);
    const nextLocal = Math.max(0, currentLocal + delta);
    localStorage.setItem(LOCAL_CREDITS_KEY, String(nextLocal));

    if (userId && supabase) {
      try {
        const { data, error } = await supabase.rpc('settle_pvp_escrow', {
          p_resource_type: resourceType,
          p_stake_amount: safeStake,
          p_won: Boolean(won),
        });
        if (!error && typeof data === 'number') {
          localStorage.setItem(LOCAL_CREDITS_KEY, String(data));
          return { settled: true, balance: data, purse: won ? safeStake * 2 : 0 };
        }
      } catch (err) {
        console.warn('[InterstellarEconomy] Escrow RPC fallback:', err);
      }
    }
    return { settled: true, balance: nextLocal, purse: won ? safeStake * 2 : 0 };
  }

  return { settled: true, purse: won ? safeStake * 2 : 0 };
}

export async function saveCloudProfileState(userId, patch) {
  if (!userId || !supabase || !patch) return false;
  try {
    const { error } = await supabase
      .from('interstellar_player_profiles')
      .upsert({ user_id: userId, ...patch, updated_at: new Date().toISOString() });
    return !error;
  } catch (err) {
    return false;
  }
}

export async function loadCloudProfileState(userId) {
  if (!userId || !supabase) return null;
  try {
    const { data, error } = await supabase
      .from('interstellar_player_profiles')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle();
    return error ? null : data;
  } catch (err) {
    return null;
  }
}

export async function strikeWorldBoss(bossId, damage) {
  if (!supabase) return null;
  try {
    const { data, error } = await supabase.rpc('strike_world_boss', {
      p_boss_id: bossId,
      p_damage: Math.max(1, Math.min(50000, Math.floor(damage))),
    });
    return error ? null : data;
  } catch (err) {
    return null;
  }
}

export async function getWorldBosses() {
  if (!supabase) return null;
  try {
    const { data, error } = await supabase
      .from('interstellar_world_bosses')
      .select('boss_id, current_hp, active_pilots');
    return error ? null : data;
  } catch (err) {
    return null;
  }
}

export async function getFactionControl() {
  if (!supabase) return null;
  try {
    const { data, error } = await supabase
      .from('interstellar_factions')
      .select('faction_id, name, color, control_pct, moto')
      .order('control_pct', { ascending: false });
    return error ? null : data;
  } catch (err) {
    return null;
  }
}

export async function contributeFactionControl(factionId) {
  if (!supabase) return null;
  try {
    const { data, error } = await supabase.rpc('contribute_faction_control', {
      p_faction_id: factionId,
    });
    return error ? null : data;
  } catch (err) {
    return null;
  }
}

export async function getTimeTrials() {
  if (!supabase) return null;
  try {
    const { data, error } = await supabase
      .from('interstellar_time_trials')
      .select('pilot_name, best_time, ship_name')
      .order('best_time', { ascending: true })
      .limit(10);
    return error ? null : data;
  } catch (err) {
    return null;
  }
}

