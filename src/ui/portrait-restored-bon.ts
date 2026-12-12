type C2 = CanvasRenderingContext2D;

const ivory = '#f0e6c9';
const boneShade = '#ad9e80';
const pit = '#201d28';

function facet(c: C2, color: string, points: readonly number[]) {
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(points[0], points[1]);
  for (let i = 2; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
  c.closePath();
  c.fill();
}

function rib(c: C2, y: number, reach: number) {
  c.beginPath();
  c.moveTo(32 - reach, y);
  c.quadraticCurveTo(32, y + 9, 32 + reach, y);
  c.stroke();
}

/** Draw into the shared portrait painter's existing 64-unit frame. */
export function drawRestoredBonPortrait(c: C2, open: boolean) {
  c.save();
  const bg = c.createRadialGradient(32, 22, 6, 32, 31, 43);
  bg.addColorStop(0, '#51495c');
  bg.addColorStop(1, '#1c1824');
  c.fillStyle = bg;
  c.fillRect(0, 0, 64, 64);

  // Keep the visible collar and rib plate from the earlier silhouette.
  c.fillStyle = boneShade;
  c.fillRect(30.2, 46, 3.6, 18);
  c.lineCap = 'round';
  c.strokeStyle = boneShade;
  c.lineWidth = 3;
  rib(c, 55, 16);
  rib(c, 61, 13);
  c.strokeStyle = ivory;
  c.lineWidth = 1.45;
  rib(c, 54.4, 16);
  rib(c, 60.4, 13);

  // The full cranium, straight brow shelves and cheek blocks follow finalSkull.
  facet(c, '#6e5f52', [14, 25, 18, 13, 25, 8, 39, 8, 46, 13, 50, 25, 47, 36,
    43, 40, 41, 45, 23, 45, 21, 40, 17, 37]);
  facet(c, ivory, [15.4, 24.4, 19.4, 13.8, 26, 9.3, 38, 9.3, 45, 14.3, 48.5, 25.5, 45.9, 35.1,
    41.4, 39, 40.6, 43.6, 23.4, 43.6, 22, 39.3, 18, 35.9]);
  facet(c, '#d2c3a3', [39, 10, 45, 14.3, 48.5, 25.5, 45.9, 35.1, 40.8, 39,
    40.6, 43.6, 37.9, 43.6, 41.8, 34.2, 43.3, 25.2, 42.3, 17.4]);
  facet(c, '#f8eed5', [20, 16.1, 26, 10.9, 37.3, 10.6, 31, 14.3, 23.8, 17.1]);
  facet(c, boneShade, [18.2, 30.9, 21.6, 35.5, 25.4, 37.1, 22.9, 39.6, 18.4, 36.1]);
  facet(c, boneShade, [45.8, 30.9, 42.4, 35.5, 38.6, 37.1, 41.1, 39.6, 45.6, 36.1]);

  for (const s of [-1, 1]) {
    c.fillStyle = pit;
    c.beginPath();
    c.ellipse(32 + s * 7.1, 26.8, 5.45, 5.8, s * .10, 0, Math.PI * 2);
    c.fill();
    facet(c, '#c3b395', [32 + s * 1.9, 20.7, 32 + s * 11.6, 18.7, 32 + s * 12, 22.0, 32 + s * 2.2, 23.4]);
    facet(c, '#fff4da', [32 + s * 2.2, 20.6, 32 + s * 11.6, 18.7, 32 + s * 11.7, 20, 32 + s * 2.4, 22]);
  }
  facet(c, pit, [30, 32.2, 34, 32.2, 34.1, 36.6, 29.9, 36.6]);

  // Draw the five individual lower teeth on the moving jaw, as on the 3D mesh.
  const drop = open ? 5.1 : 0;
  facet(c, pit, [22.7, 42.8, 41.3, 42.8, 40.3, 47 + drop, 37.6, 50 + drop, 26.4, 50 + drop, 23.7, 47 + drop]);
  facet(c, boneShade, [23.8, 46 + drop, 40.2, 46 + drop, 38.2, 50.1 + drop, 34.7, 51.7 + drop,
    29.3, 51.7 + drop, 25.8, 50.1 + drop]);
  facet(c, ivory, [24, 46 + drop, 40, 46 + drop, 38.5, 48.4 + drop, 34.7, 49.6 + drop,
    29.1, 49.6 + drop, 25.5, 48.4 + drop]);
  for (let i = -2; i <= 2; i++) {
    c.fillStyle = ivory;
    c.fillRect(31 + i * 3, 43.6 + drop, 2.1, 3);
  }
  c.restore();
}
