'use client';

import { motion } from 'motion/react';
import { useRouter } from 'next/navigation';
import { useEffect, useState, type FormEvent, type KeyboardEvent, type ReactNode } from 'react';

import { encode, isData, names, save, skinIds, skins, type Recipe, type SkinId } from './recipe';
import { sound } from './sound';

const examples = [
  { icon: '◐', name: 'My week', text: 'turn my trades this week into a story', skin: 'candy' },
  {
    icon: '▲',
    name: 'Launch report',
    text: 'show how many recent launches are still alive',
    skin: 'ice',
  },
  { icon: '✦', name: 'Stamps', text: 'only stamps and stickers', skin: 'pistachio' },
  { icon: '●', name: 'Passport', text: 'a short intro and a passport frame', skin: 'candy' },
  {
    icon: '■',
    name: 'Memecoin',
    text: 'memecoin launches and survival, ice skin',
    skin: 'ice',
  },
  {
    icon: '◆',
    name: 'Report card',
    text: 'my wallet’s weekly report card, pistachio skin',
    skin: 'pistachio',
  },
  {
    icon: '★',
    name: 'Versus',
    text: 'a story comparing my wallet to SOL',
    skin: 'candy',
  },
  {
    icon: '☰',
    name: 'Everything',
    text: 'all frames: intro, passport, stamps, launches',
    skin: 'pistachio',
  },
] as const;

const quick = [
  'Make it more colorful',
  'Show only this week',
  'Add a launch frame',
  'Change the skin',
];

const rules: [RegExp, string][] = [
  [/wallet|trade|week|stamp|report/i, 'wallet trades'],
  [/launch|pump|meme|alive|survival/i, 'launch data'],
  [/sol\b|price|compare|versus/i, 'SOL price'],
  [/color|skin|candy|pistachio|ice/i, 'skin'],
  [/intro|cover|passport|frame/i, 'frames'],
];

function hints(text: string): string[] {
  return rules.filter(([rule]) => rule.test(text)).map(([, label]) => label);
}

function enter(event: KeyboardEvent<HTMLTextAreaElement>, submit: () => void): void {
  if (event.key === 'Enter' && !event.shiftKey) {
    event.preventDefault();
    submit();
  }
}

function Hints({ text }: { text: string }): ReactNode {
  return (
    <p className="flex flex-wrap gap-2">
      {hints(text).map((hint) => (
        <motion.span
          key={hint}
          initial={{ scale: 0.6, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 500, damping: 18 }}
          className="rw-label rounded-[4px] bg-rw-bg px-2 py-1 !text-rw-ink"
        >
          {hint}
        </motion.span>
      ))}
    </p>
  );
}

function Go({ off, busy }: { off: boolean; busy: boolean }): ReactNode {
  return (
    <motion.button
      type="submit"
      disabled={off}
      whileTap={{ y: 3 }}
      className="rounded-full bg-[#d9d4ff] px-6 py-3 text-sm font-extrabold text-black disabled:opacity-40"
    >
      {busy ? 'building…' : 'create'}
    </motion.button>
  );
}

function useSubmit(
  text: string,
  busy: boolean,
  send: (text: string) => Promise<boolean>,
  clear: () => void,
): (event?: FormEvent) => void {
  return (event) => {
    event?.preventDefault();
    const value = text.trim();
    if (value && !busy) {
      void send(value).then((ok) => (ok ? clear() : undefined));
    }
  };
}

export function Composer({
  busy,
  big,
  initial,
  placeholder,
  send,
}: {
  busy: boolean;
  big: boolean;
  initial: string;
  placeholder: string;
  send: (text: string) => Promise<boolean>;
}): ReactNode {
  const [text, setText] = useState(initial);
  const submit = useSubmit(text, busy, send, () => setText(''));
  return (
    <form
      onSubmit={submit}
      className={`flex flex-col gap-3 rounded-[28px] bg-white/10 p-3 ring-1 ring-white/15 backdrop-blur-xl ${big ? 'mx-auto w-full max-w-2xl' : ''}`}
    >
      <textarea
        value={text}
        onChange={(event) => setText(event.target.value.slice(0, 500))}
        onKeyDown={(event) => enter(event, submit)}
        rows={big ? 3 : 2}
        aria-label="say what you want to see"
        placeholder={placeholder}
        className={`resize-none rounded-[20px] bg-black/30 px-5 py-4 placeholder:text-rw-muted ${big ? 'text-xl' : 'text-base'}`}
      />
      <div className="flex min-h-8 items-center justify-between gap-3">
        <Hints text={text} />
        <Go off={busy || !text.trim()} busy={busy} />
      </div>
    </form>
  );
}

