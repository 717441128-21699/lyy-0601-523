export interface Point {
  longitude: number;
  latitude: number;
}

export interface Polygon {
  points: Point[];
}

export function createPointWKT(point: Point): string {
  return `SRID=4326;POINT(${point.longitude} ${point.latitude})`;
}

export function createPolygonWKT(polygon: Polygon): string {
  if (polygon.points.length < 3) {
    throw new Error('Polygon must have at least 3 points');
  }

  const coordinates = polygon.points.map((p) => `${p.longitude} ${p.latitude}`).join(', ');
  const firstPoint = `${polygon.points[0].longitude} ${polygon.points[0].latitude}`;

  return `SRID=4326;POLYGON((${coordinates}, ${firstPoint}))`;
}

export function parsePointWKT(wkt: string): Point | null {
  if (!wkt) return null;
  const match = wkt.match(/POINT\(([-+]?\d+\.?\d*) ([-+]?\d+\.?\d*)\)/);
  if (!match) return null;
  return {
    longitude: parseFloat(match[1]),
    latitude: parseFloat(match[2]),
  };
}

export function haversineDistance(point1: Point, point2: Point): number {
  const R = 6371;
  const dLat = toRad(point2.latitude - point1.latitude);
  const dLon = toRad(point2.longitude - point1.longitude);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(point1.latitude)) *
      Math.cos(toRad(point2.latitude)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function toRad(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

export function isValidPoint(point: Point): boolean {
  return (
    point &&
    typeof point.longitude === 'number' &&
    typeof point.latitude === 'number' &&
    point.longitude >= -180 &&
    point.longitude <= 180 &&
    point.latitude >= -90 &&
    point.latitude <= 90
  );
}
