import { supabase } from '@/components/supabase-provider';

export interface TelemetryLog {
  id?: number;
  created_at?: string;
  event: string;
  data: any;
  user_id?: string;
}

export const logTelemetry = async (event: string, data?: any) => {
  if (typeof window === 'undefined') return;
  
  try {
    const { data: userData } = await supabase.auth.getUser();
    const userId = userData?.user?.id || 'anonymous';
    
    // Fire and forget
    supabase.from('telemetry_logs').insert([{
      event,
      data,
      user_id: userId
    }]).then(({ error }) => {
      if (error) console.error("Failed to log telemetry", error);
    });
  } catch (e) {
    // Silent fail for telemetry
  }
};

export const getTelemetryLogs = async (): Promise<TelemetryLog[]> => {
  try {
    const { data, error } = await supabase
      .from('telemetry_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100);
      
    if (error) throw error;
    return data || [];
  } catch (error) {
    console.error("Error fetching telemetry:", error);
    return [];
  }
};
