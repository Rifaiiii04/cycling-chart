import { TerrainPoint } from "./chartToTerrain";

/**
 * Get terrain height at position X using linear interpolation
 * between the two surrounding terrain points.
 * This prevents the "teleporting up" bug when climbing hills.
 */
export function getTerrainHeight(x: number, terrain: TerrainPoint[]): number {
  if (terrain.length === 0) return 400;
  if (x <= terrain[0].x) return terrain[0].y;
  if (x >= terrain[terrain.length - 1].x) return terrain[terrain.length - 1].y;

  // Find the segment that contains x
  for (let i = 0; i < terrain.length - 1; i++) {
    const a = terrain[i];
    const b = terrain[i + 1];

    if (x >= a.x && x <= b.x) {
      // Linear interpolation between point a and point b
      const t = (x - a.x) / (b.x - a.x);
      return a.y + t * (b.y - a.y);
    }
  }

  return terrain[terrain.length - 1].y;
}
