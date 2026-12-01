import { useEffect, useRef, useState } from 'react';
import { Check, ChevronLeft, ChevronRight, Plus, PlayCircle, SkipForward } from 'lucide-react';
import { useStore } from '../lib/store';
import { BackButton, Button, Sheet, Stat, Stepper } from '../components/ui';
import YouTubeEmbed from '../components/YouTubeEmbed';
import DemoPlayer from '../components/DemoPlayer';
import { demoFrames } from '../lib/demos';
import { motionGif } from '../lib/motion';
import { fmtClock, fmtDuration, fmtKg, sessionVolume, circuitName } from '../lib/utils';
import { beep, vibrate, keepAwake, unlockAudio } from '../lib/audio';
import { useBackClose } from '../lib/nav';

function useNow(ms = 250) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), ms); return () => clearInterval(t); }, [ms]);
  return now;
}

export default function WorkoutSession() {
  const { activeSession: s, setActiveSession, setSessions, exById } = useStore();
  const now = useNow();
  const [video, setVideo] = useState(null);
  const [finishing, setFinishing] = useState(false);
  const [summary, setSummary] = useState(null);
  const [restDone, setRestDone] = useState(false);
  const firedRef = useRef(null);
  // Voltar (botão do app ou do Android) durante o treino pergunta se quer finalizar.
  useBackClose(!!s && !summary && !finishing && !video, () => setFinishing(true));

  const update = (fn) => setActiveSession((cur) => (cur ? fn(structuredClone(cur)) : cur));

  const step = s?.steps[s.idx];
  const entry = step ? s.entries[step.e] : null;
  const set = entry ? entry.sets[step.s] : null;
  const ex = entry ? exById(entry.exerciseId) : null;
  const elapsed = s ? (now - new Date(s.startedAt)) / 1000 : 0;
  const restLeft = s?.rest ? Math.max(0, (s.rest.endsAt - now) / 1000) : 0;
  const doneSets = s ? s.entries.reduce((t, e) => t + e.sets.filter((x) => x.done).length, 0) : 0;
  const totalSets = s ? s.steps.length : 0;
  const allDone = s && s.idx >= s.steps.length;

  // Fim do descanso → bipe + vibração (uma vez por descanso)
  useEffect(() => {
    if (!s?.rest) return;
    if (restLeft <= 0 && firedRef.current !== s.rest.endsAt) {
      firedRef.current = s.rest.endsAt;
      beep(); vibrate(); setRestDone(true);
      update((c) => ({ ...c, rest: null }));
      setTimeout(() => setRestDone(false), 2600);
    } else if (restLeft > 0 && restLeft <= 3.05 && Math.abs(restLeft - Math.round(restLeft)) < 0.13 && firedRef.current !== `${s.rest.endsAt}-${Math.round(restLeft)}`) {
      firedRef.current = `${s.rest.endsAt}-${Math.round(restLeft)}`;
      beep({ times: 1, freq: 660, dur: 0.08 });
    }
  }, [restLeft, s?.rest]);

  if (summary) return <Summary data={summary} onClose={() => { setSummary(null); setActiveSession(null); }} />;
  if (!s) return null;

  const completeSet = () => {
    unlockAudio();
    update((c) => {
      const st = c.steps[c.idx];
      c.entries[st.e].sets[st.s].done = true;
      // propaga carga/reps para as próximas séries do mesmo exercício
      const cur = c.entries[st.e].sets[st.s];
      c.entries[st.e].sets.forEach((x, i) => { if (i > st.s && !x.done) { x.load = cur.load; } });
      c.idx += 1;
      c.rest = st.rest > 0 && c.idx < c.steps.length ? { endsAt: Date.now() + st.rest * 1000, total: st.rest } : null;
      return c;
    });
  };
  const patchSet = (patch) => update((c) => { const st = c.steps[c.idx]; Object.assign(c.entries[st.e].sets[st.s], patch); return c; });
  const goto = (d) => update((c) => ({ ...c, idx: Math.max(0, Math.min(c.steps.length, c.idx + d)), rest: null }));
  const addRest = (sec) => update((c) => (c.rest ? { ...c, rest: { endsAt: c.rest.endsAt + sec * 1000, total: c.rest.total + sec } } : c));
  const skipRest = () => update((c) => ({ ...c, rest: null }));

  const finish = () => {
    const entries = s.entries.map(({ exerciseId, name, sets }) => ({ exerciseId, name, sets: sets.map(({ reps, load, done }) => ({ reps: Number(reps) || 0, load: Number(load) || 0, done })) })).filter((e) => e.sets.some((x) => x.done));
    const endedAt = new Date();
    const rec = { id: s.id, workoutId: s.workoutId, workoutName: s.workoutName, startedAt: s.startedAt, endedAt: endedAt.toISOString(), durationSec: Math.round(elapsed), volume: sessionVolume(entries), entries };
    if (entries.length) setSessions((all) => [rec, ...all]);
    keepAwake(false);
    setFinishing(false);
    setSummary({ ...rec, sets: doneSets, saved: entries.length > 0 });
  };
  const discard = () => { keepAwake(false); setActiveSession(null); };

  // Circuito atual (Bi-set / Tri-set / Série gigante): todos os exercícios do bloco
  const circuit = step?.kind === 'triset' ? s.entries.filter((e) => e.blockId === entry.blockId) : null;
  const hasDemo = !!(demoFrames(ex?.id) || motionGif(ex?.id));

  return (
    <div className="min-h-full bg-ink-950 text-ink-100">
      <div className="max-w-lg mx-auto flex flex-col px-4 pb-6 gap-4" style={{ paddingTop: 'calc(env(safe-area-inset-top, 0px) + 0.5rem)' }}>
        <div className="h-10 flex items-center justify-between">
          <BackButton onClick={() => setFinishing(true)} />
          <span className="num text-xl font-semibold text-lime">{fmtClock(elapsed)}</span>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex-1 h-1 rounded-full bg-ink-800 overflow-hidden"><div className="h-full bg-lime transition-all" style={{ width: `${(doneSets / totalSets) * 100}%` }} /></div>
          <span className="num text-[13px] text-ink-400">{doneSets}/{totalSets}</span>
        </div>

        {allDone ? (
          <div className="flex flex-col items-center gap-4 py-16">
            <h2 className="text-2xl font-semibold">Treino concluído</h2>
            <Button size="lg" className="w-full" onClick={finish}><Check size={18} /> Salvar treino</Button>
            <Button variant="plain" onClick={() => goto(-1)}><ChevronLeft size={16} /> Última série</Button>
          </div>
        ) : (
          <>
            <section className="rounded-2xl bg-ink-900 border border-ink-800 p-4 flex flex-col gap-4">
              <div className="text-[13px] text-ink-400">
                {circuit ? `${step.label || circuitName(circuit.length)} · rodada ${step.round + 1} de ${step.rounds}` : `Série ${step.s + 1} de ${entry.sets.length}`}
              </div>
              {circuit && (
                <ol className="flex flex-col gap-1 -mt-2">
                  {circuit.map((ce, k) => (
                    <li key={k} className={`text-sm ${k === step.pos ? 'text-lime font-medium' : ce.sets[step.round]?.done ? 'text-ink-500 line-through' : 'text-ink-300'}`}>{k + 1}. {ce.name}</li>
                  ))}
                </ol>
              )}

              <div className="flex items-start justify-between gap-3">
                <h2 className="text-[26px] leading-tight font-bold tracking-tight [text-wrap:balance]">{entry.name}</h2>
                <button onClick={() => setVideo(ex)} aria-label="Ver demonstração" className="relative w-16 h-14 shrink-0 rounded-xl overflow-hidden bg-ink-800 grid place-items-center text-lime">
                  {hasDemo ? <span className="absolute inset-0 bg-white"><DemoPlayer exerciseId={ex.id} title={entry.name} compact /></span> : <PlayCircle size={22} />}
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <Stepper id="cur-reps" label="Repetições" value={set.reps} onChange={(v) => patchSet({ reps: v })} min={0} />
                <Stepper id="cur-load" label="Carga kg" value={set.load} step={2.5} onChange={(v) => patchSet({ load: v })} />
              </div>

              <Button size="lg" className="h-14 text-lg" onClick={completeSet}><Check size={22} strokeWidth={3} /> Concluir série</Button>
            </section>

            <div className="flex justify-between">
              <Button variant="plain" size="sm" onClick={() => goto(-1)} disabled={s.idx === 0}><ChevronLeft size={16} /> Anterior</Button>
              <Button variant="plain" size="sm" onClick={() => goto(1)}>Pular <ChevronRight size={16} /></Button>
            </div>

            <div className="flex flex-wrap gap-1.5" aria-label={`Séries de ${entry.name}`}>
              {entry.sets.map((x, i) => (
                <span key={i} className={`num text-xs px-2 h-7 inline-flex items-center rounded-md ${x.done ? 'bg-lime-soft text-lime' : i === step.s ? 'bg-ink-800 text-ink-100' : 'bg-ink-900 text-ink-500'}`}>
                  {x.reps}×{x.load} kg
                </span>
              ))}
            </div>
          </>
        )}
      </div>

      {(s.rest || restDone) && (
        <RestOverlay left={restLeft} total={s.rest?.total ?? 1} done={restDone && !s.rest} nextName={entry?.name}
          onAdd={() => addRest(15)} onSkip={() => { skipRest(); setRestDone(false); }} />
      )}

      <Sheet open={!!video} onClose={() => setVideo(null)} title={video?.name ?? ''}>
        {video && <div className="flex flex-col gap-3"><YouTubeEmbed url={video.videoUrl} title={video.name} exerciseId={video.id} />{video.instructions && <p className="text-ink-300">{video.instructions}</p>}</div>}
      </Sheet>

      <Sheet open={finishing} onClose={() => setFinishing(false)} title="Finalizar treino?">
        <div className="flex flex-col gap-3">
          <p className="num text-ink-400 text-center">{doneSets} de {totalSets} séries · {fmtDuration(elapsed)}</p>
          <Button size="lg" onClick={finish}><Check size={18} /> Salvar no histórico</Button>
          <Button variant="secondary" onClick={() => setFinishing(false)}>Continuar treinando</Button>
          <Button variant="plain" className="!text-danger" onClick={discard}>Descartar treino</Button>
        </div>
      </Sheet>
    </div>
  );
}

