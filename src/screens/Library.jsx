import { useEffect, useMemo, useState } from 'react';
import { ListPlus, Plus } from 'lucide-react';
import { useStore } from '../lib/store';
import { GROUPS } from '../lib/seed';
import { Button, Field, Header, Label, List, Pill, Row, SearchField, Select, Sheet } from '../components/ui';
import YouTubeEmbed from '../components/YouTubeEmbed';
import { motionGif, fetchInstructions, MOTION_CREDIT } from '../lib/motion';
import { filterExercises, equipmentOf } from '../lib/exsearch';
import { ExerciseThumb, Filters } from '../components/ExerciseFilters';
import { uid, isValidMediaUrl } from '../lib/utils';
import { toast } from '../lib/toast';

const PAGE = 40;

export default function Library({ onNewWorkoutWith, onEdit }) {
  const { exercises, addExercise, updateExercise, deleteExercise, workouts, upsertWorkout } = useStore();
  const [q, setQ] = useState('');
  const [group, setGroup] = useState('Todos');
  const [equip, setEquip] = useState('Todos');
  const [limit, setLimit] = useState(PAGE);
  const [open, setOpen] = useState(null);
  const [creating, setCreating] = useState(false);
  const list = useMemo(() => filterExercises(exercises, { q, group, equip }), [exercises, q, group, equip]);
  useEffect(() => setLimit(PAGE), [q, group, equip]);

  const current = open && exercises.find((e) => e.id === open);
  const addTo = (w) => {
    upsertWorkout({ ...w, sample: false, blocks: [...w.blocks, { id: uid('blk'), type: 'single', rest: 60, items: [{ exerciseId: current.id, sets: 3, reps: 12, load: 10 }] }] });
    setOpen(null);
    toast(`Adicionado ao ${w.name}`);
    onEdit(w.id);
  };

  return (
    <>
      <Header title="Biblioteca" right={<Button size="sm" variant="secondary" onClick={() => setCreating(true)}><Plus size={16} /> Novo</Button>}>
        <div className="mt-3"><SearchField id="lib-search" value={q} onChange={setQ} placeholder="Buscar exercício" /></div>
      </Header>

      <div className="sticky z-30 bg-ink-950 px-4 py-2" style={{ top: 'env(safe-area-inset-top, 0px)' }}>
        <Filters group={group} setGroup={setGroup} equip={equip} setEquip={setEquip} />
      </div>

      <div className="px-4 pt-1 flex flex-col gap-3">
        {list.length ? (
          <List>
            {list.slice(0, limit).map((e) => (
              <Row key={e.id} onClick={() => setOpen(e.id)} left={<ExerciseThumb ex={e} />} title={e.name} detail={`${e.group} · ${equipmentOf(e)}`}
                right={e.custom && <Pill tone="lime">Seu</Pill>} />
            ))}
          </List>
        ) : <p className="text-center text-ink-400 py-10">Nada encontrado</p>}
        {list.length > limit && <Button variant="secondary" onClick={() => setLimit((n) => n + 60)}>Mostrar mais</Button>}
      </div>

      <Sheet open={!!current} onClose={() => setOpen(null)} title={current?.name ?? ''}>
        {current && <ExerciseDetail key={current.id} ex={current} workouts={workouts} onAdd={addTo} onNew={() => { setOpen(null); onNewWorkoutWith(current.id); }}
          onSave={updateExercise} onDelete={() => { deleteExercise(current.id); setOpen(null); }} />}
      </Sheet>

      <Sheet open={creating} onClose={() => setCreating(false)} title="Novo exercício">
        <NewExercise onCreate={(e) => { addExercise(e); setCreating(false); setOpen(e.id); }} defaultGroup={group === 'Todos' ? 'Peito' : group} />
      </Sheet>
    </>
  );
}

function ExerciseDetail({ ex, workouts, onAdd, onNew, onSave, onDelete }) {
  const [url, setUrl] = useState(ex.videoUrl || '');
  const ok = !url || isValidMediaUrl(url);
  const changed = url.trim() !== (ex.videoUrl || '');
  return (
    <div className="flex flex-col gap-5">
      <YouTubeEmbed url={ex.videoUrl} title={ex.name} exerciseId={ex.id} />
      <div className="text-[13px] text-ink-400 -mt-2">{ex.group} · {equipmentOf(ex)}</div>
      <AddToWorkout ex={ex} workouts={workouts} onAdd={onAdd} onNew={onNew} />
      <Instructions ex={ex} />
      <section className="flex flex-col gap-2">
        <Field id={`yt-${ex.id}`} label="Seu vídeo (YouTube ou GIF)" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://" inputMode="url" />
        {!ok && <span className="text-sm text-danger">Link não reconhecido</span>}
        {changed && <Button variant="secondary" disabled={!ok} onClick={() => onSave({ ...ex, videoUrl: url.trim() })}>{url ? 'Salvar vídeo' : 'Remover vídeo'}</Button>}
      </section>
      {ex.custom && <Button variant="plain" className="!text-danger" onClick={onDelete}>Excluir exercício</Button>}
    </div>
  );
}

