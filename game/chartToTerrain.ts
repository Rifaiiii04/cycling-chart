export type TerrainPoint = {
  x: number;
  y: number;
};

/**
 * Convert chart values into terrain points.
 * Wider spacing (200px) creates a full, scrollable track.
 * Height range uses most of the viewport for dramatic terrain.
 */
export function chartToTerrain(
  values: number[],
  svgHeight: number = 500
): TerrainPoint[] {
  if (values.length === 0) return [];

  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1; // prevent division by zero

  const topPadding = 60;
  const bottomPadding = 80;
  const usableHeight = svgHeight - topPadding - bottomPadding;

  return values.map((value, index) => {
    const normalized = (value - min) / range;

    return {
      x: index * 200, // 4x wider than before (was 50)
      y: svgHeight - bottomPadding - normalized * usableHeight,
    };
  });
}
