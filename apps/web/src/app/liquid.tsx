'use client';

import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useReducedMotion } from 'motion/react';
import { useMemo, useState, type ReactNode } from 'react';
import { ShaderMaterial, Vector2, Vector3, Vector4 } from 'three';

import { random } from './look';

const vertex = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`;

const fragment = `
precision highp float;
varying vec2 vUv;
uniform float uTime;
uniform float uSeed;
uniform vec2 uRes;
uniform vec3 uAccent;
uniform vec4 uA;
uniform vec4 uB;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}

float fbm(vec2 p) {
  return 0.6 * noise(p) + 0.3 * noise(p * 2.0 + 3.1) + 0.1 * noise(p * 4.0 + 7.7);
}

vec3 tone(float t) {
  vec3 a = uAccent;
  vec3 b = uAccent.gbr;
  vec3 c = uAccent * 0.32;
  t = clamp(t, 0.0, 1.0);
  return t < 0.5 ? mix(a, b, t * 2.0) : mix(b, c, (t - 0.5) * 2.0);
}

vec3 haze(vec2 uv, vec2 p, vec4 anchor, float t) {
  float asp = uRes.x / uRes.y;
  float reach = anchor.z * (1.0 + 0.12 * sin(uTime * 0.35 + uSeed));
  float mask = smoothstep(reach, 0.0, length((uv - anchor.xy) * vec2(asp, 1.0)));
  vec2 q = vec2(fbm(p + t), fbm(p + 5.2 - t));
  float f = fbm(p * 0.9 + q * 1.4 + uSeed);
  return pow(tone(f * 1.5), vec3(2.2)) * pow(mask, 1.2) * (0.7 + f) * 1.7;
}

void main() {
  float asp = uRes.x / uRes.y;
  vec2 p = (vUv - 0.5) * vec2(asp, 1.0) * 1.6;
  float t = uTime * 0.03;
  vec3 col = vec3(0.035);
  col += haze(vUv, p, uA, t);
  col += haze(vUv, p + 3.7, uB, t + 1.3);
  col *= 1.0 - 0.3 * dot(vUv - 0.5, vUv - 0.5) * 4.0;
  col += (hash(gl_FragCoord.xy + uTime) - 0.5) * 0.045;
  gl_FragColor = vec4(col, 1.0);
}`;

type Preset = { a: Vector4; b: Vector4 };

function preset(a: number[], b: number[]): Preset {
  return { a: new Vector4(...a), b: new Vector4(...b) };
}

const presets: Preset[] = [
  preset([0.25, 1.05, 0.7, 0], [0.8, -0.05, 0.55, 0]),
  preset([-0.05, 0.9, 0.65, 0], [1.05, 0.1, 0.65, 0]),
  preset([0.5, -0.1, 0.95, 0], [0.5, 1.15, 0.4, 0]),
];

export function presetFor(seed: string, index: number): number {
  const start = Math.floor(random(seed) * presets.length);
  return (start + index) % presets.length;
}

function rgb(hex: string): Vector3 {
  const value = Number.parseInt(hex.slice(1), 16);
  return new Vector3((value >> 16) / 255, ((value >> 8) & 255) / 255, (value & 255) / 255);
}

type Uniforms = {
  uTime: { value: number };
  uSeed: { value: number };
  uRes: { value: Vector2 };
  uAccent: { value: Vector3 };
  uA: { value: Vector4 };
  uB: { value: Vector4 };
};

function useUniforms(
  accent: string,
  seed: string,
  first: number,
): { material: ShaderMaterial; uniforms: Uniforms } {
  return useMemo(() => {
    const start = presets[first] ?? preset([0, 0, 1, 0], [0, 0, 1, 0]);
    const uniforms: Uniforms = {
      uTime: { value: 0 },
      uSeed: { value: random(seed) * 10 },
      uRes: { value: new Vector2(1, 1) },
      uAccent: { value: rgb(accent) },
      uA: { value: start.a.clone() },
      uB: { value: start.b.clone() },
    };
    const material = new ShaderMaterial({
      vertexShader: vertex,
      fragmentShader: fragment,
      uniforms,
    });
    return { material, uniforms };
  }, [accent, seed, first]);
}

function step(
  uniforms: Uniforms,
  target: Preset | undefined,
  size: [number, number],
  live: boolean,
  delta: number,
): void {
  const k = 1 - Math.exp(-delta * 1.6);
  uniforms.uRes.value.set(size[0], size[1]);
  if (live) {
    uniforms.uTime.value += delta;
  }
  if (target) {
    uniforms.uA.value.lerp(target.a, k);
    uniforms.uB.value.lerp(target.b, k);
  }
}

function Plane({
  accent,
  seed,
  index,
  live,
}: {
  accent: string;
  seed: string;
  index: number;
  live: boolean;
}): ReactNode {
  const [first] = useState(() => presetFor(seed, index));
  const { material, uniforms } = useUniforms(accent, seed, first);
  const size = useThree((state) => state.size);
  const target = presets[presetFor(seed, index)];
  useFrame((_, delta) => step(uniforms, target, [size.width, size.height], live, delta));
  return (
    <mesh frustumCulled={false}>
      <planeGeometry args={[2, 2]} />
      <primitive object={material} attach="material" />
    </mesh>
  );
}

export default function Liquid(props: {
  accent: string;
  seed: string;
  index: number;
  live: boolean;
}): ReactNode {
  const calm = useReducedMotion();
  const live = props.live && !calm;
  return (
    <Canvas
      flat
      dpr={0.6}
      frameloop={live ? 'always' : 'demand'}
      gl={{ antialias: false, alpha: false }}
      className="!absolute inset-0 [&_canvas]:!h-full [&_canvas]:!w-full"
    >
      <Plane accent={props.accent} seed={props.seed} index={props.index} live={live} />
    </Canvas>
  );
}
