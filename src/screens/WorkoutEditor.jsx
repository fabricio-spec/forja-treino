import { useState } from 'react';
import { ArrowDown, ArrowUp, Check, Plus, Trash2, X } from 'lucide-react';
import { useStore } from '../lib/store';
import { Button, Confirm, Field, Sheet, Stepper } from '../components/ui';
import ExercisePicker from '../components/ExercisePicker';
import { uid, circuitName } from '../lib/utils';
import { toast } from '../lib/toast';

const MAX_IN_CIRCUIT = 6;
const newItem = (exerciseId, sets = 3) => ({ exerciseId, sets, reps: 12, load: 10 });
const newSingle = (exerciseId) => ({ id: uid('blk'), type: 'single', rest: 60, items: [newItem(exerciseId)] });
const newCircuit = (exerciseId) => ({ id: uid('blk'), type: 'triset', label: '', rest: 90, sets: 4, items: [newItem(exerciseId, 4)] });

/** Circuito com 1 exercício volta a ser exercício isolado. */
const normalize = (b) => (b.type === 'triset' && b.items.length === 1 ? { id: b.id, type: 'single', rest: b.rest, items: [{ ...b.items[0], sets: b.sets ?? b.items[0].sets }] } : b);
const clean = (w) => ({ ...w, sample: false, name: w.name.trim(), focus: w.focus.trim() || 'Treino', blocks: w.blocks.map(({ want, ...b }) => normalize(b)) });

