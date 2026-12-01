import { Check } from 'lucide-react';
import { ACTIVITY, GOALS } from '../lib/nutrition';
import { Field, Label, List, Row, Segmented, Stepper } from './ui';

const tick = (on) => (on ? <Check size={18} className="text-lime shrink-0" /> : <span className="w-[18px]" />);

export default function ProfileForm({ value: p, onChange }) {
  const set = (k) => (v) => onChange({ ...p, [k]: v });
  return (
    <div className="flex flex-col gap-5">
      <Field id="pf-name" label="Nome" value={p.name} onChange={(e) => set('name')(e.target.value)} />
      <div className="flex flex-col gap-1.5">
        <Label>Sexo</Label>
        <Segmented label="Sexo" value={p.sex} onChange={set('sex')} options={[['M', 'Masculino'], ['F', 'Feminino']]} />
      </div>
      <div className="grid grid-cols-3 gap-2">
        <Stepper id="pf-w" compact label="Peso kg" value={p.weight} step={0.5} onChange={set('weight')} />
        <Stepper id="pf-h" compact label="Altura cm" value={p.height} onChange={set('height')} />
        <Stepper id="pf-a" compact label="Idade" value={p.age} onChange={set('age')} />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label>Atividade</Label>
        <List>{ACTIVITY.map((a) => <Row key={a.id} title={a.label} detail={a.hint} chevron={false} onClick={() => set('activity')(a.id)} right={tick(p.activity === a.id)} />)}</List>
      </div>
      <div className="flex flex-col gap-1.5">
        <Label>Objetivo</Label>
        <List>{GOALS.map((g) => <Row key={g.id} title={g.label} chevron={false} onClick={() => set('goal')(g.id)} right={tick(p.goal === g.id)} />)}</List>
      </div>
    </div>
  );
}
