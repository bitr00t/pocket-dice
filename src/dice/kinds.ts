import type { Vec3 } from './math';
import { buildFaces, pairOpposites, type Face, type NumberUp } from './polyhedron';

export const KIND_IDS = ['d4', 'd6', 'd8', 'd10', 'd10-0', 'd12', 'd20'] as const;
export type KindId = (typeof KIND_IDS)[number];

export interface DieKind {
  id: KindId;
  /** Read out by screen readers. */
  range: string;
  faces: readonly Face[];
  /** Value of each face, in the same order as `faces`. */
  values: readonly number[];
  label: (value: number) => string;
  color: string;
  ink: string;
  /** Number height and die size, relative to the die's radius. */
  textSize: number;
  size: number;
  /** How far the resting die leans, so that its sides stay visible. */
  tilt: number;
}

const signs = [-1, 1] as const;
const phi = (1 + Math.sqrt(5)) / 2;

const tetrahedron: Vec3[] = [
  [1, 1, 1],
  [-1, -1, 1],
  [-1, 1, -1],
  [1, -1, -1],
];
const cube: Vec3[] = signs.flatMap((x) => signs.flatMap((y) => signs.map((z): Vec3 => [x, y, z])));
const octahedron: Vec3[] = signs.flatMap((s): Vec3[] => [
  [s, 0, 0],
  [0, s, 0],
  [0, 0, s],
]);
const icosahedron: Vec3[] = signs.flatMap((a) =>
  signs.flatMap((b): Vec3[] => [
    [0, a, b * phi],
    [a, b * phi, 0],
    [b * phi, 0, a],
  ]),
);
const dodecahedron: Vec3[] = [
  ...cube,
  ...signs.flatMap((a) =>
    signs.flatMap((b): Vec3[] => [
      [0, a / phi, b * phi],
      [a / phi, b * phi, 0],
      [b * phi, 0, a / phi],
    ]),
  ),
];
// Pentagonal trapezohedron: two poles and a zigzag belt. This belt height is
// the one that makes each kite-shaped face flat.
const belt = Math.tan(Math.PI / 10) ** 2;
const trapezohedron: Vec3[] = [
  [0, 0, 1],
  [0, 0, -1],
  ...Array.from({ length: 10 }, (_, i): Vec3 => {
    const angle = (i * Math.PI) / 5;
    return [Math.cos(angle), Math.sin(angle), i % 2 === 0 ? belt : -belt];
  }),
];

const oneTo = (n: number) => Array.from({ length: n }, (_, i) => i + 1);
const shape = (vertices: readonly Vec3[], numberUp: NumberUp = 'corner') =>
  pairOpposites(buildFaces(vertices, numberUp));

const d10Faces = shape(trapezohedron);

export const KINDS: Record<KindId, DieKind> = {
  d4: {
    id: 'd4',
    range: '1 to 4',
    faces: shape(tetrahedron),
    values: oneTo(4),
    label: String,
    color: '#eba922',
    ink: '#2b1a05',
    textSize: 0.84,
    size: 1.08,
    tilt: 0.42,
  },
  d6: {
    id: 'd6',
    range: '1 to 6',
    faces: shape(cube, 'edge'),
    values: oneTo(6),
    label: String,
    color: '#f3ead9',
    ink: '#2a1b30',
    textSize: 1.05,
    size: 1,
    tilt: 0.34,
  },
  d8: {
    id: 'd8',
    range: '1 to 8',
    faces: shape(octahedron),
    values: oneTo(8),
    label: String,
    color: '#1c8f73',
    ink: '#ffffff',
    textSize: 0.82,
    size: 1.02,
    tilt: 0.2,
  },
  d10: {
    id: 'd10',
    range: '1 to 10',
    faces: d10Faces,
    values: oneTo(10),
    label: String,
    color: '#2f5fd0',
    ink: '#ffffff',
    textSize: 0.68,
    size: 1.04,
    tilt: 0.12,
  },
  // The tens die of a percentile pair. Rolled together with a d10 the sum is 1 to 100.
  'd10-0': {
    id: 'd10-0',
    range: '00 to 90',
    faces: d10Faces,
    values: Array.from({ length: 10 }, (_, i) => i * 10),
    label: (value) => String(value).padStart(2, '0'),
    color: '#8ccbe8',
    ink: '#0c2540',
    textSize: 0.62,
    size: 1.04,
    tilt: 0.12,
  },
  d12: {
    id: 'd12',
    range: '1 to 12',
    faces: shape(dodecahedron),
    values: oneTo(12),
    label: String,
    color: '#dd5a26',
    ink: '#ffffff',
    textSize: 0.66,
    size: 1,
    tilt: 0.14,
  },
  d20: {
    id: 'd20',
    range: '1 to 20',
    faces: shape(icosahedron),
    values: oneTo(20),
    label: String,
    color: '#d23a7c',
    ink: '#ffffff',
    textSize: 0.56,
    size: 1.06,
    tilt: 0.1,
  },
};
