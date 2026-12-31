import { type DieKind } from './kinds';
import { apply, cross, dot, multiply, normalize, rotation, type Mat3, type Vec3 } from './math';
import type { Face } from './polyhedron';
import type { TableDie } from './roll';

/** Radius of a die relative to its cell. The rest is room for shadow and bounce. */
const RADIUS = 0.41;
const LIGHT = normalize([-0.45, 0.75, 1]);
const FONT = "'Grenze Gotisch Variable', 'Grenze Gotisch', serif";

/** Turns the die so that `face` looks at the viewer with its number upright. */
export function restingPose(face: Face, tilt: number, twist: number): Mat3 {
  const right = cross(face.up, face.normal);
  const facing: Mat3 = [right, face.up, face.normal];
  const lean = multiply(rotation([1, 0, 0], tilt), rotation([0, 1, 0], -tilt * 0.8));
  return multiply(lean, multiply(rotation([0, 0, 1], twist), facing));
}

export const faceOf = (kind: DieKind, value: number): Face =>
  kind.faces[kind.values.indexOf(value)] ?? kind.faces[0]!;

const easeOut = (t: number) => 1 - (1 - t) ** 3;

/** Draws one frame and returns true while the die is still moving. */
export function drawDie(
  canvas: HTMLCanvasElement,
  kind: DieKind,
  die: TableDie,
  size: number,
  now: number,
): boolean {
  const ratio = window.devicePixelRatio || 1;
  const pixels = Math.round(size * ratio);
  if (canvas.width !== pixels || canvas.height !== pixels) canvas.width = canvas.height = pixels;
  const ctx = canvas.getContext('2d');
  if (!ctx) return false;

  const value = die.value ?? kind.values.at(-1)!;
  let pose = restingPose(faceOf(kind, value), kind.tilt, die.throw?.twist ?? 0);
  let lift = 0;
  let progress = 1;
  let offset = '';
  if (die.throw && die.throw.duration > 0) {
    progress = Math.min(1, Math.max(0, (now - die.throw.startedAt) / die.throw.duration));
    const left = 1 - easeOut(progress);
    pose = multiply(rotation(die.throw.axis, die.throw.spin * left), pose);
    lift = Math.abs(Math.cos(progress * Math.PI * 2.5)) * (1 - progress) ** 1.5;
    if (progress < 1) {
      offset = `translate(${die.throw.from[0] * left * size}px, ${die.throw.from[1] * left * size}px)`;
    }
  }
  canvas.style.transform = offset;

  const settled = easeOut(Math.max(0, (progress - 0.7) / 0.3));
  const radius = size * RADIUS * kind.size * (1 - 0.14 * (1 - lift));
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.clearRect(0, 0, size, size);
  drawShadow(ctx, size, radius, lift);
  drawFaces(ctx, kind, pose, value, settled, [size / 2, size / 2 - lift * size * 0.1], radius, ratio);
  return progress < 1;
}

function drawShadow(ctx: CanvasRenderingContext2D, size: number, radius: number, lift: number) {
  const x = size / 2 + radius * (0.1 + lift * 0.3);
  const y = size / 2 + radius * (0.2 + lift * 0.4);
  const gradient = ctx.createRadialGradient(x, y, radius * 0.45, x, y, radius * 1.02);
  gradient.addColorStop(0, `rgb(20 6 28 / ${0.42 - lift * 0.25})`);
  gradient.addColorStop(1, 'rgb(20 6 28 / 0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
}

function drawFaces(
  ctx: CanvasRenderingContext2D,
  kind: DieKind,
  pose: Mat3,
  topValue: number,
  settled: number,
  [cx, cy]: readonly [number, number],
  radius: number,
  ratio: number,
) {
  ctx.lineJoin = 'round';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';

  // The dice are convex, so drawing only faces turned to the viewer is enough.
  for (const [i, face] of kind.faces.entries()) {
    const normal = apply(pose, face.normal);
    if (normal[2] <= 0.001) continue;
    const value = kind.values[i];
    const isTop = value === topValue;
    const color = (value !== undefined && kind.colors?.[value]) || kind.color;

    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.beginPath();
    for (const corner of face.corners) {
      const [x, y] = apply(pose, corner);
      ctx.lineTo(cx + x * radius, cy - y * radius);
    }
    ctx.closePath();
    const light = 0.5 + 0.5 * Math.max(0, dot(normal, LIGHT));
    ctx.fillStyle = shade(color, isTop ? light + (1.04 - light) * settled : light);
    ctx.fill();
    ctx.strokeStyle = shade(color, light + 0.16);
    ctx.lineWidth = Math.max(1, radius * 0.028);
    ctx.stroke();

    if (value === undefined) continue;
    const fade = isTop ? 1 : 1 - 0.5 * settled;
    drawNumber(ctx, kind, value, face, pose, [cx, cy], radius, ratio, fade * Math.min(1, normal[2] * 3));
  }
}

/** Paints a number flat onto its face: with parallel projection that is an affine transform. */
function drawNumber(
  ctx: CanvasRenderingContext2D,
  kind: DieKind,
  value: number,
  face: Face,
  pose: Mat3,
  [cx, cy]: readonly [number, number],
  radius: number,
  ratio: number,
  alpha: number,
) {
  const right: Vec3 = apply(pose, cross(face.up, face.normal));
  const up = apply(pose, face.up);
  const center = apply(pose, face.center);
  const fontPx = 100;
  const s = (ratio * radius * kind.textSize) / fontPx;
  ctx.setTransform(
    right[0] * s,
    -right[1] * s,
    -up[0] * s,
    up[1] * s,
    ratio * (cx + center[0] * radius),
    ratio * (cy - center[1] * radius),
  );
  const text = kind.label(value);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = kind.ink;
  ctx.font = `650 ${fontPx}px ${FONT}`;
  // Center the ink itself, since digits in this typeface differ in height.
  const box = ctx.measureText(text);
  const shift = (box.actualBoundingBoxAscent - box.actualBoundingBoxDescent) / 2;
  ctx.fillText(text, 0, shift);
  if ((text === '6' || text === '9') && kind.values.length > 6) {
    ctx.fillRect(-box.width / 2, shift + box.actualBoundingBoxDescent + 8, box.width, 7);
  }
  ctx.globalAlpha = 1;
}

/** Below 1 darkens a color towards aubergine, above 1 lightens it. */
function shade(hex: string, amount: number): string {
  const target = amount > 1 ? [255, 255, 255] : [28, 8, 44];
  const mix = Math.min(1, Math.abs(1 - amount));
  const channels = [1, 3, 5].map((at, i) => {
    const c = parseInt(hex.slice(at, at + 2), 16);
    return Math.round(c + (target[i]! - c) * mix);
  });
  return `rgb(${channels.join(' ')})`;
}
