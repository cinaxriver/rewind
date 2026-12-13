'use client';

import { RoundedBox } from '@react-three/drei';
import { Canvas, useFrame } from '@react-three/fiber';
import { useMemo, useRef, type RefObject, type ReactNode } from 'react';
import * as THREE from 'three';

import { mix, skinPalette, type Palette } from './paint';
import type { SkinId } from './recipe';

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
  const full = Math.max(0.08, Math.abs(value)) * scale;
  return (
    <group ref={group} position={[at, 0, 0]} scale={[1, 0.001, 1]}>
      <RoundedBox
        args={[0.24, full, 0.24]}
        radius={0.06}
        smoothness={3}
        position={[0, (Math.sign(value) || 1) * (full / 2), 0]}
      >
        <meshStandardMaterial color={color} roughness={0.55} />
      </RoundedBox>
    </group>
  );
}

function shine(on: boolean, value: number, p: Palette, signed: boolean): string {
  if (on) {
    return value < 0 ? p.down : p.up;
  }
  return signed && value < 0 ? mix(p.down, p.a, 0.35) : p.b;
}

function useSwing(hover: boolean): RefObject<THREE.Group | null> {
  const group = useRef<THREE.Group>(null);
  useFrame((state, delta) => {
    const target = group.current;
    if (!target) {
      return;
    }
    const spin = hover ? -0.2 + state.pointer.x * 0.4 : -0.28;
    const tilt = hover ? 0.12 - state.pointer.y * 0.2 : 0.1;
    target.rotation.y = THREE.MathUtils.damp(target.rotation.y, spin, 5, delta);
    target.rotation.x = THREE.MathUtils.damp(target.rotation.x, tilt, 5, delta);
    if (Math.abs(target.rotation.y - spin) > 0.003 || Math.abs(target.rotation.x - tilt) > 0.003) {
      state.invalidate();
    }
  });
  return group;
}

function Bars({
  bars,
  hot,
  p,
  hover,
}: {
  bars: number[];
  hot: number;
  p: Palette;
  hover: boolean;
}): ReactNode {
  const group = useSwing(hover);
  const signed = bars.some((value) => value < 0);
  const offset = ((bars.length - 1) * gap) / 2;
  const fit = Math.min(1, 2.5 / (bars.length * gap + 0.3));
  return (
    <group ref={group} position={[0.45, signed ? -0.25 : -0.95, 0]} scale={fit}>
      <RoundedBox args={[bars.length * gap + 0.3, signed ? 0.03 : 0.05, 0.5]} radius={0.015}>
        <meshStandardMaterial color={signed ? '#1a191c' : p.lip} roughness={0.8} />
      </RoundedBox>
      {bars.map((value, k) => (
        <Bar
          key={k}
          value={value}
          at={k * gap - offset}
          color={shine(k === hot, value, p, signed)}
          delay={k * 0.07}
          scale={signed ? 0.7 : 1.1}
        />
      ))}
    </group>
  );
}

export default function Chart3D({
  skin,
  bars,
  hot,
  hover,
  zoom,
}: {
  skin: SkinId;
  bars: number[];
  hot: number;
  hover: boolean;
  zoom: number;
}): ReactNode {
  const p = useMemo(() => skinPalette(skin, false), [skin]);
  return (
    <Canvas
      flat
      frameloop="demand"
      dpr={[1, 2]}
      camera={{ position: [0, 0.1, 5.2], fov: 30, near: 2, far: 12, zoom }}
      gl={{ alpha: true, antialias: true }}
      className="!absolute inset-0"
    >
      <ambientLight intensity={2} />
      <directionalLight position={[3, 4, 4]} intensity={2} />
      <Bars key={bars.join()} bars={bars} hot={hot} p={p} hover={hover} />
    </Canvas>
  );
}
