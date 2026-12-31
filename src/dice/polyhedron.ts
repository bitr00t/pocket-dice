import { cross, dot, length, mean, normalize, sub, type Vec3 } from './math';

export interface Face {
  /** Corners, counter-clockwise when seen from outside. */
  corners: readonly Vec3[];
  center: Vec3;
  normal: Vec3;
  /** Direction in which the top of the number points. */
  up: Vec3;
}

export type NumberUp = 'corner' | 'edge';

const EPSILON = 1e-6;

/**
 * Finds the faces of a convex polyhedron from its corners alone: three corners
 * span a face if every other corner lies on or behind their plane.
 */
export function buildFaces(rawVertices: readonly Vec3[], numberUp: NumberUp): Face[] {
  const radius = Math.max(...rawVertices.map(length));
  const vertices = rawVertices.map((v): Vec3 => [v[0] / radius, v[1] / radius, v[2] / radius]);
  const faces: Face[] = [];

  for (const [i, a] of vertices.entries()) {
    for (const [j, b] of vertices.entries()) {
      for (const [k, c] of vertices.entries()) {
        if (i >= j || j >= k) continue;
        let normal = normalize(cross(sub(b, a), sub(c, a)));
        // The polyhedra are centered on the origin, so normals point away from it.
        if (dot(normal, a) < 0) normal = [-normal[0], -normal[1], -normal[2]];
        const distance = dot(normal, a);
        if (vertices.some((v) => dot(normal, v) > distance + EPSILON)) continue;
        if (faces.some((f) => dot(f.normal, normal) > 1 - EPSILON)) continue;
        const corners = vertices.filter((v) => dot(normal, v) > distance - EPSILON);
        faces.push(createFace(corners, normal, numberUp));
      }
    }
  }
  return faces;
}

function createFace(unsorted: readonly Vec3[], normal: Vec3, numberUp: NumberUp): Face {
  const center = mean(unsorted);
  // The corner farthest from the center is the pole of a d10's kite-shaped face.
  const tip = unsorted.reduce((best, v) =>
    length(sub(v, center)) > length(sub(best, center)) + EPSILON ? v : best,
  );
  const xAxis = normalize(sub(tip, center));
  const yAxis = cross(normal, xAxis);
  const angle = (v: Vec3) => {
    const d = sub(v, center);
    const a = Math.atan2(dot(d, yAxis), dot(d, xAxis));
    return a < -EPSILON ? a + 2 * Math.PI : a;
  };
  const corners = unsorted.toSorted((a, b) => angle(a) - angle(b));
  const target = numberUp === 'corner' ? tip : mean(corners.slice(0, 2));
  return { corners, center, normal, up: normalize(sub(target, center)) };
}

/**
 * Orders faces the way real dice are numbered: face `i` and face `n - 1 - i`
 * lie opposite each other. A d4 has no opposite faces and keeps its order.
 */
export function pairOpposites(faces: readonly Face[]): Face[] {
  const result = Array.from<Face | undefined>({ length: faces.length });
  const open = [...faces];
  let low = 0;
  let high = faces.length - 1;
  while (open.length > 0) {
    const face = open.shift()!;
    const opposite = open.findIndex((f) => dot(f.normal, face.normal) < -1 + EPSILON);
    // Alternate sides so that high and low numbers are mixed around the die.
    const lowFirst = low % 2 === 0;
    if (opposite === -1) {
      result[low++] = face;
      continue;
    }
    const [other] = open.splice(opposite, 1);
    result[lowFirst ? low : high] = face;
    result[lowFirst ? high : low] = other;
    low++;
    high--;
  }
  return result as Face[];
}