export function Examples({
  pick,
  busy,
}: {
  pick: (text: string) => void;
  busy: boolean;
}): ReactNode {
  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {examples.map((item, k) => (
        <motion.button
          key={item.name}
          type="button"
          disabled={busy}
          onClick={() => {
            sound.pop();
            sound.buzz(8);
            pick(item.text);
          }}
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 160, damping: 14, delay: 0.3 + k * 0.05 }}
          whileHover={{ y: -6, rotate: k % 2 ? 1 : -1 }}
          whileTap={{ y: 3, scale: 0.97 }}
          className={`skin-${item.skin} flex flex-col gap-2 rounded-[14px] bg-sk-a p-4 text-left shadow-[0_6px_0_var(--sk-b)] disabled:opacity-50`}
        >
          <span className="font-num text-3xl leading-none text-sk-b">{item.icon}</span>
          <span className="text-sm font-black text-sk-b">{item.name}</span>
          <span className="text-xs leading-5 text-rw-ink/70">{item.text}</span>
        </motion.button>
      ))}
    </div>
  );
}

const steps = ['fetching data', 'picking blocks', 'drawing frames'];

function dot(k: number, step: number): string {
  if (k < step) {
    return 'bg-rw-up';
  }
  return k === step ? 'animate-pulse bg-rw-ink' : 'bg-rw-line';
}

function useStep(): number {
  const [step, setStep] = useState(0);
  useEffect(() => {
    const id = setInterval(
      () => setStep((current) => Math.min(current + 1, steps.length - 1)),
      1500,
    );
    return (): void => clearInterval(id);
  }, []);
  return step;
}

export function Building(): ReactNode {
  const step = useStep();
  return (
    <div className="flex flex-col items-center gap-8 py-10">
      <div className="relative h-52 w-72">
        {[0, 1, 2, 3].map((k) => (
          <motion.div
            key={k}
            initial={{ y: -120, opacity: 0, rotate: -8 }}
            animate={{ y: k * -10, opacity: 1, rotate: (k - 1.5) * 3 }}
            transition={{ type: 'spring', stiffness: 120, damping: 12, delay: 0.3 + k * 0.7 }}
            className="absolute inset-x-6 bottom-0 h-40 rounded-[10px] border-2 border-sk-b bg-sk-a shadow-[0_8px_0_var(--sk-b)]"
          >
            <span className="rw-label m-4 block !text-sk-b">frame {k + 1}</span>
          </motion.div>
        ))}
      </div>
      <ol className="flex flex-col gap-2">
        {steps.map((name, k) => (
          <li
            key={name}
            className={`rw-label flex items-center gap-3 ${k <= step ? '!text-rw-ink' : ''}`}
          >
            <span className={`size-2.5 rounded-full ${dot(k, step)}`} />
            {name}
          </li>
        ))}
      </ol>
    </div>
  );
}

export function SkinPicker({
  value,
  pick,
}: {
  value: SkinId;
  pick: (skin: SkinId) => void;
}): ReactNode {
  return (
    <div className="flex flex-wrap items-center justify-center gap-4">
      {skinIds.map((id) => (
        <motion.button
          key={id}
          type="button"
          aria-label={skins[id].name}
          aria-pressed={value === id}
          onClick={() => {
            sound.pop();
            sound.buzz(8);
            pick(id);
          }}
          animate={{ y: value === id ? -8 : 0, rotate: value === id ? -4 : 0 }}
          whileHover={{ y: -10 }}
          whileTap={{ y: 2, scale: 0.94 }}
          transition={{ type: 'spring', stiffness: 420, damping: 16 }}
          style={{
            background: skins[id].a,
            borderColor: skins[id].b,
            boxShadow: `0 8px 0 ${skins[id].b}`,
          }}
          className="flex h-14 w-20 items-end justify-center rounded-[10px] border-2 pb-1"
        >
          <span className="rw-label !text-[11px]" style={{ color: skins[id].b }}>
            {skins[id].name}
          </span>
        </motion.button>
      ))}
    </div>
  );
}

