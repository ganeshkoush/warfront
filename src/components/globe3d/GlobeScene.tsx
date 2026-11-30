'use client';

/**
 * The 3D globe (React Three Fiber). Loaded lazily by GlobeTour — three.js never reaches the
 * page until this section is about to scroll into view.
 *
 * Model: the globe stays still and the CAMERA orbits it. The camera's position is just
 * (latitude, longitude, distance); "fly to Brazil" means easing those three numbers towards
 * Brazil's, which is simpler and steadier than rotating the globe on two axes.
 *
 * Who decides where the camera goes, in priority order:
 *   1. a selected country (profile card open)      → `focus`
 *   2. the scroll-driven tour while it is pinned    → `tour.progress` between `stops`
 *   3. the visitor dragging                          → manual offsets
 *   4. otherwise                                     → a slow auto-rotation (Motion = full only)
 */
import { useEffect, useMemo, useRef, type MutableRefObject } from 'react';
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { geoContains } from 'd3-geo';
import { feature } from 'topojson-client';
import type { FeatureCollection, Geometry } from 'geojson';
import type { GeometryCollection, Topology } from 'topojson-specification';
import topo from 'world-atlas/countries-110m.json';
import { paintGlobe, makeGlowScale, TEX_W, type CountryFeature } from './texture';
import { OVERVIEW_DIST, type View, type TourState } from './shared';


/** Unit vector for a latitude/longitude, matching three.js SphereGeometry's UV layout. */
function dirOf(lat: number, lon: number) {
  const phi = ((lon + 180) * Math.PI) / 180;
  const theta = ((90 - lat) * Math.PI) / 180;
  return new THREE.Vector3(-Math.cos(phi) * Math.sin(theta), Math.cos(theta), Math.sin(phi) * Math.sin(theta));
}
/** Shortest signed difference between two longitudes, so flights never go the long way round. */
const dLon = (from: number, to: number) => ((((to - from) % 360) + 540) % 360) - 180;
const smooth = (t: number) => t * t * (3 - 2 * t);


function Camera({ stops, tour, focus, auto }: { stops: View[]; tour: MutableRefObject<TourState>; focus: View | null; auto: boolean }) {
  const { camera, gl } = useThree();
  // Camera state lives here, outside React state: it changes every frame.
  const view = useRef<View>({ lat: 18, lon: -40, dist: OVERVIEW_DIST });
  const drag = useRef({ active: false, lat: 18, lon: -40, idleSince: 0, x: 0, y: 0 });

  // Drag to turn the globe (ignored while the scroll tour or a selection drives the camera).
  useEffect(() => {
    const el = gl.domElement;
    const d = drag.current;
    const down = (e: PointerEvent) => {
      if (tour.current.progress != null || focus) return;
      Object.assign(d, { active: true, x: e.clientX, y: e.clientY, lat: view.current.lat, lon: view.current.lon });
    };
    const move = (e: PointerEvent) => {
      if (!d.active) return;
      const k = 0.25 * (view.current.dist / OVERVIEW_DIST);
      d.lon -= (e.clientX - d.x) * k;
      d.lat += (e.clientY - d.y) * k;
      d.x = e.clientX;
      d.y = e.clientY;
    };
    const up = () => {
      if (d.active) Object.assign(d, { active: false, idleSince: performance.now() });
    };
    el.addEventListener('pointerdown', down);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    return () => {
      el.removeEventListener('pointerdown', down);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
    };
  }, [gl, tour, focus]);

  useFrame((_, dt) => {
    const v = view.current;
    const d = drag.current;
    let target: View | null = null;
    const p = tour.current.progress;
    if (focus) target = focus;
    else if (p != null && stops.length) {
      // Stop 0 is the overview; the rest of the scroll moves stop to stop with a hold at each.
      const seg = p * (stops.length - 1);
      const i = Math.min(stops.length - 2, Math.floor(seg));
      const f = seg - i;
      const k = smooth(Math.min(1, Math.max(0, (f - 0.25) / 0.5))); // hold 25% · travel 50% · hold 25%
      const a = stops[i];
      const b = stops[i + 1] ?? a;
      // Rise slightly mid-flight so long hops read as travel, not a slide.
      const lift = Math.sin(k * Math.PI) * 0.6;
      target = { lat: a.lat + (b.lat - a.lat) * k, lon: a.lon + dLon(a.lon, b.lon) * k, dist: a.dist + (b.dist - a.dist) * k + lift };
    } else if (d.active || performance.now() - d.idleSince < 3500) {
      target = { lat: d.lat, lon: d.lon, dist: v.dist };
    } else if (auto) {
      target = { lat: v.lat + (18 - v.lat) * 0.01, lon: v.lon + dt * 7, dist: v.dist + (OVERVIEW_DIST - v.dist) * 0.02 };
    }
    if (target) {
      // Frame-rate independent easing towards the target.
      const e = 1 - Math.exp(-dt * (focus ? 3.2 : 6));
      v.lat += (target.lat - v.lat) * e;
      v.lon += dLon(v.lon, target.lon) * e;
      v.dist += (target.dist - v.dist) * e;
    }
    v.lat = Math.max(-75, Math.min(75, v.lat));
    camera.position.copy(dirOf(v.lat, v.lon).multiplyScalar(v.dist));
    camera.lookAt(0, 0, 0);
  });
  return null;
}

