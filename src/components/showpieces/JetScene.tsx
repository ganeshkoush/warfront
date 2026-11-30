'use client';

/**
 * A generic jet fighter built from simple shapes in code (no downloaded model), drawn like a
 * technical illustration: matte panels with light edge lines. It is deliberately NOT any real
 * aircraft. Each part moves out along its own direction as `explode` goes 0 → 1, and its label is
 * placed on screen by projecting the part's 3D position through the camera every frame.
 *
 * Loaded lazily by AirShowpiece, like the globe.
 */
import { useMemo, useRef, type MutableRefObject } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { JET_PARTS, type PartId } from './jetParts';

type Build = { id: PartId; geos: { g: THREE.BufferGeometry; pos: [number, number, number]; rot?: [number, number, number]; dark?: boolean; glow?: boolean }[] };

/** Flat outline in the x–z plane, extruded to a thin plate (wings, tail). */
function plate(points: [number, number][], thick = 0.05) {
  const shape = new THREE.Shape(points.map(([x, z]) => new THREE.Vector2(x, z)));
  const g = new THREE.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false });
  g.rotateX(Math.PI / 2); // extrude along y instead of z
  g.translate(0, thick / 2, 0);
  return g;
}

/**
 * Tapered fuselage: a profile of (radius, position) pairs spun around the axis (LatheGeometry),
 * from the engine end (x = -2.1) to where the nose cone attaches (x = 2.0).
 */
function fuselage() {
  const profile: [number, number][] = [
    [0.0, -2.1], [0.36, -2.1], [0.42, -1.4], [0.46, -0.4], [0.45, 0.6], [0.42, 1.4], [0.36, 2.0], [0.0, 2.0],
  ];
  const g = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 32);
  return g.rotateZ(-Math.PI / 2); // lathe axis is y; point it along +x
}

function buildJet(): Build[] {
  const along = (g: THREE.BufferGeometry) => g.rotateZ(-Math.PI / 2); // cylinders/cones point along +x
  return [
    { id: 'body', geos: [{ g: fuselage(), pos: [0, 0, 0] }] },
    { id: 'radar', geos: [{ g: along(new THREE.ConeGeometry(0.36, 1.5, 24)), pos: [2.75, 0, 0] }] },
    { id: 'cockpit', geos: [{ g: new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2).scale(0.75, 0.3, 0.27), pos: [1.35, 0.3, 0], dark: true }] },
    {
      id: 'intakes',
      geos: [
        { g: new THREE.BoxGeometry(1.1, 0.42, 0.24), pos: [0.55, -0.06, 0.5] },
        { g: new THREE.BoxGeometry(1.1, 0.42, 0.24), pos: [0.55, -0.06, -0.5] },
      ],
    },
    {
      id: 'wings',
      geos: [
        { g: plate([[0.9, 0.35], [-1.5, 2.7], [-2.2, 2.7], [-2.1, 0.35]]), pos: [0, -0.08, 0] },
        { g: plate([[0.9, -0.35], [-1.5, -2.7], [-2.2, -2.7], [-2.1, -0.35]]), pos: [0, -0.08, 0] },
      ],
    },
    {
      id: 'tail',
      geos: [
        { g: plate([[-1.6, 0], [-2.5, 1.25], [-2.95, 1.25], [-2.8, 0]], 0.04), pos: [0, 0.3, 0.3], rot: [-Math.PI / 2 + 0.26, 0, 0] },
        { g: plate([[-1.6, 0], [-2.5, -1.25], [-2.95, -1.25], [-2.8, 0]], 0.04), pos: [0, 0.3, -0.3], rot: [Math.PI / 2 - 0.26, 0, 0] },
        { g: plate([[-2.0, 0.3], [-2.7, 1.4], [-3.0, 1.4], [-2.95, 0.3]], 0.04), pos: [0, -0.05, 0] },
        { g: plate([[-2.0, -0.3], [-2.7, -1.4], [-3.0, -1.4], [-2.95, -0.3]], 0.04), pos: [0, -0.05, 0] },
      ],
    },
    {
      id: 'engine',
      geos: [
        { g: along(new THREE.CylinderGeometry(0.34, 0.38, 1.1, 24)), pos: [-2.6, 0, 0] },
        { g: along(new THREE.CylinderGeometry(0.3, 0.34, 0.5, 24, 1, true)), pos: [-3.35, 0, 0], dark: true },
        { g: new THREE.CircleGeometry(0.28, 24).rotateY(-Math.PI / 2), pos: [-3.3, 0, 0], glow: true }, // faces backwards
      ],
    },
    { id: 'bay', geos: [{ g: new THREE.BoxGeometry(1.5, 0.06, 0.56), pos: [-0.2, -0.46, 0] }] },
  ];
}

