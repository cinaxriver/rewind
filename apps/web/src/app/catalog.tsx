'use client';

import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

import { Block } from './block';
import {
  groups,
  inGroup,
  specs,
  type Control,
  type Group,
  type Params,
  type Spec,
} from './catalog-spec';
import { useFonts } from './fonts';
import { sheets } from './pages';
import { skinPalette, type Fonts, type Palette, type Sheet } from './paint';
import { demoWallet, skinIds, skins, type Data, type Recipe, type SkinId } from './recipe';
import { sample } from './sample';
import { Shell } from './shell';
import { sound } from './sound';
import { useDark } from './theme';

type Look = { p: Palette; f: Fonts; recipe: Recipe; data: Data };

function Canvas({
  paint,
  look,
  width,
}: {
  paint: Sheet['paint'];
  look: Look;
  width: number;
}): ReactNode {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const g = canvas?.getContext('2d');
    if (!canvas || !g) {
      return;
    }
    const scale = (width * 2) / 100;
    canvas.width = width * 2;
    canvas.height = Math.round(width * 2 * (1024 / 768));
    g.setTransform(scale, 0, 0, scale, 0, 0);
    paint(g, look.p, look.f, 1);
  }, [paint, look, width]);
  return (
    <canvas
      ref={ref}
      style={{ width, height: (width * 1024) / 768, background: look.p.a, color: look.p.b }}
      className="rounded-[6px]"
    />
  );
}

function paintOf(block: Block | null, look: Look): Sheet['paint'] | null {
  if (!block) {
    return null;
  }
  const recipe = { ...look.recipe, blocks: [block] };
  return sheets(recipe, look.data, demoWallet)[0]?.paint ?? null;
}

function build(spec: Spec, params: Params): Block | null {
  const parsed = Block.safeParse({ type: spec.type, ...params });
  return parsed.success ? parsed.data : null;
}

function Preview({
  spec,
  params,
  look,
  width,
}: {
  spec: Spec;
  params: Params;
  look: Look;
  width: number;
}): ReactNode {
  const paint = useMemo(() => paintOf(build(spec, params), look), [spec, params, look]);
  return paint ? (
    <Canvas paint={paint} look={look} width={width} />
  ) : (
    <p className="rw-label !text-rw-down">invalid parameter</p>
  );
}

function Chip({ on, label, set }: { on: boolean; label: string; set: () => void }): ReactNode {
  return (
    <motion.button
      type="button"
      aria-pressed={on}
      whileTap={{ y: 2, scale: 0.95 }}
      onClick={() => {
        sound.pop();
        set();
      }}
      className={`rounded-[4px] px-3 py-1.5 font-mono text-xs font-bold uppercase tracking-[0.08em] ${on ? 'bg-rw-ink text-rw-bg' : 'border-2 border-rw-line text-rw-muted'}`}
    >
      {label}
    </motion.button>
  );
}

function Field({
  control,
  params,
  set,
}: {
  control: Control;
  params: Params;
  set: (key: string, value: Params[string] | undefined) => void;
}): ReactNode {
  const value = params[control.key];
  if (control.kind === 'pick') {
    return (
      <div className="flex flex-wrap gap-1.5">
        <Chip on={value === undefined} label="default" set={() => set(control.key, undefined)} />
        {control.options.map((option) => (
          <Chip
            key={option}
            on={value === option}
            label={option}
            set={() => set(control.key, option)}
          />
        ))}
      </div>
    );
  }
  if (control.kind === 'flag') {
    return (
      <div className="flex gap-1.5">
        <Chip on={value === undefined} label="default" set={() => set(control.key, undefined)} />
        <Chip on={value === true} label="on" set={() => set(control.key, true)} />
        <Chip on={value === false} label="off" set={() => set(control.key, false)} />
      </div>
    );
  }
  return <Entry control={control} value={value} set={set} />;
}

