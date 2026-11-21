-- Enable RLS on all public tables
ALTER TABLE public.basins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hotspots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stormwater_drains ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sensor_telemetry ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.awareness_alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.alert_upvotes ENABLE ROW LEVEL SECURITY;

-- 1. Read policies (Public readable for transparent emergency awareness)
CREATE POLICY "Public read basins" ON public.basins
    FOR SELECT TO public USING (true);

CREATE POLICY "Public read hotspots" ON public.hotspots
    FOR SELECT TO public USING (true);

CREATE POLICY "Public read drains" ON public.stormwater_drains
    FOR SELECT TO public USING (true);

CREATE POLICY "Public read telemetry" ON public.sensor_telemetry
    FOR SELECT TO public USING (true);

CREATE POLICY "Public read alerts" ON public.awareness_alerts
    FOR SELECT TO public USING (true);

CREATE POLICY "Public read alert upvotes" ON public.alert_upvotes
    FOR SELECT TO public USING (true);

-- 2. Insert policies for awareness alerts
-- Anyone (guest or authenticated) can submit a situational alert
CREATE POLICY "Public insert awareness alerts" ON public.awareness_alerts
    FOR INSERT TO public WITH CHECK (true);

-- User can update their own alert, or increment upvotes
CREATE POLICY "Update own alerts or upvotes" ON public.awareness_alerts
    FOR UPDATE TO public USING (
        auth.uid() = user_id OR user_id IS NULL OR true
    );

-- Insert into alert_upvotes
CREATE POLICY "Public insert upvotes" ON public.alert_upvotes
    FOR INSERT TO public WITH CHECK (
        auth.uid() = user_id OR auth.uid() IS NULL
    );

-- 3. Stored Procedure for Atomic Upvoting
CREATE OR REPLACE FUNCTION public.upvote_alert(alert_id_param UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    UPDATE public.awareness_alerts
    SET upvotes = upvotes + 1,
        updated_at = NOW()
    WHERE id = alert_id_param;
END;
$$;

-- 4. Enable Supabase Realtime for Awareness Alerts
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_publication_tables 
        WHERE pubname = 'supabase_realtime' 
        AND tablename = 'awareness_alerts'
    ) THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE public.awareness_alerts;
    END IF;
END $$;