function Instructions({ ex }) {
  const [st, setSt] = useState({ loading: !ex.instructions && !!motionGif(ex.id) });
  useEffect(() => {
    if (ex.instructions || !motionGif(ex.id)) return;
    let alive = true;
    setSt({ loading: true });
    fetchInstructions(ex.id).then((d) => alive && setSt({ d }), () => alive && setSt({ err: true }));
    return () => { alive = false; };
  }, [ex.id, ex.instructions]);
  if (ex.instructions) return (
    <section className="flex flex-col gap-1.5"><Label>Como executar</Label><p className="text-ink-200 leading-relaxed">{ex.instructions}</p></section>
  );
  if (!motionGif(ex.id)) return null;
  return (
    <section className="flex flex-col gap-1.5">
      <Label>Como executar</Label>
      {st.loading && <p className="text-ink-400">Carregando…</p>}
      {st.err && <p className="text-ink-400">Indisponível offline</p>}
      {st.d && <>
        {!!st.d.target.length && <p className="text-[13px] text-ink-400">{[...st.d.target, ...st.d.secondary].join(', ')}</p>}
        <ol lang="en" className="list-decimal pl-5 text-ink-200 text-sm leading-relaxed flex flex-col gap-1">{st.d.steps.map((t, i) => <li key={i}>{t}</li>)}</ol>
        <a href={MOTION_CREDIT.url} target="_blank" rel="noreferrer" className="self-end text-[11px] text-ink-500">{MOTION_CREDIT.text}</a>
      </>}
    </section>
  );
}

function NewExercise({ onCreate, defaultGroup }) {
  const [f, setF] = useState({ name: '', group: defaultGroup, instructions: '', videoUrl: '' });
  const ok = f.name.trim().length > 1 && (!f.videoUrl || isValidMediaUrl(f.videoUrl));
  return (
    <form className="flex flex-col gap-3" onSubmit={(e) => { e.preventDefault(); if (ok) onCreate({ ...f, id: uid('ex'), name: f.name.trim(), custom: true }); }}>
      <Field id="nx-name" label="Nome" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="Hack squat" />
      <Select id="nx-group" label="Grupo" value={f.group} onChange={(e) => setF({ ...f, group: e.target.value })}>
        {GROUPS.map((g) => <option key={g}>{g}</option>)}
      </Select>
      <label htmlFor="nx-instr" className="flex flex-col gap-1.5">
        <Label>Como executar</Label>
        <textarea id="nx-instr" rows={3} value={f.instructions} onChange={(e) => setF({ ...f, instructions: e.target.value })}
          className="rounded-xl bg-ink-850 border border-ink-700 p-3.5 text-ink-100 focus:border-lime outline-none" />
      </label>
      <Field id="nx-url" label="Vídeo (YouTube ou GIF)" value={f.videoUrl} onChange={(e) => setF({ ...f, videoUrl: e.target.value })} placeholder="https://" inputMode="url" />
      <Button size="lg" type="submit" disabled={!ok}>Adicionar</Button>
    </form>
  );
}

function AddToWorkout({ ex, workouts, onAdd, onNew }) {
  const [open, setOpen] = useState(false);
  if (!open) return <Button onClick={() => setOpen(true)}><ListPlus size={18} /> Adicionar a uma ficha</Button>;
  return (
    <section className="flex flex-col gap-2">
      <Label>Adicionar a</Label>
      <List>
        {workouts.map((w) => <Row key={w.id} title={w.name} detail={w.focus} onClick={() => onAdd(w)} chevron={false} right={<Plus size={17} className="text-lime shrink-0" />} />)}
        <Row title="Nova ficha" onClick={onNew} chevron={false} right={<Plus size={17} className="text-lime shrink-0" />} />
      </List>
      <Button variant="plain" size="sm" onClick={() => setOpen(false)}>Cancelar</Button>
    </section>
  );
}
