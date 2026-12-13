'use client';

import { RoundedBox } from '@react-three/drei';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import type { MotionValue } from 'motion/react';
import { useEffect, useMemo, useRef, type ReactNode } from 'react';
import * as THREE from 'three';

import { useFonts } from './fonts';
import { backPage, size, type Fonts, type Palette, type Pen, type Sheet } from './paint';

const width = 3;
const height = 4;
const cuts = 16;
const frameWidth = 6.5;
const frameHeight = 4.5;
const rings = Array.from({ length: 7 }, (_, k) => -1.7 + k * 0.567);

type Paint = (g: Pen, p: Palette, f: Fonts) => void;

function clamp(value: number): number {
  return Math.min(1, Math.max(0, value));
}

function texture(paint: Paint, p: Palette, f: Fonts): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size.width;
  canvas.height = size.height;
  const g = canvas.getContext('2d');
  if (g) {
    const scale = size.width / 100;
    g.setTransform(scale, 0, 0, scale, 0, 0);
    paint(g, p, f);
  }
  const made = new THREE.CanvasTexture(canvas);
  made.colorSpace = THREE.SRGBColorSpace;
  made.anisotropy = 8;
  return made;
}

type Textures = {
  fronts: THREE.CanvasTexture[];
  backs: THREE.CanvasTexture[];
  intro: THREE.CanvasTexture;
};

function mirrored(made: THREE.CanvasTexture): THREE.CanvasTexture {
  made.wrapS = THREE.RepeatWrapping;
  made.repeat.x = -1;
  made.offset.x = 1;
  return made;
}

function useTextures(sheets: Sheet[], intro: string, p: Palette, f: Fonts | null): Textures | null {
  const list = useMemo(
    () =>
      f
        ? {
            fronts: sheets.map((sheet) => texture(sheet.paint, p, f)),
            backs: sheets.map((_, k) =>
              mirrored(texture(backPage(sheets[k + 1]?.name ?? 'son'), p, f)),
            ),
            intro: texture(backPage(intro), p, f),
          }
        : null,
    [sheets, intro, p, f],
  );
  useEffect(
    () => (): void => {
      list?.fronts.forEach((item) => item.dispose());
      list?.backs.forEach((item) => item.dispose());
      list?.intro.dispose();
    },
    [list],
  );
  return list;
}

function bend(geometry: THREE.PlaneGeometry, t: number): void {
  const position = geometry.attributes.position;
  if (!position) {
    return;
  }
  const theta = Math.PI * t;
  const curl = Math.sin(Math.PI * t) * 0.6;
  let x = 0;
  let z = 0;
  for (let c = 0; c <= cuts; c += 1) {
    if (c > 0) {
      const angle = theta - curl * (c / cuts);
      x += (width / cuts) * Math.cos(angle);
      z += (width / cuts) * Math.sin(angle);
    }
    position.setXYZ(c, x, height / 2, z);
    position.setXYZ(cuts + 1 + c, x, -height / 2, z);
  }
  position.needsUpdate = true;
  geometry.computeVertexNormals();
}

function Leaf({
  index,
  total,
  progress,
  front,
  back,
}: {
  index: number;
  total: number;
  progress: MotionValue<number>;
  front: THREE.Texture;
  back: THREE.Texture;
}): ReactNode {
  const geometry = useMemo(() => new THREE.PlaneGeometry(width, height, cuts, 1), []);
  const group = useRef<THREE.Group>(null);
  const last = useRef(-1);
  useFrame(() => {
    const t = clamp(progress.get() - index);
    if (t !== last.current) {
      last.current = t;
      bend(geometry, t);
    }
    if (group.current) {
      group.current.position.z = (t > 0.5 ? index : total - index) * 0.006;
    }
  });
  return (
    <group ref={group}>
      <mesh geometry={geometry}>
        <meshStandardMaterial map={front} roughness={0.9} />
      </mesh>
      <mesh geometry={geometry}>
        <meshStandardMaterial map={back} roughness={0.9} side={THREE.BackSide} />
      </mesh>
    </group>
  );
}

function Rings(): ReactNode {
  return (
    <>
      {rings.map((y) => (
        <mesh key={y} position={[0, y, 0.03]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.1, 0.022, 6, 14]} />
          <meshStandardMaterial color="#d4d5dc" metalness={0.45} roughness={0.35} />
        </mesh>
      ))}
    </>
  );
}

function leather(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const g = canvas.getContext('2d');
  if (g) {
    for (let k = 0; k < 2400; k += 1) {
      g.fillStyle = `rgba(${k % 2 ? 255 : 0},${k % 2 ? 255 : 0},${k % 2 ? 255 : 0},0.5)`;
      g.fillRect(Math.random() * 128, Math.random() * 128, 2, 2);
    }
  }
  const made = new THREE.CanvasTexture(canvas);
  made.wrapS = THREE.RepeatWrapping;
  made.wrapT = THREE.RepeatWrapping;
  made.repeat.set(6, 8);
  return made;
}