function RestOverlay({ left, total, done, onAdd, onSkip, nextName }) {
  const R = 118, C = 2 * Math.PI * R;
  const frac = Math.max(0, Math.min(1, left / total));
  const safe = { paddingTop: 'env(safe-area-inset-top, 0px)', paddingBottom: 'env(safe-area-inset-bottom, 0px)' };
  if (done) return (
    <button onClick={onSkip} className="fixed inset-0 z-40 bg-lime text-ink-950 flex flex-col items-center justify-center gap-2 px-6 text-center" style={safe}>
      <span className="text-lg font-medium opacity-70">Próximo</span>
      <span className="text-4xl font-bold tracking-tight [text-wrap:balance]">{nextName}</span>
    </button>
  );
  return (
    <div className="fixed inset-0 z-40 bg-ink-950 flex flex-col items-center justify-center gap-8 px-6" role="timer" aria-live="polite" style={safe}>
      <div className="relative w-[268px] h-[268px] max-w-full">
        <svg viewBox="0 0 268 268" className="w-full h-full -rotate-90" aria-hidden="true">
          <circle cx="134" cy="134" r={R} fill="none" stroke="#161b21" strokeWidth="10" />
          <circle cx="134" cy="134" r={R} fill="none" stroke="#c6ff3d" strokeWidth="10" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - frac)} style={{ transition: 'stroke-dashoffset .25s linear' }} />
        </svg>
        <div className="absolute inset-0 grid place-items-center">
          <div className="text-center">
            <div className="text-ink-400">Descanso</div>
            <div className="num text-7xl font-semibold tracking-tight">{fmtClock(Math.ceil(left))}</div>
          </div>
        </div>
      </div>
      <div className="text-center text-ink-400">A seguir <div className="text-lg font-medium text-ink-100">{nextName}</div></div>
      <div className="grid grid-cols-2 gap-3 w-full max-w-sm">
        <Button size="lg" variant="secondary" className="h-14" onClick={onAdd}><Plus size={18} /> 15s</Button>
        <Button size="lg" className="h-14" onClick={onSkip}><SkipForward size={18} /> Pular</Button>
      </div>
    </div>
  );
}

function Summary({ data, onClose }) {
  return (
    <div className="min-h-full bg-ink-950 flex flex-col justify-center px-6 py-10">
      <div className="w-full max-w-sm mx-auto flex flex-col gap-8">
        <div>
          <h1 className="text-[32px] font-bold tracking-tight">{data.saved ? 'Treino salvo' : 'Nada registrado'}</h1>
          <p className="text-ink-400">{data.workoutName}</p>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <Stat value={fmtDuration(data.durationSec)} label="Duração" />
          <Stat value={data.sets} label="Séries" />
          <Stat value={fmtKg(data.volume)} label="Volume" />
        </div>
        <Button size="lg" onClick={onClose}>Concluir</Button>
      </div>
    </div>
  );
}
