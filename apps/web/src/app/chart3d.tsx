'use client';

import { RoundedBox } from '@react-three/drei';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useRef, type RefObject, type ReactNode } from 'react';
import * as THREE from 'three';

import { mix, type Palette } from './paint';

const gap = 0.34;

function useGrow(delay: number): RefObject<THREE.Group | null> {
  const group = useRef<THREE.Group>(null);
  const clock = useRef(0);
  useFrame((state, delta) => {
    clock.current += delta;
    const target = group.current;
    if (!target) {
      return;
    }
    if (clock.current >= delay) {
      target.scale.y = THREE.MathUtils.damp(target.scale.y, 1, 4, delta);
    }
    if (clock.current < delay || Math.abs(1 - target.scale.y) > 0.004) {
      state.invalidate();
    }
  });
  return group;
}

function Bar({
  value,
  at,
  color,
  delay,
  scale,
}: {
  value: number;
  at: number;
  color: string;
  delay: number;
  scale: number;
}): ReactNode {
  const group = useGrow(delay);
  const full = Math.max(0.08 * scale, Math.abs(value) * scale);
  return (
    <group ref={group} position={[at, 0, 0]} scale={[1, 0.001, 1]}>
      <RoundedBox
        args={[0.24, full, 0.24]}
        radius={0.06}
        smoothness={3}
        position={[0, (Math.sign(value) || 1) * (full / 2), 0]}
      >
        <meshPhysicalMaterial
          color={color}
          emissive={color}
          emissiveIntensity={0.45}
          roughness={0.35}
          clearcoat={0.7}
          clearcoatRoughness={0.25}
        />
      </RoundedBox>
    </group>
  );
}

function tone(on: boolean, value: number, p: Palette): string {
  const base = value < 0 ? p.down : p.up;
  return on ? base : mix(base, p.a, 0.55);
}

function useSwing(hover: boolean, live: boolean): RefObject<THREE.Group | null> {
  const group = useRef<THREE.Group>(null);
  useFrame((state, delta) => {
    const target = group.current;
    if (!target) {
      return;
    }
    const idle = -0.28 + Math.sin(state.clock.elapsedTime * 0.7) * 0.22;
    const spin = hover ? -0.2 + state.pointer.x * 0.4 : idle;
    const tilt = hover ? 0.12 - state.pointer.y * 0.2 : 0.1;
    target.rotation.y = THREE.MathUtils.damp(target.rotation.y, spin, 5, delta);
    target.rotation.x = THREE.MathUtils.damp(target.rotation.x, tilt, 5, delta);
    if (
      live ||
      Math.abs(target.rotation.y - spin) > 0.003 ||
      Math.abs(target.rotation.x - tilt) > 0.003
    ) {
      state.invalidate();
    }
  });
  return group;
}

function useFit(count: number): number {
  const width = useThree((state) => state.viewport.width);
  const row = count * gap + 0.3;
  return Math.min(1, 2.5 / row, (width * 0.8) / row);
}

function Bars({
  bars,
  hot,
  p,
  hover,
  live,
}: {
  bars: number[];
  hot: number;
  p: Palette;
  hover: boolean;
  live: boolean;
}): ReactNode {
  const group = useSwing(hover, live);
  const signed = bars.some((value) => value < 0);
  const offset = ((bars.length - 1) * gap) / 2;
  const fit = useFit(bars.length);
  return (
    <group ref={group} position={[0, signed ? -0.1 : -0.5, 0]} scale={fit}>
      <RoundedBox args={[bars.length * gap + 0.3, 0.012, 0.02]} radius={0.006}>
        <meshStandardMaterial color={p.lip} emissive={p.lip} emissiveIntensity={0.8} />
      </RoundedBox>
      {bars.map((value, k) => (
        <Bar
          key={k}
          value={value}
          at={k * gap - offset}
          color={tone(k === hot, value, p)}
          delay={k * 0.07}
          scale={signed ? 0.7 : 1.1}
        />
      ))}
    </group>
  );
}

export default function Chart3D({
  p,
  bars,
  hot,
  hover,
  zoom,
  live = false,
}: {
  p: Palette;
  bars: number[];
  hot: number;
  hover: boolean;
  zoom: number;
  live?: boolean;
}): ReactNode {
  return (
    <Canvas
      flat
      frameloop={live ? 'always' : 'demand'}
      dpr={[1, 2]}
      camera={{ position: [0, 0.1, 5.2], fov: 30, near: 2, far: 12, zoom }}
      gl={{ alpha: true, antialias: true }}
      className="!absolute inset-0"
    >
      <ambientLight intensity={2} />
      <directionalLight position={[3, 4, 4]} intensity={2} />
      <Bars key={bars.join()} bars={bars} hot={hot} p={p} hover={hover} live={live} />
    </Canvas>
  );
}
