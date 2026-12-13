'use client';

import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type ReactNode } from 'react';
import type { Mesh } from 'three';

import { mix } from './paint';
import { skins, type SkinId } from './recipe';

const spots = [
  { at: [-5.2, 2.2, -2], shape: 'coin', turn: 0.5 },
  { at: [5.4, 1.6, -3], shape: 'cube', turn: 0.35 },
  { at: [-4.6, -2.4, -2], shape: 'ring', turn: 0.45 },
  { at: [4.8, -2.2, -2], shape: 'coin', turn: 0.3 },
  { at: [-3.6, 3.4, -6], shape: 'ring', turn: 0.25 },
] as const;

function Shape({ shape }: { shape: 'coin' | 'cube' | 'ring' }): ReactNode {
  if (shape === 'coin') {
    return <cylinderGeometry args={[0.7, 0.7, 0.18, 14]} />;
  }
  if (shape === 'cube') {
    return <boxGeometry args={[1, 1, 1]} />;
  }
  return <torusGeometry args={[0.6, 0.2, 6, 12]} />;
}

function Floater({ spot, color }: { spot: (typeof spots)[number]; color: string }): ReactNode {
  const mesh = useRef<Mesh>(null);
  useFrame((state) => {
    const target = mesh.current;
    if (target) {
      const t = state.clock.elapsedTime;
      target.rotation.x = t * spot.turn;
      target.rotation.y = t * spot.turn * 0.7;
      target.position.y = spot.at[1] + Math.sin(t * 0.4 + spot.at[0]) * 0.25;
    }
  });
  return (
    <mesh ref={mesh} position={[...spot.at]}>
      <Shape shape={spot.shape} />
      <meshStandardMaterial color={color} roughness={0.6} flatShading transparent opacity={0.7} />
    </mesh>
  );
}

function Pulse(): null {
  const invalidate = useThree((state) => state.invalidate);
  useEffect(() => {
    const id = setInterval(invalidate, 40);
    return (): void => clearInterval(id);
  }, [invalidate]);
  return null;
}

export default function Backdrop({ skin }: { skin: SkinId }): ReactNode {
  const colors = useMemo(
    () => [
      skins[skin].b,
      mix(skins[skin].b, skins[skin].a, 0.5),
      mix(skins[skin].a, skins[skin].b, 0.25),
    ],
    [skin],
  );
  return (
    <Canvas
      flat
      frameloop="demand"
      dpr={1}
      camera={{ position: [0, 0, 8], fov: 40 }}
      gl={{ alpha: true, antialias: false }}
    >
      <ambientLight intensity={2} />
      <directionalLight position={[4, 5, 5]} intensity={2} />
      <Pulse />
      {spots.map((spot, k) => (
        <Floater key={k} spot={spot} color={colors[k % colors.length] ?? colors[0] ?? '#fff'} />
      ))}
    </Canvas>
  );
}
