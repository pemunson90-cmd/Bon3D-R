// Shared closed terrain from the Astra terrain candidate preserved by Dot in e71fc67.
// Rendering, sphere contacts and ground probes use these same triangles.
                                           
                                 

                              
                                          
                                                                    
 
                          
                       
                                    
                                   
 
const CELL = 4;
const key = (x        , z        ) => `${x},${z}`;
const dot = (a    , b    ) => a.x * b.x + a.y * b.y + a.z * b.z;
const delta = (a    , b    )     => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });

export function createTerrain(bottom        )          {
  return { faces: [], cells: new Map(), bottom,
    min: { x: Infinity, y: Infinity, z: Infinity }, max: { x: -Infinity, y: -Infinity, z: -Infinity } };
}

/** Outward winding is explicit; no independent render triangulation or smoothed collision mesh. */
export function terrainFace(t         , a    , b    , c    , mat        ) {
  const ab = delta(b, a), ac = delta(c, a);
  const n = { x: ab.y * ac.z - ab.z * ac.y, y: ab.z * ac.x - ab.x * ac.z, z: ab.x * ac.y - ab.y * ac.x };
  const length = Math.hypot(n.x, n.y, n.z);
  if (length < 1e-8) throw new Error('Degenerate terrain face');
  n.x /= length; n.y /= length; n.z /= length;
  const aa = dot(ab, ab), abac = dot(ab, ac), cc = dot(ac, ac);
  const f              = { a, b, c, n, mat, ab, ac, aa, abac, cc, inv: 1 / (aa * cc - abac * abac) };
  t.faces.push(f);
  for (const p of [a, b, c]) for (const axis of ['x', 'y', 'z']         ) {
    t.min[axis] = Math.min(t.min[axis], p[axis]); t.max[axis] = Math.max(t.max[axis], p[axis]);
  }
  const x0 = Math.floor(Math.min(a.x, b.x, c.x) / CELL), x1 = Math.floor(Math.max(a.x, b.x, c.x) / CELL);
  const z0 = Math.floor(Math.min(a.z, b.z, c.z) / CELL), z1 = Math.floor(Math.max(a.z, b.z, c.z) / CELL);
  for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) {
    const k = key(x, z), bucket = t.cells.get(k);
    if (bucket) bucket.push(f); else t.cells.set(k, [f]);
  }
}

/** Exact vertical intersection with the same top triangles used by the renderer. */
export function terrainHeight(t         , x        , z        , nOut     )                {
  const faces = t.cells.get(key(Math.floor(x / CELL), Math.floor(z / CELL)));
  let height                = null;
  if (!faces) return null;
  for (const f of faces) {
    if (f.n.y <= 0.2) continue;
    const dx = x - f.a.x, dz = z - f.a.z;
    const det = f.ab.x * f.ac.z - f.ab.z * f.ac.x;
    const u = (dx * f.ac.z - dz * f.ac.x) / det, v = (f.ab.x * dz - f.ab.z * dx) / det;
    if (u < -1e-7 || v < -1e-7 || u + v > 1 + 1e-7) continue;
    const y = f.a.y + u * f.ab.y + v * f.ac.y;
    if (height === null || y > height) { height = y; if (nOut) Object.assign(nOut, f.n); }
  }
  return height;
}

const normal     = { x: 0, y: 1, z: 0 };
export function sphereVsTerrain(t         , px        , py        , pz        , r        , out         )          {
  if (px + r < t.min.x || px - r > t.max.x || pz + r < t.min.z || pz - r > t.max.z || py + r < t.min.y || py - r > t.max.y) return false;
  const top = terrainHeight(t, px, pz, normal);
  // Treat the closed terrain as a solid, including after a downward substep crosses a top face.
  if (top !== null && py <= top && py >= t.bottom) {
    if (py - t.bottom < (top - py) * normal.y) {
      out.nx = 0; out.ny = -1; out.nz = 0; out.depth = r + py - t.bottom;
    } else {
      out.nx = normal.x; out.ny = normal.y; out.nz = normal.z; out.depth = r + (top - py) * normal.y;
    }
    return true;
  }
  let best = 0;
  const x0 = Math.floor((px - r) / CELL), x1 = Math.floor((px + r) / CELL);
  const z0 = Math.floor((pz - r) / CELL), z1 = Math.floor((pz + r) / CELL);
  for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) {
    const faces = t.cells.get(key(x, z));
    if (!faces) continue;
    for (const f of faces) {
      const dx = px - f.a.x, dy = py - f.a.y, dz = pz - f.a.z;
      const d0 = dx * f.ab.x + dy * f.ab.y + dz * f.ab.z;
      const d1 = dx * f.ac.x + dy * f.ac.y + dz * f.ac.z;
      const u = (f.cc * d0 - f.abac * d1) * f.inv, v = (f.aa * d1 - f.abac * d0) * f.inv;
      let qx        , qy        , qz        ;
      if (u >= 0 && v >= 0 && u + v <= 1) {
        qx = f.a.x + u * f.ab.x + v * f.ac.x;
        qy = f.a.y + u * f.ab.y + v * f.ac.y;
        qz = f.a.z + u * f.ab.z + v * f.ac.z;
      } else {
        qx = f.a.x; qy = f.a.y; qz = f.a.z;
        let nearest = Infinity;
        const points = [f.a, f.b, f.c];
        for (let i = 0; i < 3; i++) {
          const a = points[i], b = points[(i + 1) % 3];
          const ex = b.x - a.x, ey = b.y - a.y, ez = b.z - a.z;
          const k = Math.max(0, Math.min(1, ((px - a.x) * ex + (py - a.y) * ey + (pz - a.z) * ez) / (ex * ex + ey * ey + ez * ez)));
          const ax = a.x + k * ex, ay = a.y + k * ey, az = a.z + k * ez;
          const d2 = (px - ax) ** 2 + (py - ay) ** 2 + (pz - az) ** 2;
          if (d2 < nearest) { nearest = d2; qx = ax; qy = ay; qz = az; }
        }
      }
      const ex = px - qx, ey = py - qy, ez = pz - qz;
      const distance = Math.hypot(ex, ey, ez), depth = r - distance;
      if (depth <= best) continue;
      best = depth;
      out.nx = distance > 1e-8 ? ex / distance : f.n.x;
      out.ny = distance > 1e-8 ? ey / distance : f.n.y;
      out.nz = distance > 1e-8 ? ez / distance : f.n.z;
      out.depth = depth;
    }
  }
  return best > 0;
}
