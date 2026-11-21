-- Seed Basins
INSERT INTO public.basins (id, name, region, description, total_area_sqkm, composite_cn, center_lat, center_lon)
VALUES 
    ('bellandur_orr_basin', 'Bellandur–ORR Watershed Basin', 'Bengaluru Urban', 'High-density tech corridor draining through Koramangala-Challaghatta valley into Bellandur Lake and Varthur Lake', 148.5, 88.4, 12.9260, 77.6848),
    ('hebbal_valley_basin', 'Hebbal Valley Basin', 'Bengaluru North', 'North Bengaluru catchment draining into Hebbal, Nagavara, and Jakkur lakes along Airport Corridor', 112.0, 84.2, 13.0358, 77.5970),
    ('vrishabhavathi_basin', 'Vrishabhavathi Valley Basin', 'Bengaluru West', 'Industrial and urban western basin feeding the Vrishabhavathi river system', 165.2, 86.8, 12.9412, 77.5255),
    ('mangaluru_coastal_basin', 'Mangaluru Netravati-Gurupura Coastal Basin', 'Dakshina Kannada', 'Steep coastal catchment susceptible to flash tidal surge and urban stormwater flooding', 95.4, 78.6, 12.9141, 74.8560)
ON CONFLICT (id) DO UPDATE SET 
    name = EXCLUDED.name,
    composite_cn = EXCLUDED.composite_cn;

-- Seed Critical Waterlogging Hotspots
INSERT INTO public.hotspots (id, basin_id, name, locality, latitude, longitude, elevation_m, critical_threshold_cm, historical_peak_depth_cm, risk_category, drainage_link)
VALUES
    ('hs_ecospace', 'bellandur_orr_basin', 'EcoSpace Outer Ring Road Underpass', 'Bellandur / Devarabisanahalli', 12.9260, 77.6848, 874.2, 20.0, 72.0, 'CRITICAL', 'Koramangala Valley Primary Rajakaluve 4B'),
    ('hs_silk_board', 'bellandur_orr_basin', 'Central Silk Board Junction & U-Turn', 'BTM / HSR Entrance', 12.9177, 77.6238, 882.0, 15.0, 58.0, 'CRITICAL', 'Madivala Lake Surplus Channel'),
    ('hs_rainbow_drive', 'bellandur_orr_basin', 'Rainbow Drive Layout & Carmelaram Gate', 'Sarjapur Road', 12.9114, 77.7025, 870.5, 25.0, 95.0, 'CRITICAL', 'Junnasandra–Saul Kere Feeder Drain'),
    ('hs_marathahalli', 'bellandur_orr_basin', 'Marathahalli Multiplex Service Road', 'Marathahalli ORR', 12.9562, 77.7011, 888.1, 18.0, 48.0, 'SEVERE', 'Challaghatta Primary Outfall'),
    ('hs_manyata', 'hebbal_valley_basin', 'Manyata Tech Park Gate 1 & 2', 'Nagavara ORR', 13.0478, 77.6208, 895.0, 20.0, 55.0, 'SEVERE', 'Nagavara Lake Inflow SWD'),
    ('hs_hebbal_flyover', 'hebbal_valley_basin', 'Hebbal Flyover Loops & Esteem Mall', 'Hebbal / Bellary Road', 13.0358, 77.5970, 898.3, 15.0, 42.0, 'MODERATE', 'Hebbal Lake Feeder Channel'),
    ('hs_hsr_sec6', 'bellandur_orr_basin', 'HSR Layout Sector 6 & 14th Main Depression', 'HSR Layout', 12.9145, 77.6385, 878.0, 18.0, 50.0, 'SEVERE', 'Agara Lake Inflow Channel'),
    ('hs_domlur_bridge', 'bellandur_orr_basin', 'Domlur Intermediate Ring Road Flyover Dip', 'Domlur', 12.9609, 77.6387, 889.0, 15.0, 38.0, 'MODERATE', 'Koramangala Valley Upper Drain'),
    ('hs_mangaluru_kottara', 'mangaluru_coastal_basin', 'Kottara Chowki Stormwater Sump', 'Mangaluru Coastal Highway', 12.9050, 74.8390, 12.0, 25.0, 85.0, 'CRITICAL', 'Gurupura Tidal Estuary Drain')
ON CONFLICT (id) DO UPDATE SET
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude;

