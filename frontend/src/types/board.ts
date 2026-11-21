import { SeverityLevel } from './hydrology';

export type AlertStatus = 'ACTIVE' | 'VERIFYING' | 'RESOLVED';

export interface AwarenessAlert {
  id: string;
  user_id?: string | null;
  title: string;
  description: string;
  location_name: string;
  coordinates: [number, number]; // [lon, lat]
  water_depth_cm: number;
  severity: SeverityLevel;
  status: AlertStatus;
  is_stranded: boolean;
  upvotes: number;
  user_upvoted?: boolean;
  created_at: string;
  updated_at?: string;
  source?: 'CITIZEN' | 'SENSOR_TELEMETRY' | 'BBMP_CONTROL_ROOM';
}

export interface NewAlertSubmission {
  title: string;
  description: string;
  location_name: string;
  coordinates: [number, number];
  water_depth_cm: number;
  severity: SeverityLevel;
  is_stranded: boolean;
}
