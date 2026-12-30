// Procedural layout of the Colombo prototype district (metres, +X east, +Z south).
// Left-hand traffic: vehicles keep to the left of their direction of travel.
import { rng } from './math.js';

export const ROAD_HALF_WIDTH = 6;
export const LANE_OFFSET = 3;       // vehicles drive 3 m left of the road centreline
export const SIDEWALK_OFFSET = 8.5; // pedestrians walk on the left pavement
export const BUILD_MARGIN = 12;     // no buildings within 12 m of a road centreline
export const GRID = [-300, -150, 0, 150, 300];
export const BEACH_X = 400;
export const SEA_X = 420;
export const SEA_FLOOR = -4;
export const MOUNTAIN_Z = -440;
export const BOUNDS = { minX: -440, maxX: 470, minZ: -470, maxZ: 440 };

// Points of interest. block = [i, j] index of the city block (0..3 each), cell 0 = north-west corner.
export const POI_DEFS = [
  { id: 'fort', kind: 'landmark', block: [1, 2], name: { en: 'Colombo Fort', si: 'කොළඹ කොටුව' }, radius: 10, explore: true },
  { id: 'pettah', kind: 'shop', block: [0, 1], name: { en: 'Pettah Market', si: 'පිට්ටඹර වෙළඳපොළ' }, radius: 8, explore: true },
  { id: 'hospital', kind: 'hospital', block: [2, 0], name: { en: 'General Hospital', si: 'මහ රෝහල' }, radius: 10, explore: true },
  { id: 'police', kind: 'police', block: [3, 2], name: { en: 'Police Station', si: 'පොලිස් ස්ථානය' }, radius: 10, explore: true },
  { id: 'garage', kind: 'garage', block: [0, 3], name: { en: 'Garage', si: 'ගරාජය' }, radius: 9, explore: true },
  { id: 'fuel', kind: 'fuel', block: [2, 3], name: { en: 'Fuel Station', si: 'ඉන්ධන පිරවුම් හල' }, radius: 8, explore: true },
  { id: 'park', kind: 'park', block: [1, 0], name: { en: 'Viharamahadevi Park', si: 'විහාරමහාදේවි උද්‍යානය' }, radius: 12, explore: true },
  { id: 'port', kind: 'port', block: [3, 3], name: { en: 'Colombo Port', si: 'කොළඹ වරාය' }, radius: 12, explore: false },
];

const PALETTE = ['#e9dcc0', '#d9c7a6', '#f2efe6', '#c7d6dd', '#e0b48a', '#b5c9a0', '#efe3c8'];
const APARTMENT = ['#8a9bab', '#a7b4c0', '#c9ced6'];

export function blockCenter(i, j) {
  return { x: (GRID[i] + GRID[i + 1]) / 2, z: (GRID[j] + GRID[j + 1]) / 2 };
}

export function poiPosition(id) {
  const def = POI_DEFS.find((p) => p.id === id);
  if (!def) throw new Error(`Unknown POI ${id}`);
  const c = blockCenter(def.block[0], def.block[1]);
  const off = 31.5; // cell 0 centre offset
  return { x: c.x - off, z: c.z - off };
}

export function buildLayout(seed = 2026) {
  const rand = rng(seed);
  const nodes = [];
  const nodeAt = {};
  for (let i = 0; i < GRID.length; i++) {
    for (let j = 0; j < GRID.length; j++) {
      const n = { id: `${i}_${j}`, i, j, x: GRID[i], z: GRID[j] };
      nodes.push(n);
      nodeAt[n.id] = n;
    }
  }

  // Directed edges: every road segment exists once per direction.
  const edges = [];
  const outgoing = {};
  for (const n of nodes) outgoing[n.id] = [];
  const addEdge = (a, b, axis) => {
    const dx = b.x - a.x, dz = b.z - a.z;
    const len = Math.hypot(dx, dz);
    const e = {
      id: `${a.id}>${b.id}`, from: a.id, to: b.id, axis, len,
      ax: a.x, az: a.z, dx: dx / len, dz: dz / len,
    };
    edges.push(e);
    outgoing[a.id].push(e);
  };
  for (const a of nodes) {
    for (const b of nodes) {
      if (a.i === b.i && Math.abs(a.j - b.j) === 1) { addEdge(a, b, 'z'); }
      if (a.j === b.j && Math.abs(a.i - b.i) === 1) { addEdge(a, b, 'x'); }
    }
  }

  // Road strips (for rendering): horizontal roads along X at each GRID z, vertical along Z.
  const roads = [];
  for (const z of GRID) roads.push({ axis: 'x', x0: GRID[0], x1: GRID[GRID.length - 1], z0: z, z1: z });
  for (const x of GRID) roads.push({ axis: 'z', z0: GRID[0], z1: GRID[GRID.length - 1], x0: x, x1: x });

  // Buildings and POI landmarks.
  const buildings = [];
  const poiBlocks = {};
  for (const p of POI_DEFS) poiBlocks[`${p.block[0]}_${p.block[1]}`] = p;
  for (let i = 0; i < GRID.length - 1; i++) {
    for (let j = 0; j < GRID.length - 1; j++) {
      const c = blockCenter(i, j);
      const poi = poiBlocks[`${i}_${j}`];
      if (poi && (poi.kind === 'park')) continue; // park: trees only
      for (let k = 0; k < 4; k++) {
        const cx = c.x + ((k & 1) ? 31.5 : -31.5);
        const cz = c.z + ((k & 2) ? 31.5 : -31.5);
        if (poi && k === 0) {
          buildings.push(makeBuilding(`poi_${poi.id}`, cx, cz, 26, 26, poi.kind === 'port' ? 7 : 12, '#f4efe4', poi.kind));
          continue;
        }
        if (rand() < 0.18) continue; // open plots / gaps
        const hx = 16 + rand() * 9;
        const hz = 16 + rand() * 9;
        const roll = rand();
        let h, color, kind;
        if (roll < 0.45) { h = 6 + rand() * 4; color = PALETTE[Math.floor(rand() * PALETTE.length)]; kind = 'house'; }
        else if (roll < 0.75) { h = 8 + rand() * 5; color = PALETTE[Math.floor(rand() * PALETTE.length)]; kind = 'shop'; }
        else { h = 18 + rand() * 26; color = APARTMENT[Math.floor(rand() * APARTMENT.length)]; kind = 'apartment'; }
        buildings.push(makeBuilding(`b_${i}_${j}_${k}`, cx, cz, hx, hz, h, color, kind));
      }
    }
  }

  const parks = [];
  {
    const c = blockCenter(1, 0);
    parks.push({ x: c.x, z: c.z, half: 60 });
  }

  // Spawn points for traffic and patrols: edges with stable order.
  return { seed, nodes, nodeAt, edges, outgoing, roads, buildings, parks, rand };
}

function makeBuilding(id, cx, cz, hx, hz, h, color, kind) {
  return {
    id, cx, cz, hx, hz, h, color, kind,
    x0: cx - hx, x1: cx + hx, z0: cz - hz, z1: cz + hz, top: h,
  };
}