/** Soft rim of light around the planet: brighter where the surface turns away from the camera. */
const ATMOS_VERT = `varying vec3 vN; varying vec3 vV;
void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`;
const ATMOS_FRAG = `varying vec3 vN; varying vec3 vV; uniform vec3 uColor;
void main(){ float rim = pow(1.0 - abs(dot(vN, vV)), 4.0); gl_FragColor = vec4(uColor, rim * 0.55); }`;

function Earth({ countries, selected, hovered, onHover, onSelect, texSize }: { countries: { iso3: string; ccn3: string | null; spend: number | null }[]; selected: string | null; hovered: string | null; onHover: (iso: string | null) => void; onSelect: (iso: string) => void; texSize: number }) {
  // Country shapes, matched to our records by ISO numeric code.
  const features = useMemo<CountryFeature[]>(() => {
    const world = topo as unknown as Topology<{ countries: GeometryCollection }>;
    const byNum = new Map(countries.filter((c) => c.ccn3).map((c) => [c.ccn3!, c.iso3]));
    return (feature(world, world.objects.countries) as unknown as FeatureCollection<Geometry>).features
      .filter((f) => f.id !== '010') // Antarctica
      .map((f) => Object.assign(f, { iso3: byNum.get(String(f.id).padStart(3, '0')) ?? null }));
  }, [countries]);
  const spend = useMemo(() => new Map(countries.map((c) => [c.iso3, c.spend])), [countries]);
  const atmosUniforms = useMemo(() => ({ uColor: { value: new THREE.Color('#c8bfa8') } }), []);
  const glow = useMemo(() => makeGlowScale(countries.map((c) => c.spend ?? 0)), [countries]);

  // The surface texture: created once per size, repainted when the highlight changes.
  const material = useRef<THREE.MeshBasicMaterial>(null);
  const surface = useRef<{ ctx: CanvasRenderingContext2D; glow: HTMLCanvasElement; texture: THREE.CanvasTexture } | null>(null);
  useEffect(() => {
    const canvas = document.createElement('canvas');
    canvas.width = texSize;
    canvas.height = texSize / 2;
    const glowCanvas = document.createElement('canvas');
    glowCanvas.width = texSize / 4;
    glowCanvas.height = texSize / 8;
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    surface.current = { ctx: canvas.getContext('2d')!, glow: glowCanvas, texture };
    if (material.current) {
      material.current.map = texture;
      material.current.needsUpdate = true;
    }
    return () => {
      texture.dispose();
      surface.current = null;
    };
  }, [texSize]);
  useEffect(() => {
    const sfc = surface.current;
    if (!sfc) return;
    paintGlobe(sfc.ctx, sfc.glow, features, (iso) => (iso ? (spend.get(iso) ?? null) : null), glow, hovered, selected);
    sfc.texture.needsUpdate = true; // upload the repainted canvas to the GPU
  }, [features, spend, glow, hovered, selected, texSize]);

  // Picking: the hit's UV is a longitude/latitude; find the country containing it.
  const pick = (e: ThreeEvent<PointerEvent | MouseEvent>) => {
    const uv = e.uv;
    if (!uv) return null;
    const lon = uv.x * 360 - 180;
    const lat = uv.y * 180 - 90;
    return features.find((f) => f.iso3 && geoContains(f, [lon, lat]))?.iso3 ?? null;
  };

  return (
    <>
      <mesh
        onPointerMove={(e) => {
          e.stopPropagation();
          onHover(pick(e));
        }}
        onPointerOut={() => onHover(null)}
        onClick={(e) => {
          if (e.delta > 6) return; // that was a drag, not a click
          const iso = pick(e);
          if (iso) onSelect(iso);
        }}
      >
        <sphereGeometry args={[1, 128, 64]} />
        <meshBasicMaterial ref={material} color="#ffffff" />
      </mesh>
      <mesh scale={1.06}>
        <sphereGeometry args={[1, 64, 32]} />
        <shaderMaterial vertexShader={ATMOS_VERT} fragmentShader={ATMOS_FRAG} uniforms={atmosUniforms} transparent side={THREE.BackSide} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
    </>
  );
}

export default function GlobeScene({
  countries,
  stops,
  tour,
  focus,
  selected,
  hovered,
  onHover,
  onSelect,
  auto,
  quality,
  active,
}: {
  countries: { iso3: string; ccn3: string | null; spend: number | null }[];
  stops: View[];
  tour: MutableRefObject<TourState>;
  focus: View | null;
  selected: string | null;
  hovered: string | null;
  onHover: (iso: string | null) => void;
  onSelect: (iso: string) => void;
  /** slow auto-rotation when nothing else drives the camera */
  auto: boolean;
  quality: 'high' | 'low';
  /** false = off-screen: stop rendering frames */
  active: boolean;
}) {
  const texSize = quality === 'high' && typeof window !== 'undefined' && window.innerWidth >= 1200 ? TEX_W : TEX_W / 2;

  return (
    <div className="absolute inset-0 touch-pan-y">
      <Canvas
        frameloop={active ? 'always' : 'never'}
        dpr={quality === 'high' ? [1, 1.75] : 1}
        gl={{ antialias: quality === 'high', powerPreference: 'high-performance', alpha: true }}
        camera={{ fov: 32, near: 0.1, far: 50, position: [0, 0, OVERVIEW_DIST] }}
        style={{ cursor: hovered ? 'pointer' : 'grab' }}
        aria-hidden="true"
      >
        <Camera stops={stops} tour={tour} focus={focus} auto={auto} />
        <Earth countries={countries} selected={selected} hovered={hovered} onHover={onHover} onSelect={onSelect} texSize={texSize} />
      </Canvas>
    </div>
  );
}