function Board({ color }: { color: string }): ReactNode {
  const bump = useMemo(() => leather(), []);
  return (
    <RoundedBox args={[width + 0.12, height + 0.12, 0.06]} radius={0.03} smoothness={2}>
      <meshStandardMaterial color={color} roughness={0.55} bumpMap={bump} bumpScale={0.6} />
    </RoundedBox>
  );
}

function Boards({ color }: { color: string }): ReactNode {
  return (
    <>
      <group position={[width / 2, 0, -0.05]}>
        <Board color={color} />
      </group>
      <group position={[-width / 2, 0, -0.05]}>
        <Board color={color} />
      </group>
    </>
  );
}

function shade(color: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 780;
  canvas.height = 520;
  const g = canvas.getContext('2d');
  if (g) {
    g.filter = 'blur(12px)';
    g.fillStyle = color;
    g.beginPath();
    g.roundRect(60, 60, 660, 400, 20);
    g.fill();
  }
  return new THREE.CanvasTexture(canvas);
}

function Shade({ color }: { color: string }): ReactNode {
  const map = useMemo(() => shade(color), [color]);
  useEffect(() => (): void => map.dispose(), [map]);
  return (
    <mesh position={[-0.14, -0.18, -0.12]}>
      <planeGeometry args={[width * 2 + 1.2, height + 1.2]} />
      <meshBasicMaterial map={map} transparent opacity={0.4} depthWrite={false} />
    </mesh>
  );
}

function Fit(): null {
  useFrame(({ camera, size: view }) => {
    const tan = Math.tan((30 * Math.PI) / 360);
    const need = Math.max(
      frameHeight / 2 / tan,
      frameWidth / 2 / (tan * (view.width / view.height)),
    );
    if (Math.abs(camera.position.z - need) > 0.001) {
      camera.position.z = need;
      camera.updateProjectionMatrix();
    }
  });
  return null;
}

function Redraw({ values }: { values: MotionValue<number>[] }): null {
  const invalidate = useThree((state) => state.invalidate);
  useEffect(() => {
    const stops = values.map((value) => value.on('change', () => invalidate()));
    invalidate();
    return (): void => stops.forEach((stop) => stop());
  }, [values, invalidate]);
  return null;
}

function Tilt({
  x,
  y,
  children,
}: {
  x: MotionValue<number>;
  y: MotionValue<number>;
  children: ReactNode;
}): ReactNode {
  const group = useRef<THREE.Group>(null);
  useFrame(() => {
    if (group.current) {
      group.current.rotation.x = (x.get() * Math.PI) / 180;
      group.current.rotation.y = (y.get() * Math.PI) / 180;
    }
  });
  return <group ref={group}>{children}</group>;
}

function Lights(): ReactNode {
  return (
    <>
      <ambientLight intensity={2} />
      <directionalLight position={[5, 5, 6]} intensity={2} />
    </>
  );
}

function Pages({ sheets, intro, p, progress, tiltX, tiltY }: Props): ReactNode {
  const fonts = useFonts();
  const textures = useTextures(sheets, intro, p, fonts);
  if (!textures) {
    return null;
  }
  return (
    <Tilt x={tiltX} y={tiltY}>
      <Shade color={p.b} />
      <Boards color={p.b} />
      <mesh position={[-width / 2, 0, 0.001]}>
        <planeGeometry args={[width, height]} />
        <meshStandardMaterial map={textures.intro} roughness={0.9} />
      </mesh>
      <Rings />
      {sheets.map((sheet, k) => {
        const front = textures.fronts[k];
        const back = textures.backs[k];
        return front && back ? (
          <Leaf
            key={sheet.id}
            index={k}
            total={sheets.length}
            progress={progress}
            front={front}
            back={back}
          />
        ) : null;
      })}
    </Tilt>
  );
}

type Props = {
  sheets: Sheet[];
  intro: string;
  p: Palette;
  progress: MotionValue<number>;
  tiltX: MotionValue<number>;
  tiltY: MotionValue<number>;
};

export default function Book3D(props: Props): ReactNode {
  const values = useMemo(
    () => [props.progress, props.tiltX, props.tiltY],
    [props.progress, props.tiltX, props.tiltY],
  );
  return (
    <Canvas
      flat
      frameloop="demand"
      dpr={[1, 2]}
      camera={{ position: [0, 0, 9], fov: 30, near: 3, far: 20 }}
      gl={{ alpha: true, antialias: true }}
      className="!absolute inset-0"
    >
      <Lights />
      <Fit />
      <Redraw values={values} />
      <Pages {...props} />
    </Canvas>
  );
}
