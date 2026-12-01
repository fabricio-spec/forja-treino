import { useState } from 'react';
import { Play, TriangleAlert } from 'lucide-react';
import { useStore } from '../lib/store';
import { Button, Card, Header, List, Row, Stat } from '../components/ui';
import InstallBanner from '../components/InstallBanner';
import ProfileSheet, { ProfileButton } from '../components/ProfileSheet';
import { periodStatus } from '../lib/periodization';
import { calcPlan } from '../lib/nutrition';
import { effectiveTargets } from '../components/CustomPlan';
import { fmtDate, fmtDuration, fmtKg, weekStart, DAY, exerciseCount } from '../lib/utils';
import { goTab } from '../lib/nav';

const WEEK_GOAL = 4;

/** Semanas seguidas (até a atual) com pelo menos um treino. */
function weekStreak(sessions, wk) {
  let n = 0;
  for (let i = 0; i < 52; i++) {
    const a = +wk - i * 7 * DAY, b = a + 7 * DAY;
    if (sessions.some((s) => { const t = +new Date(s.startedAt); return t >= a && t < b; })) n++;
    else if (i > 0) break;
  }
  return n;
}

export default function Home({ onEdit }) {
  const { workouts, sessions, snoozes, startWorkout, profile, diet } = useStore();
  const [profileOpen, setProfileOpen] = useState(false);

  const wk = weekStart(new Date());
  const thisWeek = sessions.filter((s) => new Date(s.startedAt) >= wk);
  const weekTons = (thisWeek.reduce((t, s) => t + s.volume, 0) / 1000).toFixed(1).replace('.', ',');
  const due = workouts.filter((w) => { const st = periodStatus(w, snoozes); return st.level === 'due' && !st.snoozed; });

  // Próximo treino = a ficha feita há mais tempo (ou nunca feita).
  const lastDone = (w) => { const s = sessions.find((x) => x.workoutId === w.id); return s ? +new Date(s.startedAt) : 0; };
  const next = [...workouts].sort((a, b) => lastDone(a) - lastDone(b))[0];
  const last = sessions[0];
  const plan = calcPlan(profile);
  const kcal = plan && effectiveTargets(diet, plan).kcal;

  return (
    <>
      <Header title="Início" back={false} right={<ProfileButton onClick={() => setProfileOpen(true)} />} />

      <div className="px-4 flex flex-col gap-4">
        <Card className="p-4 grid grid-cols-3 gap-3">
          <Stat value={`${thisWeek.length}/${WEEK_GOAL}`} label="Na semana" />
          <Stat value={`${weekTons} t`} label="Volume" />
          <Stat value={`${weekStreak(sessions, wk)} sem`} label="Sequência" />
        </Card>

        <InstallBanner />

        {!!due.length && (
          <List>
            {due.map((w) => <Row key={w.id} left={<TriangleAlert size={18} className="text-warn shrink-0" />} title={`Renovar ${w.name}`} onClick={() => goTab('treinos')} />)}
          </List>
        )}

        {next ? (
          <Card className="p-4 flex flex-col gap-4">
            <div>
              <div className="text-[13px] text-ink-400">{next.name}</div>
              <div className="text-xl font-semibold text-ink-100">{next.focus}</div>
              <div className="num text-[13px] text-ink-400 mt-0.5">
                {exerciseCount(next)} exercícios{lastDone(next) ? ` · último ${fmtDate(lastDone(next), { day: '2-digit', month: 'short' })}` : ''}
              </div>
            </div>
            <Button size="lg" onClick={() => startWorkout(next)}><Play size={18} fill="currentColor" /> Iniciar treino</Button>
          </Card>
        ) : (
          <Button size="lg" onClick={() => onEdit('new')}>Montar treino</Button>
        )}

        <List>
          {kcal && <Row title="Meta do dia" right={<span className="num text-ink-300">{kcal.toLocaleString('pt-BR')} kcal</span>} onClick={() => goTab('nutricao')} />}
          <Row title="Último treino" onClick={() => goTab('evolucao')}
            detail={last ? `${last.workoutName.split(' · ')[0]} · ${fmtDate(last.startedAt, { day: '2-digit', month: 'short' })} · ${fmtDuration(last.durationSec)} · ${fmtKg(last.volume)}` : 'Nenhum ainda'} />
        </List>
      </div>
      {profileOpen && <ProfileSheet open onClose={() => setProfileOpen(false)} />}
    </>
  );
}
