/**
 * Projectile motion with air resistance, for the physics lab. A generic ball, textbook physics:
 *   a = g + drag,   drag = -(½ ρ Cd A / m) · |v_rel| · v_rel,   v_rel = v − wind
 * Integrated with small fixed steps (semi-implicit Euler), which is plenty accurate at dt = 1/240 s.
 */
export interface Launch {
  /** degrees above horizontal */
  angle: number;
  /** m/s */
  speed: number;
  /** m/s², 9.81 on Earth */
  gravity: number;
  /** horizontal wind, m/s (+ = tailwind) */
  wind: number;
  /** air resistance on/off */
  drag: boolean;
  /** kg/m³, 1.225 at sea level */
  airDensity?: number;
}

/** The ball: 1 kg, 12 cm across, drag coefficient of a smooth sphere. */
export const BALL = { mass: 1, diameter: 0.12, cd: 0.47 };

export interface Flight {
  points: [number, number][];
  range: number;
  maxHeight: number;
  time: number;
}

export function simulate(l: Launch, dt = 1 / 240, maxT = 120): Flight {
  const rad = (l.angle * Math.PI) / 180;
  let vx = l.speed * Math.cos(rad);
  let vy = l.speed * Math.sin(rad);
  let x = 0;
  let y = 0;
  let t = 0;
  let maxH = 0;
  const area = Math.PI * (BALL.diameter / 2) ** 2;
  const k = l.drag ? (0.5 * (l.airDensity ?? 1.225) * BALL.cd * area) / BALL.mass : 0;
  const pts: [number, number][] = [[0, 0]];
  let n = 0;
  while (t < maxT) {
    const rx = vx - l.wind;
    const ry = vy;
    const v = Math.hypot(rx, ry);
    vx += -k * v * rx * dt;
    vy += (-l.gravity - k * v * ry) * dt;
    const nx = x + vx * dt;
    const ny = y + vy * dt;
    t += dt;
    if (ny < 0) {
      // Interpolate the exact landing point on the ground.
      const f = y / (y - ny);
      x = x + (nx - x) * f;
      pts.push([x, 0]);
      break;
    }
    x = nx;
    y = ny;
    maxH = Math.max(maxH, y);
    if (++n % 8 === 0) pts.push([x, y]);
  }
  return { points: pts, range: x, maxHeight: maxH, time: t };
}

/** Range without air (closed form), for checking the simulator: v² sin 2θ / g. */
export const vacuumRange = (speed: number, angle: number, g: number) => (speed * speed * Math.sin((2 * angle * Math.PI) / 180)) / g;
