import { useMemo, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, LineChart, Line, CartesianGrid } from 'recharts';
import { ChevronDown } from 'lucide-react';
import { useStore } from '../lib/store';
import { Button, Card, Confirm, Header, Label, List, Pill, Row, Segmented, Sheet, Stat } from '../components/ui';
import { fmtDate, fmtDuration, fmtKg, weekStart, DAY } from '../lib/utils';

const axis = { stroke: '#46525e', fontSize: 11, tickLine: false, axisLine: false };
const tip = { contentStyle: { background: '#11151a', border: '1px solid #2b343e', borderRadius: 10, color: '#eef2f5' }, labelStyle: { color: '#9aa6b2' }, cursor: { fill: '#ffffff08' } };

export default function Progress() {
  const { sessions, setSessions, clearSamples } = useStore();
  const [mode, setMode] = useState('semana');
  const [exId, setExId] = useState(null);
  const [open, setOpen] = useState(null);
  const [confirmClear, setConfirmClear] = useState(false);

  const volumeData = useMemo(() => {
    if (mode === 'semana') {
      const ws = weekStart(new Date());
      return Array.from({ length: 10 }, (_, i) => {
        const a = new Date(+ws - (9 - i) * 7 * DAY), b = new Date(+a + 7 * DAY);
        const v = sessions.filter((s) => new Date(s.startedAt) >= a && new Date(s.startedAt) < b).reduce((t, s) => t + s.volume, 0);
        return { label: fmtDate(a, { day: '2-digit', month: '2-digit' }), v: Math.round(v), current: i === 9 };
      });
    }
    const now = new Date();
    return Array.from({ length: 6 }, (_, i) => {
      const a = new Date(now.getFullYear(), now.getMonth() - (5 - i), 1), b = new Date(a.getFullYear(), a.getMonth() + 1, 1);
      const v = sessions.filter((s) => new Date(s.startedAt) >= a && new Date(s.startedAt) < b).reduce((t, s) => t + s.volume, 0);
      return { label: a.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', ''), v: Math.round(v), current: i === 5 };
    });
  }, [sessions, mode]);

  const exOptions = useMemo(() => {
    const m = new Map();
    sessions.forEach((s) => s.entries.forEach((e) => { if (e.sets.some((x) => x.done && x.load > 0)) m.set(e.exerciseId, e.name); }));
    return [...m.entries()];
  }, [sessions]);
  const selEx = exId ?? exOptions[0]?.[0];

  const loadData = useMemo(() => sessions.filter((s) => s.entries.some((e) => e.exerciseId === selEx))
    .sort((a, b) => new Date(a.startedAt) - new Date(b.startedAt))
    .map((s) => { const e = s.entries.find((x) => x.exerciseId === selEx); const done = e.sets.filter((x) => x.done);
      return { label: fmtDate(s.startedAt, { day: '2-digit', month: '2-digit' }), max: Math.max(0, ...done.map((x) => x.load)), e1rm: Math.round(Math.max(0, ...done.map((x) => x.load * (1 + x.reps / 30)))) }; }), [sessions, selEx]);

  const first = loadData[0]?.max ?? 0, last = loadData.at(-1)?.max ?? 0;
  const gain = first ? Math.round(((last - first) / first) * 100) : 0;
  const totalVol = sessions.reduce((t, s) => t + s.volume, 0);
  const totalTime = sessions.reduce((t, s) => t + s.durationSec, 0);
  const hasSamples = sessions.some((s) => s.sample);

  return (
    <>
      <Header title="Evolução" />

      <div className="px-4 flex flex-col gap-4">
        <Card className="p-4 grid grid-cols-3 gap-3">
          <Stat value={sessions.length} label="Treinos" />
          <Stat value={`${(totalVol / 1000).toFixed(1).replace('.', ',')} t`} label="Volume" />
          <Stat value={`${Math.round(totalTime / 3600)} h`} label="Tempo" />
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between gap-2 mb-3">
            <Label>Volume</Label>
            <Segmented label="Período" value={mode} onChange={setMode} options={[['semana', 'Semana'], ['mês', 'Mês']]} className="w-40" />
          </div>
          <div className="h-44 -ml-2">
            <ResponsiveContainer>
              <BarChart data={volumeData} margin={{ top: 8, right: 4, left: 0, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke="#161b21" />
                <XAxis dataKey="label" {...axis} interval={0} tick={{ fontSize: 10, fill: '#6b7886' }} />
                <YAxis {...axis} width={38} tick={{ fill: '#6b7886', fontSize: 10 }} tickFormatter={(v) => (v >= 1000 ? `${Math.round(v / 1000)}t` : v)} />
                <Tooltip {...tip} formatter={(v) => [fmtKg(v), 'Volume']} />
                <Bar dataKey="v" isAnimationActive={false} shape={(p) => <rect x={p.x} y={p.y} width={p.width} height={Math.max(0, p.height)} rx={4} fill={p.payload.current ? '#c6ff3d' : '#c6ff3d55'} />} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between gap-3 mb-3">
            <label className="relative min-w-0 flex-1">
              <select id="prog-ex" aria-label="Exercício" value={selEx ?? ''} onChange={(e) => setExId(e.target.value)} className="appearance-none w-full bg-transparent font-semibold text-ink-100 pr-6 outline-none truncate">
                {exOptions.map(([id, name]) => <option key={id} value={id} className="bg-ink-900">{name}</option>)}
              </select>
              <ChevronDown size={16} className="absolute right-0 top-1 text-ink-400 pointer-events-none" />
            </label>
            {loadData.length > 1 && <Pill tone={gain >= 0 ? 'lime' : 'warn'}>{gain >= 0 ? '+' : ''}{gain}%</Pill>}
          </div>
          {loadData.length ? (
            <div className="h-44 -ml-2">
              <ResponsiveContainer>
                <LineChart data={loadData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid vertical={false} stroke="#161b21" />
                  <XAxis dataKey="label" {...axis} tick={{ fontSize: 10, fill: '#6b7886' }} minTickGap={16} />
                  <YAxis {...axis} width={38} tick={{ fill: '#6b7886', fontSize: 10 }} domain={['dataMin - 5', 'dataMax + 5']} />
                  <Tooltip {...tip} formatter={(v, n) => [`${v} kg`, n === 'max' ? 'Carga máxima' : '1RM estimado']} />
                  <Line type="monotone" dataKey="e1rm" stroke="#2fb8ff" strokeWidth={1.5} strokeDasharray="4 4" dot={false} isAnimationActive={false} />
                  <Line type="monotone" dataKey="max" stroke="#c6ff3d" strokeWidth={2.5} dot={{ r: 3, fill: '#c6ff3d', strokeWidth: 0 }} activeDot={{ r: 5 }} isAnimationActive={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : <p className="text-ink-400 py-8 text-center">Sem dados de carga</p>}
          <div className="flex gap-4 text-[13px] text-ink-400 mt-2">
            <span className="flex items-center gap-1.5"><i className="w-3 h-0.5 bg-lime" /> Carga máxima</span>
            <span className="flex items-center gap-1.5"><i className="w-3 h-0.5 bg-volt" /> 1RM estimado</span>
          </div>
        </Card>

        <section className="flex flex-col gap-2">
          <Label>Histórico</Label>
          {sessions.length ? (
            <List>
              {sessions.map((s) => (
                <Row key={s.id} onClick={() => setOpen(s)} title={s.workoutName}
                  detail={`${fmtDate(s.startedAt, { day: '2-digit', month: 'short' })} · ${fmtDuration(s.durationSec)} · ${fmtKg(s.volume)}`}
                  right={s.sample && <Pill>Exemplo</Pill>} />
              ))}
            </List>
          ) : <p className="text-center text-ink-400 py-8">Nenhum treino ainda</p>}
          {hasSamples && (confirmClear
            ? <Confirm text="Remover os treinos de exemplo do histórico?" label="Remover" onCancel={() => setConfirmClear(false)} onConfirm={() => { clearSamples(); setConfirmClear(false); }} />
            : <Button variant="plain" size="sm" onClick={() => setConfirmClear(true)}>Limpar exemplos</Button>)}
        </section>
      </div>

      <Sheet open={!!open} onClose={() => setOpen(null)} title={open?.workoutName ?? ''}>
        {open && (
          <div className="flex flex-col gap-4">
            <p className="num text-ink-400 text-center">
              {fmtDate(open.startedAt)}, {new Date(open.startedAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })} · {fmtDuration(open.durationSec)} · {fmtKg(open.volume)}
            </p>
            <List>
              {open.entries.map((e, i) => (
                <li key={i} className="px-4 py-3">
                  <div className="text-ink-100">{e.name}</div>
                  <div className="num text-[13px] text-ink-400 mt-0.5">{e.sets.filter((x) => x.done).map((x) => `${x.reps}×${x.load} kg`).join(' · ')}</div>
                </li>
              ))}
            </List>
            <Button variant="plain" className="!text-danger" onClick={() => { setSessions((all) => all.filter((x) => x.id !== open.id)); setOpen(null); }}>Excluir do histórico</Button>
          </div>
        )}
      </Sheet>
    </>
  );
}
