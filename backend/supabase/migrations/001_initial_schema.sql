-- Enable extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Hydrologic Basins Table
CREATE TABLE IF NOT EXISTS public.basins (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    region TEXT NOT NULL DEFAULT 'Bengaluru Urban',
    description TEXT,
    total_area_sqkm NUMERIC(8,2) NOT NULL DEFAULT 148.5,
    composite_cn NUMERIC(5,2) NOT NULL DEFAULT 88.4,
    center_lat NUMERIC(9,6) NOT NULL,
    center_lon NUMERIC(9,6) NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Waterlogging Hotspots
CREATE TABLE IF NOT EXISTS public.hotspots (
    id TEXT PRIMARY KEY,
    basin_id TEXT REFERENCES public.basins(id) ON DELETE SET NULL,
    name TEXT NOT NULL,
    locality TEXT NOT NULL,
    latitude NUMERIC(9,6) NOT NULL,
    longitude NUMERIC(9,6) NOT NULL,
    elevation_m NUMERIC(6,2) NOT NULL,
    critical_threshold_cm NUMERIC(5,1) NOT NULL DEFAULT 20.0,
    historical_peak_depth_cm NUMERIC(5,1) NOT NULL DEFAULT 65.0,
    risk_category TEXT NOT NULL CHECK (risk_category IN ('LOW', 'MODERATE', 'SEVERE', 'CRITICAL')),
    drainage_link TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Stormwater Drains (SWD / Rajakaluve)
CREATE TABLE IF NOT EXISTS public.stormwater_drains (
    id TEXT PRIMARY KEY,
    basin_id TEXT REFERENCES public.basins(id) ON DELETE SET NULL,
    name TEXT NOT NULL,
    hierarchy TEXT NOT NULL CHECK (hierarchy IN ('PRIMARY_VALLEY', 'SECONDARY_ARTERIAL', 'TERTIARY_FEEDER')),
    length_km NUMERIC(5,2) NOT NULL,
    design_capacity_m3_s NUMERIC(6,2) NOT NULL,
    current_silt_pct NUMERIC(4,1) NOT NULL DEFAULT 35.0,
    slope_gradient_pct NUMERIC(4,2) NOT NULL DEFAULT 0.15,
    backwater_susceptible BOOLEAN DEFAULT FALSE,
    coordinates JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Automated Gauge & Sensor Telemetry
CREATE TABLE IF NOT EXISTS public.sensor_telemetry (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    station_id TEXT NOT NULL,
    station_name TEXT NOT NULL,
    latitude NUMERIC(9,6) NOT NULL,
    longitude NUMERIC(9,6) NOT NULL,
    water_level_cm NUMERIC(5,1) NOT NULL,
    flow_velocity_m_s NUMERIC(4,2) NOT NULL,
    discharge_m3_s NUMERIC(6,2) NOT NULL,
    battery_pct INT CHECK (battery_pct BETWEEN 0 AND 100),
    status TEXT NOT NULL CHECK (status IN ('NORMAL', 'WARNING', 'CRITICAL', 'OFFLINE')),
    recorded_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Situational Awareness & Citizen Waterlogging Alerts
CREATE TABLE IF NOT EXISTS public.awareness_alerts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID,
    title TEXT NOT NULL,
    description TEXT,
    location_name TEXT NOT NULL,
    latitude NUMERIC(9,6) NOT NULL,
    longitude NUMERIC(9,6) NOT NULL,
    water_depth_cm NUMERIC(5,1) NOT NULL DEFAULT 15.0,
    severity TEXT NOT NULL CHECK (severity IN ('INFO', 'MODERATE', 'SEVERE', 'CRITICAL')),
    status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'VERIFYING', 'RESOLVED')),
    is_stranded BOOLEAN NOT NULL DEFAULT FALSE,
    upvotes INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. Alert Upvotes (Prevent double upvotes)
CREATE TABLE IF NOT EXISTS public.alert_upvotes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    alert_id UUID REFERENCES public.awareness_alerts(id) ON DELETE CASCADE,
    user_id UUID NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT unique_alert_user UNIQUE (alert_id, user_id)
);

-- Indexes for spatial and temporal queries
CREATE INDEX IF NOT EXISTS idx_hotspots_basin ON public.hotspots(basin_id);
CREATE INDEX IF NOT EXISTS idx_drains_basin ON public.stormwater_drains(basin_id);
CREATE INDEX IF NOT EXISTS idx_alerts_created_at ON public.awareness_alerts(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_alerts_status ON public.awareness_alerts(status);
CREATE INDEX IF NOT EXISTS idx_telemetry_station ON public.sensor_telemetry(station_id, recorded_at DESC);