function shown(value: Params[string] | undefined): string {
  if (Array.isArray(value)) {
    return value.join('\n');
  }
  return typeof value === 'string' ? value : '';
}

function typed(kind: Control['kind'], next: string): Params[string] | undefined {
  if (kind === 'list') {
    return next.split('\n');
  }
  return next === '' ? undefined : next;
}

function Entry({
  control,
  value,
  set,
}: {
  control: Control;
  value: Params[string] | undefined;
  set: (key: string, value: Params[string] | undefined) => void;
}): ReactNode {
  if (control.kind === 'range') {
    return (
      <input
        type="range"
        min={control.min}
        max={control.max}
        step={control.step}
        value={typeof value === 'number' ? value : control.min}
        onChange={(event) => set(control.key, Number(event.target.value))}
        className="w-full accent-[var(--rw-ink)]"
      />
    );
  }
  const text = shown(value);
  const change = (next: string): void => set(control.key, typed(control.kind, next));
  return control.kind === 'list' ? (
    <textarea
      value={text}
      rows={3}
      onChange={(event) => change(event.target.value)}
      className="w-full resize-none rounded-[4px] border-2 border-rw-line bg-transparent px-2 py-1 text-sm focus:border-rw-ink"
    />
  ) : (
    <input
      value={text}
      onChange={(event) => change(event.target.value)}
      className="w-full rounded-[4px] border-2 border-rw-line bg-transparent px-2 py-1 text-sm focus:border-rw-ink"
    />
  );
}

function Controls({
  spec,
  params,
  set,
}: {
  spec: Spec;
  params: Params;
  set: (key: string, value: Params[string] | undefined) => void;
}): ReactNode {
  if (spec.controls.length === 0) {
    return <p className="text-sm text-rw-muted">No adjustable parameters.</p>;
  }
  return (
    <div className="flex flex-col gap-3">
      {spec.controls.map((control) => (
        <label key={control.key} className="flex flex-col gap-1">
          <span className="rw-label">{control.key}</span>
          <Field control={control} params={params} set={set} />
        </label>
      ))}
    </div>
  );
}

function Variants({
  spec,
  look,
  pick,
}: {
  spec: Spec;
  look: Look;
  pick: (params: Params) => void;
}): ReactNode {
  return (
    <div className="flex flex-wrap gap-4">
      {spec.presets.map((preset, k) => (
        <motion.button
          key={k}
          type="button"
          whileHover={{ y: -4 }}
          whileTap={{ y: 2 }}
          onClick={() => {
            sound.pop();
            pick(preset);
          }}
          className="flex flex-col items-start gap-2"
        >
          <Preview spec={spec} params={preset} look={look} width={120} />
          <span className="rw-label">variation {k + 1}</span>
        </motion.button>
      ))}
    </div>
  );
}

function apply(current: Params, key: string, value: Params[string] | undefined): Params {
  const next = { ...current };
  delete next[key];
  return value === undefined ? next : { ...next, [key]: value };
}

function useLook(skin: SkinId, night: boolean): Look | null {
  const f = useFonts();
  return useMemo(() => {
    if (!f) {
      return null;
    }
    const p = skinPalette(skin, night);
    const recipe: Recipe = {
      title: 'Sample story',
      container: 'notebook',
      skin,
      blocks: [{ type: 'cover' }],
    };
    return { p, f, recipe, data: sample };
  }, [f, skin, night]);
}

function Tile({ spec, look, open }: { spec: Spec; look: Look; open: () => void }): ReactNode {
  return (
    <motion.button
      type="button"
      whileHover={{ y: -5 }}
      whileTap={{ y: 2, scale: 0.98 }}
      transition={{ type: 'spring', stiffness: 420, damping: 22 }}
      onClick={() => {
        sound.pop();
        open();
      }}
      className="flex flex-col gap-3 rounded-[22px] bg-white/10 p-4 text-left ring-1 ring-white/15 backdrop-blur-md"
    >
      <Preview spec={spec} params={spec.presets[0] ?? {}} look={look} width={168} />
      <span className="flex flex-col gap-0.5">
        <span className="text-[17px] font-bold tracking-tight">{spec.name}</span>
        <span className="rw-quiet line-clamp-2 !text-[inherit] text-[13px] opacity-70">
          {spec.about}
        </span>
      </span>
    </motion.button>
  );
}

