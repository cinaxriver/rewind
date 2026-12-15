'use client';

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import { useFonts } from './fonts';
import { Player } from './player';
import { decode, draft, isData, run, skins, starter, type Data, type Recipe } from './recipe';
import { Shell, WalletBox } from './shell';
import { sound } from './sound';
import {
  Building,
  Composer,
  Examples,
  IdCard,
  Publish,
  QuickChips,
  Share,
  SkinPicker,
} from './studio-ui';

type Note = { bad: boolean; text: string };

function summary(recipe: Recipe): string {
  const pages = recipe.blocks.filter((block) => !isData(block.type)).length;
  return `“${recipe.title}” ready · ${skins[recipe.skin].name} skin · ${pages} frames. Tell me if you want to change anything.`;
}

function useUsed(from: string | undefined): { recipe: Recipe; set: (next: Recipe) => void } {
  const start = useMemo(() => (from ? decode(from) : null) ?? starter, [from]);
  const [recipe, set] = useState<Recipe>(start);
  return { recipe, set };
}

function useStudio(
  from: string | undefined,
  set: (next: Recipe) => void,
  recipe: Recipe,
): { made: boolean; busy: boolean; note: Note | null; send: (text: string) => Promise<boolean> } {
  const [made, setMade] = useState(Boolean(from));
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<Note | null>(null);
  const send = async (text: string): Promise<boolean> => {
    setBusy(true);
    setNote(null);
    try {
      const next = await draft(text, made ? recipe : undefined);
      set(next);
      setMade(true);
      setNote({ bad: false, text: summary(next) });
      sound.thud();
      return true;
    } catch (failure) {
      setNote({
        bad: true,
        text: failure instanceof Error ? failure.message : 'The request failed.',
      });
      return false;
    } finally {
      setBusy(false);
    }
  };
  return { made, busy, note, send };
}

function usePreview(recipe: Recipe): {
  data: Data;
  busy: boolean;
  open: (wallet: string) => void;
  wallet: string;
} {
  const [wallet, setWallet] = useState('');
  const [done, setDone] = useState<{ key: string; data: Data }>({ key: '', data: {} });
  const blocks = useMemo(
    () => recipe.blocks.filter((block) => isData(block.type)),
    [recipe.blocks],
  );
  const dataRecipe = useMemo<Recipe>(() => ({ ...recipe, blocks }), [recipe, blocks]);
  const key = blocks.length > 0 ? `${blocks.map((block) => block.type).join()}|${wallet}` : '';
  useEffect(() => {
    if (key) {
      run(dataRecipe, wallet)
        .then((data) => setDone({ key, data }))
        .catch(() => setDone({ key, data: {} }));
    }
  }, [key, dataRecipe, wallet]);
  return {
    data: key ? done.data : {},
    busy: key !== '' && done.key !== key,
    open: setWallet,
    wallet,
  };
}

function Hint({ note }: { note: Note | null }): ReactNode {
  if (!note) {
    return null;
  }
  return (
    <p className={`text-sm leading-6 ${note.bad ? 'text-rw-down' : 'text-rw-muted'}`}>
      {note.text}
    </p>
  );
}

function Preview({
  recipe,
  preview,
  className,
}: {
  recipe: Recipe;
  preview: ReturnType<typeof usePreview>;
  className: string;
}): ReactNode {
  const fonts = useFonts();
  const source = { recipe, data: preview.data, view: 'me' as const, wallet: preview.wallet };
  const key = `${recipe.skin}${recipe.blocks.map((block) => block.type).join()}${preview.wallet}`;
  return (
    <div
      className={`skin-${recipe.skin} relative mx-auto h-[62dvh] max-h-[640px] w-full overflow-hidden rounded-[22px] ring-1 ring-white/10 ${className}`}
    >
      <Player key={key} source={source} fonts={fonts} seen scene />
    </div>
  );
}

function Empty({
  recipe,
  preview,
  studio,
  ask,
}: {
  recipe: Recipe;
  preview: ReturnType<typeof usePreview>;
  studio: ReturnType<typeof useStudio>;
  ask: string;
}): ReactNode {
  return (
    <div className="flex flex-col gap-10">
      <h1 className="text-center text-[44px] font-black leading-none tracking-tight sm:text-[72px]">
        What do you want to see?
      </h1>
      {studio.busy ? (
        <Building />
      ) : (
        <Preview recipe={recipe} preview={preview} className="max-w-[380px]" />
      )}
      <Composer
        busy={studio.busy}
        big
        initial={ask}
        placeholder="e.g. turn my trades this week into a story"
        send={studio.send}
      />
      <div className="mx-auto max-w-2xl text-center">
        <Hint note={studio.note} />
      </div>
      <Examples pick={(text) => void studio.send(text)} busy={studio.busy} />
    </div>
  );
}

function Side({
  recipe,
  preview,
  studio,
}: {
  recipe: Recipe;
  preview: ReturnType<typeof usePreview>;
  studio: ReturnType<typeof useStudio>;
}): ReactNode {
  return (
    <aside className="flex flex-col gap-5 lg:sticky lg:top-8">
      <IdCard recipe={recipe} />
      <QuickChips send={studio.send} busy={studio.busy} />
      <Composer
        busy={studio.busy}
        big={false}
        initial=""
        placeholder="change it: remove the stamps, use the ice skin…"
        send={studio.send}
      />
      <Hint note={studio.note} />
      <WalletBox onOpen={preview.open} busy={preview.busy} label="open with my wallet" />
      <Publish recipe={recipe} />
    </aside>
  );
}

function Result({
  recipe,
  set,
  preview,
  studio,
}: {
  recipe: Recipe;
  set: (next: Recipe) => void;
  preview: ReturnType<typeof usePreview>;
  studio: ReturnType<typeof useStudio>;
}): ReactNode {
  return (
    <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <section className="flex flex-col gap-8">
        <h1 className="text-[44px] font-black leading-[0.95] tracking-tight sm:text-[64px]">
          {recipe.title}
        </h1>
        {studio.busy ? (
          <Building />
        ) : (
          <Preview recipe={recipe} preview={preview} className="max-w-[420px]" />
        )}
        <SkinPicker value={recipe.skin} pick={(skin) => set({ ...recipe, skin })} />
      </section>
      <Side recipe={recipe} preview={preview} studio={studio} />
    </div>
  );
}

function useAutoAsk(ask: string | undefined, send: (text: string) => Promise<boolean>): void {
  const sent = useRef(false);
  useEffect(() => {
    if (ask && !sent.current) {
      sent.current = true;
      void send(ask);
    }
  }, [ask, send]);
}

export function Studio({ from, ask }: { from?: string; ask?: string }): ReactNode {
  const { recipe, set } = useUsed(from);
  const studio = useStudio(from, set, recipe);
  const preview = usePreview(recipe);
  useAutoAsk(ask, studio.send);
  return (
    <Shell skin={recipe.skin}>
      {studio.made ? (
        <Result recipe={recipe} set={set} preview={preview} studio={studio} />
      ) : (
        <Empty recipe={recipe} preview={preview} studio={studio} ask={ask ?? ''} />
      )}
      <Share recipe={recipe} />
    </Shell>
  );
}
