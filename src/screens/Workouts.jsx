import { useState } from 'react';
import { AlarmClock, Copy, Pencil, Play, Plus, RefreshCw } from 'lucide-react';
import { useStore } from '../lib/store';
import { Button, Card, Confirm, Header, Label, List, Pill, Row, Sheet } from '../components/ui';
import { periodStatus, swapSuggestions } from '../lib/periodization';
import { isSampleWorkout } from '../lib/seed';
import { DAY, circuitName } from '../lib/utils';

export default function Workouts({ onEdit }) {
  const { workouts, snoozes, setSnoozes, exById, exercises, upsertWorkout, startWorkout, duplicateWorkout, removeSampleWorkouts } = useStore();
  const [confirmSamples, setConfirmSamples] = useState(false);
  const [renew, setRenew] = useState(null);

  const applyRenew = (w, swaps) => {
    const map = Object.fromEntries(swaps.map((s) => [s.from.id, s.to.id]));
    upsertWorkout({ ...w, createdAt: new Date().toISOString(), renewedFrom: w.createdAt, blocks: w.blocks.map((b) => ({ ...b, items: b.items.map((i) => ({ ...i, exerciseId: map[i.exerciseId] ?? i.exerciseId })) })) });
    setSnoozes((s) => { const n = { ...s }; delete n[w.id]; return n; });
    setRenew(null);
  };
  const snooze = (w) => { setSnoozes((s) => ({ ...s, [w.id]: new Date(Date.now() + 7 * DAY).toISOString() })); setRenew(null); };

  return (
    <>
      <Header title="Treinos" right={<Button size="sm" onClick={() => onEdit('new')}><Plus size={16} /> Nova</Button>} />

      <div className="px-4 flex flex-col gap-3">
        {workouts.map((w) => (
          <WorkoutCard key={w.id} w={w} st={periodStatus(w, snoozes)} exById={exById}
            onStart={() => startWorkout(w)} onEdit={() => onEdit(w.id)} onRenew={() => setRenew(w)} onDuplicate={() => onEdit(duplicateWorkout(w))} />
        ))}

        {!workouts.length && (
          <Card className="p-6 flex flex-col items-center gap-3">
            <p className="text-ink-300">Nenhuma ficha</p>
            <Button onClick={() => onEdit('new')}><Plus size={16} /> Montar treino</Button>
          </Card>
        )}

        {workouts.some(isSampleWorkout) && (confirmSamples
          ? <Confirm text="Remover as fichas e o histórico de exemplo?" label="Remover" onCancel={() => setConfirmSamples(false)} onConfirm={() => { removeSampleWorkouts(); setConfirmSamples(false); }} />
          : <Button variant="plain" size="sm" onClick={() => setConfirmSamples(true)}>Remover fichas de exemplo</Button>)}
      </div>

      {renew && <RenewSheet w={renew} library={exercises} onClose={() => setRenew(null)} onApply={applyRenew} onSnooze={snooze} onEdit={(w) => { setRenew(null); onEdit(w.id); }} />}
    </>
  );
}

const IconButton = ({ label, ...rest }) => (
  <button aria-label={label} title={label} className="w-9 h-9 rounded-lg bg-ink-800 grid place-items-center text-ink-300 active:bg-ink-700" {...rest} />
);

function WorkoutCard({ w, st, exById, onStart, onEdit, onRenew, onDuplicate }) {
  const name = (id) => exById(id)?.name ?? '—';
  return (
    <Card className="p-4 flex flex-col gap-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-[13px] text-ink-400">{w.name}</div>
          <div className="text-xl font-semibold text-ink-100">{w.focus}</div>
          {(isSampleWorkout(w) || st.level !== 'ok') && (
            <div className="flex gap-1.5 mt-1.5">
              {isSampleWorkout(w) && <Pill>Exemplo</Pill>}
              {st.level !== 'ok' && <button onClick={onRenew}><Pill tone="warn"><AlarmClock size={12} /> {st.level === 'due' ? 'Renovar' : `Renovar em ${st.left} d`}</Pill></button>}
            </div>
          )}
        </div>
        <span className="flex gap-1.5 shrink-0">
          <IconButton label={`Duplicar ${w.name}`} onClick={onDuplicate}><Copy size={16} /></IconButton>
          <IconButton label={`Editar ${w.name}`} onClick={onEdit}><Pencil size={16} /></IconButton>
        </span>
      </div>

      <ol className="flex flex-col gap-2 text-[15px]">
        {w.blocks.map((b) => b.type === 'triset' ? (
          <li key={b.id} className="border-l-2 border-lime/40 pl-3">
            <div className="num text-[13px] text-ink-400">{b.label || circuitName(b.items.length)} · {b.sets}×</div>
            {b.items.map((it, i) => <ExerciseLine key={i} name={name(it.exerciseId)} spec={`${it.reps}${it.load ? ` · ${it.load} kg` : ''}`} />)}
          </li>
        ) : b.items.map((it, i) => (
          <li key={`${b.id}-${i}`}><ExerciseLine name={name(it.exerciseId)} spec={`${it.sets}×${it.reps}${it.load ? ` · ${it.load} kg` : ''}`} /></li>
        )))}
      </ol>

      <Button size="lg" onClick={onStart}><Play size={18} fill="currentColor" /> Iniciar treino</Button>
    </Card>
  );
}

const ExerciseLine = ({ name, spec }) => (
  <div className="flex justify-between gap-3">
    <span className="truncate text-ink-200">{name}</span>
    <span className="num shrink-0 text-ink-400">{spec}</span>
  </div>
);

function RenewSheet({ w, library, onClose, onApply, onSnooze, onEdit }) {
  const swaps = swapSuggestions(w, library);
  const [off, setOff] = useState({});
  const chosen = swaps.filter((s) => !off[s.from.id]);
  return (
    <Sheet open onClose={onClose} title={`Renovar ${w.name}`} full>
      <div className="flex flex-col gap-4">
        <Label>Trocas sugeridas</Label>
        {swaps.length ? (
          <List>
            {swaps.map((s) => (
              <Row key={s.from.id} title={s.to.name} detail={`no lugar de ${s.from.name}`}
                left={<input type="checkbox" aria-label={`Trocar ${s.from.name}`} className="w-5 h-5 shrink-0 accent-[#c6ff3d]" checked={!off[s.from.id]} onChange={() => setOff((o) => ({ ...o, [s.from.id]: !o[s.from.id] }))} />} />
            ))}
          </List>
        ) : <p className="text-ink-400">Sem sugestões de troca</p>}

        <div className="flex flex-col gap-2 sticky bottom-0 bg-ink-900 pt-2">
          <Button size="lg" onClick={() => onApply(w, chosen)}><RefreshCw size={17} /> Aplicar {chosen.length} troca{chosen.length === 1 ? '' : 's'}</Button>
          <div className="grid grid-cols-2 gap-2">
            <Button variant="secondary" onClick={() => onEdit(w)}><Pencil size={15} /> Editar</Button>
            <Button variant="secondary" onClick={() => onSnooze(w)}><AlarmClock size={15} /> Em 7 dias</Button>
          </div>
        </div>
      </div>
    </Sheet>
  );
}
