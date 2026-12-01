import { useState } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';
import { useStore } from '../lib/store';
import { calcPlan, mealPlan, SUBSTITUTIONS, MACRO_COLORS } from '../lib/nutrition';
import { Button, Card, Header, Label, List, Row, Segmented } from '../components/ui';
import ProfileSheet from '../components/ProfileSheet';
import CustomPlan, { effectiveTargets } from '../components/CustomPlan';

const liters = (ml) => (ml / 1000).toFixed(1).replace('.', ',');

export default function Nutrition() {
  const { profile, diet, setDiet } = useStore();
  const [editing, setEditing] = useState(false);
  const plan = calcPlan(profile);
  if (!plan) return null;
  const custom = diet.mode === 'custom';
  const kcal = custom ? effectiveTargets(diet, plan).kcal : plan.kcal;

  return (
    <>
      <Header title="Nutrição" right={<Button size="sm" variant="secondary" onClick={() => setEditing(true)}>Perfil</Button>}>
        <div className="mt-2 flex items-baseline gap-2">
          <span className="num text-5xl font-semibold tracking-tight text-lime">{kcal.toLocaleString('pt-BR')}</span>
          <span className="text-ink-400">kcal/dia · {plan.goal.label}</span>
        </div>
      </Header>

      <div className="px-4 flex flex-col gap-4">
        <Segmented label="Tipo de plano" value={diet.mode} onChange={(m) => setDiet((d) => ({ ...d, mode: m }))} options={[['auto', 'Sugerido'], ['custom', 'Meu plano']]} />
        {custom ? <CustomPlan plan={plan} /> : <SuggestedPlan plan={plan} />}

        <List>
          <Row title="Água" right={<span className="num text-ink-300">{liters(plan.water)} L/dia</span>} />
        </List>

        <section className="flex flex-col gap-2">
          <Label>Substituições</Label>
          <List>
            {SUBSTITUTIONS.map((s) => (
              <li key={s.group} className="px-4 py-3">
                <div className="text-ink-100">{s.group}</div>
                <div className="text-[13px] text-ink-400 mt-0.5">{s.items.join(' · ')}</div>
              </li>
            ))}
          </List>
        </section>
        <p className="text-[13px] text-ink-500">Valores estimados. Ajuste com um nutricionista.</p>
      </div>

      {editing && <ProfileSheet open onClose={() => setEditing(false)} />}
    </>
  );
}

function SuggestedPlan({ plan }) {
  const macros = [
    { k: 'p', name: 'Proteínas', g: plan.protein, kcal: plan.protein * 4 },
    { k: 'c', name: 'Carboidratos', g: plan.carbs, kcal: plan.carbs * 4 },
    { k: 'f', name: 'Gorduras', g: plan.fat, kcal: plan.fat * 9 },
  ];
  return (
    <>
      <Card className="p-4 flex items-center gap-5">
        <div className="w-28 h-28 shrink-0">
          <ResponsiveContainer>
            <PieChart>
              <Pie data={macros} dataKey="kcal" innerRadius={38} outerRadius={54} paddingAngle={3} stroke="none" startAngle={90} endAngle={-270} isAnimationActive={false}>
                {macros.map((m) => <Cell key={m.k} fill={MACRO_COLORS[m.k]} />)}
              </Pie>
            </PieChart>
          </ResponsiveContainer>
        </div>
        <ul className="flex-1 min-w-0 flex flex-col gap-2.5">
          {macros.map((m) => (
            <li key={m.k} className="flex justify-between gap-2">
              <span className="flex items-center gap-2 text-ink-200"><i className="w-2 h-2 rounded-full" style={{ background: MACRO_COLORS[m.k] }} />{m.name}</span>
              <span className="num font-medium">{m.g} g</span>
            </li>
          ))}
        </ul>
      </Card>

      <section className="flex flex-col gap-2">
        <Label>Refeições</Label>
        <List>
          {mealPlan(plan).map((m) => (
            <li key={m.name} className="px-4 py-3">
              <div className="flex justify-between items-baseline gap-2">
                <span className="text-ink-100 font-medium"><span className="num text-ink-400 font-normal mr-2">{m.time}</span>{m.name}</span>
                <span className="num text-[13px] text-ink-400 shrink-0">{m.kcal} kcal</span>
              </div>
              <ul className="mt-1.5 flex flex-col gap-0.5">
                {m.items.map((it, i) => (
                  <li key={i} className="flex justify-between gap-3 text-sm"><span className="text-ink-300 truncate">{it.food}</span><span className="num text-ink-200 shrink-0">{it.text}</span></li>
                ))}
                {m.extra && <li className="text-sm text-ink-400">{m.extra}</li>}
              </ul>
            </li>
          ))}
        </List>
      </section>
    </>
  );
}