function useParams(
  spec: Spec,
): [Params, (next: Params) => void, (key: string, value: Params[string] | undefined) => void] {
  const [params, setParams] = useState<Params>(spec.presets[0] ?? {});
  const set = (key: string, value: Params[string] | undefined): void =>
    setParams((current) => apply(current, key, value));
  return [params, setParams, set];
}

function useKeys(close: () => void, step: (by: number) => void): void {
  useEffect(() => {
    const keys = (event: KeyboardEvent): void => {
      if (
        event.key !== 'Escape' &&
        event.target instanceof HTMLElement &&
        event.target.closest('input, textarea, select') !== null
      ) {
        return;
      }
      const moves: Record<string, () => void> = {
        Escape: close,
        ArrowRight: () => step(1),
        ArrowLeft: () => step(-1),
      };
      moves[event.key]?.();
    };
    window.addEventListener('keydown', keys);
    return (): void => window.removeEventListener('keydown', keys);
  }, [close, step]);
}

function Heading({
  spec,
  step,
  close,
}: {
  spec: Spec;
  step: (by: number) => void;
  close: () => void;
}): ReactNode {
  return (
    <header className="flex items-start justify-between gap-4">
      <div className="flex flex-col gap-1">
        <h2 className="text-3xl font-black tracking-tight">{spec.name}</h2>
        <p className="rw-quiet">{spec.about}</p>
        <p className="rw-label">type: {spec.type} · sample data</p>
      </div>
      <div className="flex gap-1.5">
        <Chip on={false} label="prev" set={() => step(-1)} />
        <Chip on={false} label="next" set={() => step(1)} />
        <Chip on label="close" set={close} />
      </div>
    </header>
  );
}

function Workbench({
  spec,
  look,
  state,
  set,
}: {
  spec: Spec;
  look: Look;
  state: [Params, (next: Params) => void];
  set: (key: string, value: Params[string] | undefined) => void;
}): ReactNode {
  return (
    <>
      <div className="grid gap-8 md:grid-cols-[auto_1fr]">
        <Preview spec={spec} params={state[0]} look={look} width={300} />
        <Controls spec={spec} params={state[0]} set={set} />
      </div>
      <Variants spec={spec} look={look} pick={state[1]} />
    </>
  );
}

function Panel({
  spec,
  look,
  step,
  close,
}: {
  spec: Spec;
  look: Look;
  step: (by: number) => void;
  close: () => void;
}): ReactNode {
  const [params, setParams, set] = useParams(spec);
  return (
    <motion.section
      initial={{ y: 40, scale: 0.97, opacity: 0 }}
      animate={{ y: 0, scale: 1, opacity: 1 }}
      exit={{ y: 30, opacity: 0 }}
      transition={{ type: 'spring', stiffness: 260, damping: 26 }}
      onClick={(event) => event.stopPropagation()}
      className="rw-lift flex max-h-[90dvh] w-full max-w-5xl flex-col gap-6 overflow-y-auto rounded-[18px] bg-rw-bg p-6 text-rw-ink"
    >
      <Heading spec={spec} step={step} close={close} />
      <Workbench spec={spec} look={look} state={[params, setParams]} set={set} />
    </motion.section>
  );
}

