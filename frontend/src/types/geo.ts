export interface GeoJsonFeature<G = GeoJsonGeometry, P = Record<string, unknown>> {
  type: "Feature";
  id?: string | number;
  properties: P;
  geometry: G;
}

export type GeoJsonGeometry =
  | { type: "Point"; coordinates: [number, number] }
  | { type: "LineString"; coordinates: [number, number][] }
  | { type: "MultiLineString"; coordinates: [number, number][][] }
  | { type: "Polygon"; coordinates: [number, number][][] };

export interface GeoJsonFeatureCollection<G = GeoJsonGeometry, P = Record<string, unknown>> {
  type: "FeatureCollection";
  features: GeoJsonFeature<G, P>[];
}
