import { AwarenessAlert, NewAlertSubmission } from '../types/board';
import { SEED_AWARENESS_ALERTS } from '../config/drainageAlerts';
import { supabase, isSupabaseConfigured, getCurrentUser } from '../lib/supabase';

const LOCAL_ALERTS_KEY = 'b2w_situational_alerts';
const UPVOTED_IDS_KEY = 'b2w_upvoted_alerts';

function getStoredLocalAlerts(): AwarenessAlert[] {
  try {
    const raw = localStorage.getItem(LOCAL_ALERTS_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // fallback
  }
  return SEED_AWARENESS_ALERTS as unknown as AwarenessAlert[];
}

function saveLocalAlerts(alerts: AwarenessAlert[]) {
  try {
    localStorage.setItem(LOCAL_ALERTS_KEY, JSON.stringify(alerts));
  } catch {
    // ignore
  }
}

function getUpvotedIds(): string[] {
  try {
    const raw = localStorage.getItem(UPVOTED_IDS_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // fallback
  }
  return [];
}

function markUpvoted(alertId: string) {
  const ids = getUpvotedIds();
  if (!ids.includes(alertId)) {
    ids.push(alertId);
    localStorage.setItem(UPVOTED_IDS_KEY, JSON.stringify(ids));
  }
}

export async function fetchAwarenessAlerts(): Promise<AwarenessAlert[]> {
  const upvotedIds = getUpvotedIds();

  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase
        .from('awareness_alerts')
        .select('*')
        .order('created_at', { ascending: false });

      if (!error && data && data.length > 0) {
        return data.map((item) => ({
          id: item.id,
          user_id: item.user_id,
          title: item.title,
          description: item.description,
          location_name: item.location_name,
          coordinates: [item.longitude, item.latitude],
          water_depth_cm: Number(item.water_depth_cm),
          severity: item.severity,
          status: item.status,
          is_stranded: Boolean(item.is_stranded),
          upvotes: Number(item.upvotes) || 0,
          user_upvoted: upvotedIds.includes(item.id),
          created_at: item.created_at,
          updated_at: item.updated_at,
          source: 'CITIZEN'
        }));
      }
    } catch {
      // fallback to local storage
    }
  }

  const localAlerts = getStoredLocalAlerts();
  return localAlerts.map((a) => ({
    ...a,
    user_upvoted: upvotedIds.includes(a.id)
  }));
}

export async function submitAlertReport(submission: NewAlertSubmission): Promise<AwarenessAlert> {
  const user = await getCurrentUser();
  const upvotedIds = getUpvotedIds();

  const newAlert: AwarenessAlert = {
    id: 'alt-' + Math.random().toString(36).substring(2, 9),
    user_id: user ? user.id : null,
    title: submission.title,
    description: submission.description,
    location_name: submission.location_name,
    coordinates: submission.coordinates,
    water_depth_cm: submission.water_depth_cm,
    severity: submission.severity,
    status: 'ACTIVE',
    is_stranded: submission.is_stranded,
    upvotes: 1,
    user_upvoted: true,
    created_at: new Date().toISOString(),
    source: 'CITIZEN'
  };

  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase
        .from('awareness_alerts')
        .insert({
          title: submission.title,
          description: submission.description,
          location_name: submission.location_name,
          latitude: submission.coordinates[1],
          longitude: submission.coordinates[0],
          water_depth_cm: submission.water_depth_cm,
          severity: submission.severity,
          status: 'ACTIVE',
          is_stranded: submission.is_stranded,
          upvotes: 1,
          user_id: user?.id
        })
        .select()
        .single();

      if (!error && data) {
        markUpvoted(data.id);
        return {
          id: data.id,
          user_id: data.user_id,
          title: data.title,
          description: data.description,
          location_name: data.location_name,
          coordinates: [data.longitude, data.latitude],
          water_depth_cm: Number(data.water_depth_cm),
          severity: data.severity,
          status: data.status,
          is_stranded: Boolean(data.is_stranded),
          upvotes: Number(data.upvotes),
          user_upvoted: true,
          created_at: data.created_at,
          source: 'CITIZEN'
        };
      }
    } catch {
      // fallback to local
    }
  }

  // Local storage save
  const alerts = getStoredLocalAlerts();
  alerts.unshift(newAlert);
  saveLocalAlerts(alerts);
  markUpvoted(newAlert.id);

  return newAlert;
}

export async function upvoteAlertItem(alertId: string): Promise<number> {
  const upvotedIds = getUpvotedIds();
  if (upvotedIds.includes(alertId)) {
    return -1; // already upvoted
  }

  markUpvoted(alertId);

  if (isSupabaseConfigured && supabase) {
    try {
      await supabase.rpc('upvote_alert', { alert_id_param: alertId });
    } catch {
      // ignore
    }
  }

  const alerts = getStoredLocalAlerts();
  const match = alerts.find((a) => a.id === alertId);
  if (match) {
    match.upvotes = (match.upvotes || 0) + 1;
    saveLocalAlerts(alerts);
    return match.upvotes;
  }
  return 1;
}

export function subscribeToRealtimeAlerts(onUpdate: (alert: AwarenessAlert) => void) {
  if (!isSupabaseConfigured || !supabase) {
    return () => {};
  }

  const channel = supabase
    .channel('public:awareness_alerts')
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'awareness_alerts' },
      (payload) => {
        if (payload.new) {
          const item = payload.new as any;
          onUpdate({
            id: item.id,
            user_id: item.user_id,
            title: item.title,
            description: item.description,
            location_name: item.location_name,
            coordinates: [item.longitude, item.latitude],
            water_depth_cm: Number(item.water_depth_cm),
            severity: item.severity,
            status: item.status,
            is_stranded: Boolean(item.is_stranded),
            upvotes: Number(item.upvotes) || 0,
            created_at: item.created_at,
            source: 'CITIZEN'
          });
        }
      }
    )
    .subscribe();

  return () => {
    supabase?.removeChannel(channel);
  };
}