export default function WorkoutEditor({ id, onClose, seedExercise }) {
  const { workouts, exercises, exById, upsertWorkout, deleteWorkout } = useStore();
  const existing = workouts.find((w) => w.id === id);
  const [w, setW] = useState(() => existing ? structuredClone(existing) : {
    id: uid('w'), name: `Treino ${String.fromCharCode(65 + workouts.length)}`, focus: '', createdAt: new Date().toISOString(),
    blocks: seedExercise ? [newSingle(seedExercise)] : [],
  });
  const [confirmDel, setConfirmDel] = useState(false);
  // picker: { mode: 'swap', bi, ii } | { mode: 'singles', picked: [] } | { mode: 'circuit', bi, target }
  const [picker, setPicker] = useState(null);

  const setBlocks = (fn) => setW((x) => ({ ...x, blocks: fn(x.blocks) }));
  const setBlock = (bi, patch) => setBlocks((bs) => bs.map((b, i) => (i === bi ? { ...b, ...patch } : b)));
  const setItem = (bi, ii, patch) => setBlocks((bs) => bs.map((b, i) => (i === bi ? { ...b, items: b.items.map((it, j) => (j === ii ? { ...it, ...patch } : it)) } : b)));
  const swap = (a, i, d) => { const j = i + d; if (j < 0 || j >= a.length) return a; const c = [...a]; [c[i], c[j]] = [c[j], c[i]]; return c; };
  const moveBlock = (bi, d) => setBlocks((bs) => swap(bs, bi, d));
  const moveItem = (bi, ii, d) => setBlocks((bs) => bs.map((b, i) => (i === bi ? { ...b, items: swap(b.items, ii, d) } : b)));
  const removeBlock = (bi) => setBlocks((bs) => bs.filter((_, i) => i !== bi));
  const removeItem = (bi, ii) => setBlocks((bs) => bs.map((b, i) => (i === bi ? normalize({ ...b, items: b.items.filter((_, j) => j !== ii) }) : b)).filter((b) => b.items.length));
  const appendToBlock = (bi, exId) => setBlocks((bs) => bs.map((b, i) => {
    if (i !== bi) return b;
    const sets = b.sets ?? b.items[0].sets;
    return { ...b, type: 'triset', sets, label: b.label ?? '', items: [...b.items, newItem(exId, sets)] };
  }));

  const onPick = (exId) => {
    if (picker.mode === 'swap') { setItem(picker.bi, picker.ii, { exerciseId: exId }); setPicker(null); return; }
    if (picker.mode === 'singles') { setBlocks((bs) => [...bs, newSingle(exId)]); setPicker({ ...picker, picked: [...picker.picked, exId] }); return; }
    if (picker.bi == null) { setBlocks((bs) => [...bs, newCircuit(exId)]); setPicker({ ...picker, bi: w.blocks.length }); return; }
    if (w.blocks[picker.bi].items.length < MAX_IN_CIRCUIT) appendToBlock(picker.bi, exId);
  };

  const valid = w.name.trim() && w.blocks.length > 0;
  const persist = () => { if (valid) { upsertWorkout(clean(w)); toast(`${w.name.trim()} salvo`); } };
  const save = () => { persist(); onClose(); };
  const donePicking = () => { setPicker(null); persist(); };

  const pickerBlock = picker?.bi != null ? w.blocks[picker.bi] : null;
  const pickerSelected = picker?.mode === 'singles' ? picker.picked : picker?.mode === 'circuit' ? (pickerBlock?.items ?? []).map((i) => i.exerciseId) : [];
  const pickerTitle = !picker ? '' : picker.mode === 'swap' ? 'Trocar exercício' : picker.mode === 'singles' ? 'Adicionar exercícios'
    : circuitName(Math.max(pickerSelected.length, picker.target ?? 0));
  const swapping = picker?.mode === 'swap' ? exById(w.blocks[picker.bi]?.items[picker.ii]?.exerciseId) : null;

  return (
    <Sheet open onClose={onClose} title={existing ? 'Editar ficha' : 'Nova ficha'} full>
      <div className="flex flex-col gap-4">
        <div className="grid grid-cols-2 gap-3">
          <Field id="wname" label="Nome" value={w.name} onChange={(e) => setW({ ...w, name: e.target.value })} placeholder="Treino A" />
          <Field id="wdate" label="Criada em" type="date" value={w.createdAt.slice(0, 10)}
            onChange={(e) => e.target.value && setW({ ...w, createdAt: new Date(e.target.value + 'T12:00:00').toISOString() })} />
        </div>
        <Field id="wfocus" label="Foco" value={w.focus} onChange={(e) => setW({ ...w, focus: e.target.value })} placeholder="Pernas e ombros" />

        {w.blocks.map((b, bi) => (
          <BlockCard key={b.id} b={b} bi={bi} exById={exById} setBlock={setBlock} setItem={setItem}
            onMove={(d) => moveBlock(bi, d)} onRemove={() => removeBlock(bi)} onMoveItem={(ii, d) => moveItem(bi, ii, d)} onRemoveItem={(ii) => removeItem(bi, ii)}
            onSwap={(ii) => setPicker({ mode: 'swap', bi, ii })} onAdd={() => setPicker({ mode: 'circuit', bi })} />
        ))}

        <div className="grid grid-cols-3 gap-2">
          <Button variant="secondary" size="sm" onClick={() => setPicker({ mode: 'singles', picked: [] })}><Plus size={15} /> Exercício</Button>
          <Button variant="secondary" size="sm" onClick={() => setPicker({ mode: 'circuit', target: 3 })}><Plus size={15} /> Tri-set</Button>
          <Button variant="secondary" size="sm" onClick={() => setPicker({ mode: 'circuit', target: 4 })}><Plus size={15} /> Gigante</Button>
        </div>

        <div className="flex flex-col gap-2 sticky bottom-0 bg-ink-900 pt-2">
          <Button size="lg" onClick={save} disabled={!valid}>Salvar</Button>
          {existing && (confirmDel
            ? <Confirm label="Excluir ficha" onCancel={() => setConfirmDel(false)} onConfirm={() => { deleteWorkout(w.id); onClose(); }} />
            : <Button variant="plain" onClick={() => setConfirmDel(true)}>Excluir ficha</Button>)}
        </div>
      </div>

      {picker && (
        <ExercisePicker onClose={donePicking} onPick={onPick} exercises={exercises} title={pickerTitle}
          initialGroup={swapping?.group} selectedIds={swapping ? [swapping.id] : pickerSelected}
          footer={picker.mode !== 'swap' && (
            <div className="flex items-center gap-3">
              <span className="flex-1 min-w-0 truncate text-sm text-ink-300">
                {pickerSelected.length ? <><Check size={15} className="inline text-lime -mt-0.5" /> {exById(pickerSelected.at(-1))?.name}</> : 'Escolha os exercícios'}
              </span>
              <Button onClick={donePicking}>Pronto{pickerSelected.length ? ` (${pickerSelected.length})` : ''}</Button>
            </div>
          )} />
      )}
    </Sheet>
  );
}