-- Seed Stormwater Drains (Rajakaluves)
INSERT INTO public.stormwater_drains (id, basin_id, name, hierarchy, length_km, design_capacity_m3_s, current_silt_pct, slope_gradient_pct, backwater_susceptible, coordinates)
VALUES
    ('swd_kc_primary', 'bellandur_orr_basin', 'K&C Valley Primary Rajakaluve (Agara to Bellandur)', 'PRIMARY_VALLEY', 9.8, 140.0, 42.0, 0.12, true, '[[77.632, 12.921], [77.654, 12.924], [77.674, 12.928], [77.684, 12.932]]'::jsonb),
    ('swd_bellandur_varthur', 'bellandur_orr_basin', 'Bellandur to Varthur Main Outlet Canal', 'PRIMARY_VALLEY', 6.2, 180.0, 55.0, 0.08, true, '[[77.685, 12.934], [77.712, 12.941], [77.742, 12.946]]'::jsonb),
    ('swd_ecospace_lateral', 'bellandur_orr_basin', 'EcoSpace-Devarabisanahalli Secondary Drain', 'SECONDARY_ARTERIAL', 3.4, 35.0, 68.0, 0.05, true, '[[77.680, 12.922], [77.684, 12.926], [77.690, 12.928]]'::jsonb),
    ('swd_silk_board_feeder', 'bellandur_orr_basin', 'BTM-Madivala Surplus SWD to Silk Board', 'SECONDARY_ARTERIAL', 4.1, 45.0, 48.0, 0.10, false, '[[77.618, 12.915], [77.623, 12.917], [77.630, 12.920]]'::jsonb),
    ('swd_hebbal_primary', 'hebbal_valley_basin', 'Hebbal Valley Trunk SWD (Nagavara Corridor)', 'PRIMARY_VALLEY', 11.4, 110.0, 30.0, 0.18, false, '[[77.595, 13.030], [77.615, 13.042], [77.635, 13.055]]'::jsonb)
ON CONFLICT (id) DO UPDATE SET
    design_capacity_m3_s = EXCLUDED.design_capacity_m3_s,
    current_silt_pct = EXCLUDED.current_silt_pct;

-- Seed Automated Sensor Telemetry
INSERT INTO public.sensor_telemetry (station_id, station_name, latitude, longitude, water_level_cm, flow_velocity_m_s, discharge_m3_s, battery_pct, status)
VALUES
    ('SEN_BELL_01', 'Bellandur Lake Inflow Weir Gauge', 12.9298, 77.6715, 142.5, 2.4, 98.6, 94, 'WARNING'),
    ('SEN_ECO_02', 'EcoSpace Stormwater Sump Radar', 12.9262, 77.6845, 62.0, 1.1, 28.4, 88, 'CRITICAL'),
    ('SEN_SILK_03', 'Silk Board Underpass Ultrasonic Sensor', 12.9178, 77.6235, 41.2, 0.8, 18.2, 91, 'CRITICAL'),
    ('SEN_AGARA_04', 'Agara Lake Spillway Telemetry', 12.9212, 77.6335, 88.0, 1.8, 45.0, 97, 'NORMAL'),
    ('SEN_VARTH_05', 'Varthur Lake Outflow Sluice Gate', 12.9468, 77.7442, 195.0, 2.9, 142.1, 85, 'WARNING')
ON CONFLICT DO NOTHING;

-- Seed Situational Awareness Alerts
INSERT INTO public.awareness_alerts (title, description, location_name, latitude, longitude, water_depth_cm, severity, status, is_stranded, upvotes)
VALUES
    ('EcoSpace Underpass Submerged - Both Lanes Blocked', 'Torrential overflow from lateral drain 4B has flooded both service lanes. Sedans and autos stuck. BMTC buses diverted via Sarjapur flyover.', 'EcoSpace ORR, Bellandur', 12.9260, 77.6848, 54.0, 'CRITICAL', 'ACTIVE', true, 48),
    ('Silk Board Junction Water Accumulation 35cm', 'Water accumulation at lower depression towards Hosur Road turn. Heavy traffic slow crawl.', 'Central Silk Board Junction', 12.9177, 77.6238, 36.0, 'SEVERE', 'ACTIVE', false, 31),
    ('Rainbow Drive Layout Stormwater Backflow', 'Inflow drain from Sarjapur road overflowing into layout entry gate. Emergency high-discharge dewatering pump active.', 'Rainbow Drive, Sarjapur Road', 12.9114, 77.7025, 48.0, 'CRITICAL', 'VERIFYING', true, 26),
    ('Manyata Gate 2 Service Road Clear', 'Water receding rapidly after BBMP SWD team cleared trash screen blockage at Nagavara junction.', 'Manyata Tech Park Gate 2', 13.0478, 77.6208, 10.0, 'INFO', 'RESOLVED', false, 15),
    ('Marathahalli Underbridge Slow Traffic', '20cm water film on slow lane near Kalamandir. Two-wheelers advised to take elevated flyover.', 'Marathahalli Bridge', 12.9562, 77.7011, 22.0, 'MODERATE', 'ACTIVE', false, 12);
