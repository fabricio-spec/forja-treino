import { useEffect, useState } from 'react';
import BottomNav from './components/BottomNav';
import Toast from './components/Toast';
import Home from './screens/Home';
import Workouts from './screens/Workouts';
import Library from './screens/Library';
import Nutrition from './screens/Nutrition';
import Progress from './screens/Progress';
import WorkoutEditor from './screens/WorkoutEditor';
import WorkoutSession from './screens/WorkoutSession';
import Onboarding from './screens/Onboarding';
import { useStore } from './lib/store';
import { periodStatus } from './lib/periodization';
import { registerTabHandler, goTab } from './lib/nav';

const TABS = ['inicio', 'treinos', 'biblioteca', 'nutricao', 'evolucao'];
const fromHash = () => (TABS.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'inicio');

export default function App() {
  const { profile, activeSession, workouts, snoozes, removeSampleWorkouts } = useStore();
  const [tab, setTab] = useState(fromHash);
  const [editing, setEditing] = useState(null); // id da ficha | 'new' | null
  const [seedExercise, setSeedExercise] = useState(null); // exercício inicial de uma ficha nova (vindo da Biblioteca)
  const [showOnboarding, setShowOnboarding] = useState(!profile.onboarded);

  useEffect(() => { registerTabHandler((t) => setTab(TABS.includes(t) ? t : 'inicio'), TABS); }, []);

  if (showOnboarding) return <><Toast /><Onboarding onDone={(choice) => {
    setShowOnboarding(false);
    if (choice === 'build') { removeSampleWorkouts(); goTab('treinos'); setEditing('new'); }
  }} /></>;
  if (activeSession) return <><Toast /><WorkoutSession /></>;

  const due = workouts.some((w) => { const s = periodStatus(w, snoozes); return s.level === 'due' && !s.snoozed; });
  const closeEditor = () => { setEditing(null); setSeedExercise(null); };

  return (
    <div className="min-h-full bg-ink-950 text-ink-100">
      <Toast />
      <main className="max-w-lg mx-auto pb-28">
        {tab === 'inicio' && <Home onEdit={setEditing} />}
        {tab === 'treinos' && <Workouts onEdit={setEditing} />}
        {tab === 'biblioteca' && <Library onNewWorkoutWith={(exId) => { setSeedExercise(exId); setEditing('new'); }} onEdit={setEditing} />}
        {tab === 'nutricao' && <Nutrition />}
        {tab === 'evolucao' && <Progress />}
      </main>
      <BottomNav tab={tab} onChange={goTab} badge={{ inicio: due, treinos: due }} />
      {editing && <WorkoutEditor id={editing} seedExercise={editing === 'new' ? seedExercise : null} onClose={closeEditor} />}
    </div>
  );
}