const IconBtn = ({ label, danger, ...p }) => (
  <button aria-label={label} className={`w-8 h-8 rounded-lg grid place-items-center bg-ink-800 ${danger ? 'text-danger' : 'text-ink-300'}`} {...p} />
);

function BlockCard({ b, bi, exById, setBlock, setItem, onMove, onRemove, onMoveItem, onRemoveItem, onSwap, onAdd }) {
  const circuit = b.type === 'triset';
  const n = b.items.length;
  return (
    <div className="rounded-2xl border border-ink-800 bg-ink-850 p-3 flex flex-col gap-3">
      <div className="flex items-center gap-2">
        {circuit
          ? <input aria-label="Nome do bloco" value={b.label ?? ''} onChange={(e) => setBlock(bi, { label: e.target.value })} placeholder={circuitName(n)}
              className="flex-1 min-w-0 h-8 bg-transparent font-medium text-ink-100 placeholder:text-ink-300 outline-none border-b border-transparent focus:border-lime" />
          : <span className="flex-1 font-medium text-ink-300">{circuitName(n)}</span>}
        <IconBtn label="Subir bloco" onClick={() => onMove(-1)}><ArrowUp size={15} /></IconBtn>
        <IconBtn label="Descer bloco" onClick={() => onMove(1)}><ArrowDown size={15} /></IconBtn>
        <IconBtn label="Remover bloco" danger onClick={onRemove}><Trash2 size={15} /></IconBtn>
      </div>

      {circuit && (
        <div className="grid grid-cols-2 gap-2">
          <Stepper id={`ts-${b.id}`} label="Rodadas" value={b.sets} onChange={(v) => setBlock(bi, { sets: Math.max(1, v) })} min={1} />
          <Stepper id={`rest-${b.id}`} label="Descanso" value={b.rest} step={15} suffix="s" onChange={(v) => setBlock(bi, { rest: v })} />
        </div>
      )}

      <ol className="flex flex-col gap-3">
        {b.items.map((it, ii) => (
          <li key={ii} className="flex flex-col gap-2">
            <div className="flex items-center gap-2">
              {circuit && <span className="num w-4 text-center text-ink-400 shrink-0">{ii + 1}</span>}
              <button onClick={() => onSwap(ii)} className="flex-1 min-w-0 h-11 rounded-xl bg-ink-900 border border-ink-700 px-3 text-left truncate text-ink-100">
                {exById(it.exerciseId)?.name ?? 'Escolher exercício'}
              </button>
              {circuit && <>
                <IconBtn label="Subir exercício" onClick={() => onMoveItem(ii, -1)}><ArrowUp size={14} /></IconBtn>
                <IconBtn label="Remover exercício" danger onClick={() => onRemoveItem(ii)}><X size={14} /></IconBtn>
              </>}
            </div>
            <div className={`grid gap-2 ${circuit ? 'grid-cols-2' : 'grid-cols-3'}`}>
              {!circuit && <Stepper id={`s-${b.id}`} label="Séries" value={it.sets} onChange={(v) => setItem(bi, ii, { sets: v })} min={1} compact />}
              <Stepper id={`r-${b.id}-${ii}`} label="Reps" value={it.reps} onChange={(v) => setItem(bi, ii, { reps: v })} min={1} compact />
              <Stepper id={`l-${b.id}-${ii}`} label="Carga kg" value={it.load} step={2.5} onChange={(v) => setItem(bi, ii, { load: v })} compact />
            </div>
          </li>
        ))}
      </ol>

      {!circuit && <Stepper id={`rest-${b.id}`} label="Descanso" value={b.rest} step={15} suffix="s" onChange={(v) => setBlock(bi, { rest: v })} />}
      {n < MAX_IN_CIRCUIT && <Button variant="plain" size="sm" onClick={onAdd} className="self-start -ml-1 !text-lime"><Plus size={15} /> {circuit ? 'Mais um exercício' : 'Bi-set'}</Button>}
    </div>
  );
}