export function IdCard({ recipe }: { recipe: Recipe }): ReactNode {
  const pages = recipe.blocks.filter((block) => !isData(block.type)).length;
  const used = recipe.blocks
    .filter((block) => isData(block.type))
    .map((block) => names[block.type]);
  return (
    <div className={`skin-${recipe.skin} rw-bold flex flex-col gap-3 rounded-[22px] p-5`}>
      <p className="rw-label !text-[inherit] opacity-70">recipe</p>
      <p className="text-2xl font-black leading-tight">{recipe.title}</p>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
        <dt className="rw-label !text-[inherit] opacity-70">skin</dt>
        <dd className="font-bold">{skins[recipe.skin].name}</dd>
        <dt className="rw-label !text-[inherit] opacity-70">frames</dt>
        <dd className="font-bold">{pages}</dd>
        <dt className="rw-label !text-[inherit] opacity-70">data</dt>
        <dd className="font-bold">{used.length > 0 ? used.join(', ') : 'none'}</dd>
      </dl>
    </div>
  );
}

export function QuickChips({
  send,
  busy,
}: {
  send: (text: string) => Promise<boolean>;
  busy: boolean;
}): ReactNode {
  return (
    <div className="flex flex-wrap gap-2">
      {quick.map((text) => (
        <motion.button
          key={text}
          type="button"
          disabled={busy}
          whileHover={{ y: -2 }}
          whileTap={{ y: 3, scale: 0.95 }}
          onClick={() => {
            sound.pop();
            void send(text);
          }}
          className="rounded-[4px] border-2 border-rw-line px-3 py-1.5 text-xs font-extrabold transition-colors hover:border-rw-ink disabled:opacity-40"
        >
          {text}
        </motion.button>
      ))}
    </div>
  );
}

export function Publish({ recipe }: { recipe: Recipe }): ReactNode {
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={() => {
        save(recipe);
        sound.thud();
        router.push(`/r/${encode(recipe)}`);
      }}
      className="rounded-[4px] border-2 border-rw-ink px-6 py-3 text-sm font-extrabold transition-transform active:translate-y-0.5"
    >
      save and open
    </button>
  );
}

type Spark = { id: number; x: number; y: number; hue: string };
const hues = ['#ff5c93', '#19c37d', '#1f5fd6', '#ffb020'];

function scatter(): Spark[] {
  return Array.from({ length: 16 }, (_, id) => {
    const angle = (id / 16) * Math.PI * 2 + Math.random();
    const reach = 70 + Math.random() * 60;
    return {
      id,
      x: Math.cos(angle) * reach,
      y: Math.sin(angle) * reach - 40,
      hue: hues[id % 4] ?? '#000',
    };
  });
}

export function Share({ recipe }: { recipe: Recipe }): ReactNode {
  const [sparks, setSparks] = useState<Spark[]>([]);
  const click = (): void => {
    save(recipe);
    void navigator.clipboard?.writeText(`${window.location.origin}/r/${encode(recipe)}`);
    sound.thud();
    sound.chime();
    sound.buzz(20);
    setSparks(scatter());
    setTimeout(() => setSparks([]), 1800);
  };
  const done = sparks.length > 0;
  return (
    <div className="fixed bottom-20 right-5 z-50 sm:bottom-6 sm:right-6">
      {sparks.map((spark) => (
        <motion.span
          key={spark.id}
          initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
          animate={{ x: spark.x, y: spark.y + 60, opacity: 0, scale: 0.4 }}
          transition={{ duration: 1.1, ease: 'easeOut' }}
          style={{ background: spark.hue }}
          className="pointer-events-none absolute right-12 top-4 size-3 rounded-[2px]"
        />
      ))}
      <motion.button
        type="button"
        onClick={click}
        whileHover={{ y: -4 }}
        whileTap={{ y: 5, scale: 0.96 }}
        transition={{ type: 'spring', stiffness: 520, damping: 14 }}
        className="rounded-[14px] bg-rw-ink px-8 py-4 text-base font-black text-rw-bg shadow-[0_8px_0_var(--rw-code)]"
      >
        {done ? 'link copied ✓' : 'Share'}
      </motion.button>
    </div>
  );
}