function Detail({
  spec,
  look,
  skin,
  night,
  step,
  close,
}: {
  spec: Spec;
  look: Look;
  skin: SkinId;
  night: boolean;
  step: (by: number) => void;
  close: () => void;
}): ReactNode {
  useKeys(close, step);
  return (
    <motion.dialog
      open
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      aria-modal="true"
      aria-label={spec.name}
      className={`rw skin-${skin} fixed inset-0 z-[60] m-0 grid h-dvh max-h-none w-dvw max-w-none place-items-center border-0 !bg-black/40 p-4 backdrop-blur-sm`}
      data-night={night}
      onClick={close}
    >
      <Panel spec={spec} look={look} step={step} close={close} />
    </motion.dialog>
  );
}

function Bar({
  skin,
  setSkin,
  night,
  toggle,
}: {
  skin: SkinId;
  setSkin: (skin: SkinId) => void;
  night: boolean;
  toggle: () => void;
}): ReactNode {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Chip on={night} label={night ? 'night' : 'day'} set={toggle} />
      {skinIds.map((id) => (
        <Chip key={id} on={skin === id} label={skins[id].name} set={() => setSkin(id)} />
      ))}
    </div>
  );
}

function Filters({ group, set }: { group: Group; set: (next: Group) => void }): ReactNode {
  return (
    <div className="flex flex-wrap gap-2">
      {groups.map((name) => (
        <Chip key={name} on={group === name} label={name} set={() => set(name)} />
      ))}
    </div>
  );
}

function Grid({
  look,
  list,
  open,
}: {
  look: Look | null;
  list: Spec[];
  open: (type: string) => void;
}): ReactNode {
  return (
    <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
      {look
        ? list.map((spec) => (
            <Tile key={spec.type} spec={spec} look={look} open={() => open(spec.type)} />
          ))
        : specs.map((spec) => (
            <div key={spec.type} className="rw-shimmer h-72 rounded-[14px] bg-rw-band" />
          ))}
    </div>
  );
}

function Intro(): ReactNode {
  return (
    <header className="mb-8 flex flex-col gap-3">
      <p className="rw-label">rewind / blocks</p>
      <h1 className="text-[56px] font-black leading-none tracking-tight">All blocks</h1>
      <p className="rw-quiet max-w-xl">
        {specs.length} building blocks the AI can combine. Every tile is drawn with sample data.
        Press one to open its parameters and variations.
      </p>
    </header>
  );
}

function Popup({
  current,
  look,
  skin,
  night,
  step,
  close,
}: {
  current: Spec | undefined;
  look: Look | null;
  skin: SkinId;
  night: boolean;
  step: (by: number) => void;
  close: () => void;
}): ReactNode {
  if (typeof document === 'undefined') {
    return null;
  }
  return createPortal(
    <AnimatePresence>
      {look && current ? (
        <Detail
          key={current.type}
          spec={current}
          look={look}
          skin={skin}
          night={night}
          step={step}
          close={close}
        />
      ) : null}
    </AnimatePresence>,
    document.body,
  );
}

export function Catalog(): ReactNode {
  const [skin, setSkin] = useState<SkinId>('candy');
  const [night, setNight] = useState(false);
  const [group, setGroup] = useState<Group>('all');
  const [open, setOpen] = useState<string | null>(null);
  const dark = useDark();
  const look = useLook(skin, night || dark);
  const visible = specs.filter((spec) => inGroup(spec, group));
  const current = visible.find((spec) => spec.type === open);
  const step = (by: number): void => {
    const at = visible.findIndex((spec) => spec.type === open);
    setOpen(visible[(at + by + visible.length) % visible.length]?.type ?? null);
  };
  return (
    <Shell skin={skin} night={night}>
      <Intro />
      <div className="mb-8 flex flex-col gap-3">
        <Bar skin={skin} setSkin={setSkin} night={night} toggle={() => setNight((v) => !v)} />
        <Filters group={group} set={setGroup} />
      </div>
      <Grid look={look} list={visible} open={setOpen} />
      <Popup
        current={current}
        look={look}
        skin={skin}
        night={night || dark}
        step={step}
        close={() => setOpen(null)}
      />
    </Shell>
  );
}