function Jet({ explode, progress, onLabels }: { explode: MutableRefObject<number>; progress: MutableRefObject<number>; onLabels: (pts: { id: PartId; x: number; y: number; t: number }[]) => void }) {
  const { camera, size } = useThree();
  const group = useRef<THREE.Group>(null);
  const parts = useRef<Partial<Record<PartId, THREE.Group>>>({});
  const build = useMemo(() => buildJet(), []);
  const mats = useMemo(
    () => ({
      body: new THREE.MeshStandardMaterial({ color: '#4b5444', metalness: 0.35, roughness: 0.6 }),
      dark: new THREE.MeshStandardMaterial({ color: '#1d221c', metalness: 0.6, roughness: 0.3 }),
      glow: new THREE.MeshBasicMaterial({ color: '#d55d51', side: THREE.DoubleSide }),
      edge: new THREE.LineBasicMaterial({ color: '#c8bfa8', transparent: true, opacity: 0.32 }),
    }),
    [],
  );
  const edges = useMemo(() => build.map((b) => b.geos.map((x) => new THREE.EdgesGeometry(x.g, 25))), [build]);
  const tmp = useMemo(() => new THREE.Vector3(), []);

  useFrame((_, dt) => {
    const e = explode.current;
    const p = progress.current;
    // Turn slowly as the section scrolls, plus a gentle idle sway.
    if (group.current) {
      const target = -0.6 + p * 0.8; // three-quarter rear view → near side-on
      group.current.rotation.y += (target - group.current.rotation.y) * (1 - Math.exp(-dt * 4));
      group.current.rotation.x = 0.32;
    }
    const pts: { id: PartId; x: number; y: number; t: number }[] = [];
    for (const def of JET_PARTS) {
      const g = parts.current[def.id];
      if (!g) continue;
      // Each part has its own start point in the sequence, so they separate one after another.
      const local = Math.min(1, Math.max(0, (e - def.delay) / (1 - def.delay)));
      const k = local * local * (3 - 2 * local);
      g.position.set(def.dir[0] * k, def.dir[1] * k, def.dir[2] * k);
      // Label anchor: the part's centre, projected to pixels.
      tmp.set(def.anchor[0], def.anchor[1], def.anchor[2]).add(g.position);
      group.current?.localToWorld(tmp);
      tmp.project(camera);
      pts.push({ id: def.id, x: (tmp.x * 0.5 + 0.5) * size.width, y: (-tmp.y * 0.5 + 0.5) * size.height, t: k });
    }
    onLabels(pts);
  });

  return (
    <group ref={group} position={[-0.35, 0, 0]} scale={0.86}>
      {build.map((b, bi) => (
        <group
          key={b.id}
          ref={(el) => {
            if (el) parts.current[b.id] = el;
          }}
        >
          {b.geos.map((x, gi) => (
            <group key={gi} position={x.pos} rotation={x.rot ?? [0, 0, 0]}>
              <mesh geometry={x.g} material={x.glow ? mats.glow : x.dark ? mats.dark : mats.body} />
              {!x.glow && <lineSegments geometry={edges[bi][gi]} material={mats.edge} />}
            </group>
          ))}
        </group>
      ))}
    </group>
  );
}

export default function JetScene({ explode, progress, onLabels, quality, active }: { explode: MutableRefObject<number>; progress: MutableRefObject<number>; onLabels: (pts: { id: PartId; x: number; y: number; t: number }[]) => void; quality: 'high' | 'low'; active: boolean }) {
  return (
    <Canvas frameloop={active ? 'always' : 'never'} dpr={quality === 'high' ? [1, 1.75] : 1} gl={{ antialias: true, alpha: true }} camera={{ fov: 30, position: [0, 2.6, 13.5], near: 0.1, far: 60 }} aria-hidden="true">
      <hemisphereLight args={['#e9e8e0', '#101311', 1.3]} />
      <directionalLight position={[4, 7, 5]} intensity={2.2} />
      <directionalLight position={[-5, -2, -4]} intensity={0.5} color="#c8bfa8" />
      <Jet explode={explode} progress={progress} onLabels={onLabels} />
    </Canvas>
  );
}
