import { useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { FOODS, FOOD_GROUPS, kcalOf } from '../lib/foods';
import { Button, Field, Label, List, Row, SearchField, Sheet, Stepper } from './ui';
import { uid } from '../lib/utils';
import { norm } from '../lib/exsearch';

export default function FoodPicker({ open, onClose, onPick, customFoods, onCreateFood }) {
  const [q, setQ] = useState('');
  const [group, setGroup] = useState('Todos');
  const [creating, setCreating] = useState(false);
  const [nf, setNf] = useState({ name: '', p: 0, c: 0, f: 0 });

  const all = useMemo(() => [
    ...customFoods.map((f) => ({ ...f, g: 'Meus alimentos' })),
    ...Object.entries(FOODS).map(([id, f]) => ({ id, ...f })),
  ], [customFoods]);
  const groups = ['Todos', ...(customFoods.length ? ['Meus alimentos'] : []), ...FOOD_GROUPS];
  const list = all.filter((f) => (group === 'Todos' || f.g === group) && (!q || norm(f.name).includes(norm(q))));

  const create = (e) => {
    e.preventDefault();
    if (nf.name.trim().length < 2) return;
    const food = { id: uid('food'), name: nf.name.trim(), p: Number(nf.p) || 0, c: Number(nf.c) || 0, f: Number(nf.f) || 0 };
    onCreateFood(food); onPick(food.id); onClose();
  };

  return (
    <Sheet open={open} onClose={onClose} title={creating ? 'Novo alimento' : 'Alimentos'} full>
      {creating ? (
        <form onSubmit={create} className="flex flex-col gap-3">
          <Field id="nf-name" label="Nome" value={nf.name} onChange={(e) => setNf({ ...nf, name: e.target.value })} placeholder="Crepioca" autoFocus />
          <Label>Por 100 g</Label>
          <div className="grid grid-cols-3 gap-2">
            <Stepper id="nf-p" label="Proteína" value={nf.p} step={1} onChange={(v) => setNf({ ...nf, p: v })} compact />
            <Stepper id="nf-c" label="Carbo" value={nf.c} step={1} onChange={(v) => setNf({ ...nf, c: v })} compact />
            <Stepper id="nf-f" label="Gordura" value={nf.f} step={1} onChange={(v) => setNf({ ...nf, f: v })} compact />
          </div>
          <p className="text-sm text-ink-400 num">{Math.round(kcalOf(Number(nf.p) || 0, Number(nf.c) || 0, Number(nf.f) || 0))} kcal</p>
          <div className="grid grid-cols-2 gap-2">
            <Button type="button" variant="secondary" onClick={() => setCreating(false)}>Cancelar</Button>
            <Button type="submit" disabled={nf.name.trim().length < 2}>Adicionar</Button>
          </div>
        </form>
      ) : (
        <div className="flex flex-col gap-3">
          <SearchField id="food-search" value={q} onChange={setQ} placeholder="Buscar alimento" />
          <div className="flex gap-1.5 overflow-x-auto scrollbar-none -mx-4 px-4">
            {groups.map((g) => (
              <button key={g} onClick={() => setGroup(g)} className={`shrink-0 h-8 px-3 rounded-lg text-sm font-medium ${group === g ? 'bg-lime-soft text-lime' : 'bg-ink-850 text-ink-300'}`}>{g}</button>
            ))}
          </div>
          <List>
            <Row title="Novo alimento" chevron={false} onClick={() => { setNf({ name: q, p: 0, c: 0, f: 0 }); setCreating(true); }} right={<Plus size={17} className="text-lime shrink-0" />} />
            {list.map((f) => (
              <Row key={f.id} title={f.name} detail={`${Math.round(kcalOf(f.p, f.c, f.f))} kcal/100 g · P ${f.p} · C ${f.c} · G ${f.f}`} chevron={false}
                onClick={() => { onPick(f.id); onClose(); }} right={<Plus size={17} className="text-ink-500 shrink-0" />} />
            ))}
          </List>
        </div>
      )}
    </Sheet>
  );
}
