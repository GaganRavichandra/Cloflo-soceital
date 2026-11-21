export const INFRASTRUCTURE_NODES = {
  sluice_gates: [
    {
      id: 'gate_bellandur_inlet',
      name: 'Bellandur West Inflow Sluice Gate',
      coordinates: [77.6625, 12.9328],
      status: 'OPEN_75_PCT',
      max_flow_rate_m3_s: 180,
      current_flow_m3_s: 124.5,
      automation_mode: 'SCADA_AUTO'
    },
    {
      id: 'gate_varthur_outlet',
      name: 'Varthur Waste Weir & Sluice Barrage',
      coordinates: [77.7460, 12.9465],
      status: 'OPEN_100_PCT',
      max_flow_rate_m3_s: 220,
      current_flow_m3_s: 178.2,
      automation_mode: 'SCADA_AUTO'
    },
    {
      id: 'gate_agara_spillway',
      name: 'Agara Lake Surplus Weir Gate',
      coordinates: [77.6340, 12.9215],
      status: 'OPERATIONAL',
      max_flow_rate_m3_s: 85,
      current_flow_m3_s: 46.0,
      automation_mode: 'MANUAL_SUPERVISED'
    }
  ],
  pumping_stations: [
    {
      id: 'pump_ecospace',
      name: 'EcoSpace High-Discharge Sump Dewatering Station',
      coordinates: [77.6842, 12.9265],
      pump_capacity_hp: 450,
      discharge_lps: 3200,
      active_pumps: 3,
      total_pumps: 4,
      generator_backup: 'ONLINE'
    },
    {
      id: 'pump_silk_board',
      name: 'Silk Board Junction Mobile Trailer Pump',
      coordinates: [77.6242, 12.9180],
      pump_capacity_hp: 180,
      discharge_lps: 1200,
      active_pumps: 2,
      total_pumps: 2,
      generator_backup: 'ONLINE'
    },
    {
      id: 'pump_rainbow_drive',
      name: 'Rainbow Drive Emergency Stormwater Bypass Sump',
      coordinates: [77.7020, 12.9110],
      pump_capacity_hp: 220,
      discharge_lps: 1800,
      active_pumps: 2,
      total_pumps: 3,
      generator_backup: 'ONLINE'
    }
  ],
  sensor_stations: [
    {
      id: 'SEN_BELL_01',
      station_id: 'SEN_BELL_01',
      station_name: 'Bellandur Lake Inflow Radar Gauge',
      coordinates: [77.6715, 12.9298],
      water_level_cm: 142.5,
      flow_velocity_m_s: 2.4,
      discharge_m3_s: 98.6,
      battery_pct: 94,
      status: 'WARNING',
      recorded_at: '2026-11-21T04:45:00Z'
    },
    {
      id: 'SEN_ECO_02',
      station_id: 'SEN_ECO_02',
      station_name: 'EcoSpace Underpass Ultrasonic Depth Sensor',
      coordinates: [77.6845, 12.9262],
      water_level_cm: 62.0,
      flow_velocity_m_s: 1.1,
      discharge_m3_s: 28.4,
      battery_pct: 88,
      status: 'CRITICAL',
      recorded_at: '2026-11-21T04:47:00Z'
    },
    {
      id: 'SEN_SILK_03',
      station_id: 'SEN_SILK_03',
      station_name: 'Silk Board Inundation Acoustic Gauge',
      coordinates: [77.6235, 12.9178],
      water_level_cm: 41.2,
      flow_velocity_m_s: 0.8,
      discharge_m3_s: 18.2,
      battery_pct: 91,
      status: 'CRITICAL',
      recorded_at: '2026-11-21T04:48:00Z'
    },
    {
      id: 'SEN_AGARA_04',
      station_id: 'SEN_AGARA_04',
      station_name: 'Agara Lake Inflow Hydrostatic Sensor',
      coordinates: [77.6335, 12.9212],
      water_level_cm: 88.0,
      flow_velocity_m_s: 1.8,
      discharge_m3_s: 45.0,
      battery_pct: 97,
      status: 'NORMAL',
      recorded_at: '2026-11-21T04:50:00Z'
    },
    {
      id: 'SEN_VARTH_05',
      station_id: 'SEN_VARTH_05',
      station_name: 'Varthur Lake Outflow Sluice Telemetry',
      coordinates: [77.7442, 12.9468],
      water_level_cm: 195.0,
      flow_velocity_m_s: 2.9,
      discharge_m3_s: 142.1,
      battery_pct: 85,
      status: 'WARNING',
      recorded_at: '2026-11-21T04:51:00Z'
    }
  ]
};
