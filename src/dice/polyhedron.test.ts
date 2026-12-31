import { describe, expect, it } from 'vitest';
import { KIND_IDS, KINDS } from './kinds';
import { apply, dot } from './math';
import { faceOf, restingPose } from './render';

describe.each(KIND_IDS)('%s', (id) => {
  const kind = KINDS[id];

  it('has one face for each value', () => {
    expect(kind.faces).toHaveLength(kind.values.length);
    expect(new Set(kind.values).size).toBe(kind.values.length);
  });

  it('is fair: all faces lie equally far from the center', () => {
    const distances = kind.faces.map((f) => dot(f.normal, f.corners[0]!));
    for (const distance of distances) expect(distance).toBeCloseTo(distances[0]!);
  });

  it.each(kind.values)('shows %i on top and upright', (value) => {
    const pose = restingPose(faceOf(kind, value), kind.tilt, 0);
    const heights = kind.faces.map((f) => apply(pose, f.normal)[2]);
    expect(heights.indexOf(Math.max(...heights))).toBe(kind.values.indexOf(value));
    expect(apply(pose, faceOf(kind, value).up)[1]).toBeGreaterThan(0.85);
  });
});

it.each(['d6', 'd8', 'd10', 'd12', 'd20'] as const)('numbers opposite faces of a %s like a real die', (id) => {
  const { faces, values } = KINDS[id];
  for (const [i, face] of faces.entries()) {
    const opposite = faces.findIndex((f) => dot(f.normal, face.normal) < -0.999);
    expect(values[i]! + values[opposite]!).toBe(values.length + 1);
  }
});
