export const CAMERA_PRESETS = {
  bengaluru_basin: {
    id: 'bengaluru_basin',
    label: 'Bellandur–ORR Basin 3D',
    center: [77.6780, 12.9280],
    zoom: 13.6,
    pitch: 58,
    bearing: -32,
    description: 'Tech corridor & valley drainage towards Bellandur Lake'
  },
  ecospace: {
    id: 'ecospace',
    label: 'EcoSpace Underpass',
    center: [77.6848, 12.9260],
    zoom: 16.2,
    pitch: 65,
    bearing: 42,
    description: 'Critical low-elevation underpass depression bowl'
  },
  silk_board: {
    id: 'silk_board',
    label: 'Silk Board Junction',
    center: [77.6238, 12.9177],
    zoom: 15.5,
    pitch: 52,
    bearing: -15,
    description: 'Arterial bottleneck connecting Hosur Road & ORR'
  },
  rainbow_drive: {
    id: 'rainbow_drive',
    label: 'Rainbow Drive / Carmelaram',
    center: [77.7025, 12.9114],
    zoom: 15.8,
    pitch: 56,
    bearing: 18,
    description: 'Sarjapur Road residential catchment prone to backflow'
  },
  hebbal: {
    id: 'hebbal',
    label: 'Hebbal Flyover & Nagavara',
    center: [77.5970, 13.0358],
    zoom: 14.8,
    pitch: 48,
    bearing: -45,
    description: 'North Bengaluru gateway & lake spillway system'
  },
  karnataka_state: {
    id: 'karnataka_state',
    label: 'Karnataka State Basins',
    center: [76.5000, 14.2000],
    zoom: 7.2,
    pitch: 20,
    bearing: 0,
    description: 'State-wide stormwater valleys and coastal drains'
  }
};

export const DEFAULT_CAMERA = CAMERA_PRESETS.bengaluru_basin;
