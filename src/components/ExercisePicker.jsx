import { useEffect, useMemo, useState } from 'react';
import { Check, Plus } from 'lucide-react';
import { Button, List, Row, SearchField, Sheet } from './ui';
import { filterExercises, equipmentOf } from '../lib/exsearch';
import { ExerciseThumb, Filters } from './ExerciseFilters';

const PAGE = 40;

/** Busca na biblioteca. `selectedIds` ficam marcados; `footer` fica fixo embaixo. */
export default function ExercisePicker({ onClose, onPick, exercises, title, initialGroup, selectedIds = [], footer }) {
  const [q, setQ] = useState('');
  const [group, setGroup] = useState(initialGroup ?? 'Todos');
  const [equip, setEquip] = useState('Todos');
  const [limit, setLimit] = useState(PAGE);
  const list = useMemo(() => filterExercises(exercises, { q, group, equip }), [exercises, q, group, equip]);
  useEffect(() => setLimit(PAGE), [q, group, equip]);
  return (
    <Sheet open onClose={onClose} title={title} full>
      <div className="flex flex-col gap-3">
        <SearchField id="pick-search" value={q} onChange={setQ} />
        <Filters group={group} setGroup={setGroup} equip={equip} setEquip={setEquip} />
        {list.length ? (
          <List>
            {list.slice(0, limit).map((e) => {
              const on = selectedIds.includes(e.id);
              return <Row key={e.id} onClick={() => onPick(e.id)} selected={on} chevron={false} left={<ExerciseThumb ex={e} />} title={e.name} detail={`${e.group} · ${equipmentOf(e)}`}
                right={on ? <Check size={18} className="text-lime shrink-0" /> : <Plus size={18} className="text-ink-500 shrink-0" />} />;
            })}
          </List>
        ) : <p className="py-8 text-center text-ink-400">Nada encontrado</p>}
        {list.length > limit && <Button variant="secondary" onClick={() => setLimit((n) => n + 60)}>Mostrar mais</Button>}
        {footer && <div className="h-20" aria-hidden="true" />}
      </div>
      {footer && (
        <div className="absolute inset-x-0 bottom-0 bg-ink-900 border-t border-ink-800 px-4 pt-3 pb-3" style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 0.75rem)' }}>{footer}</div>
      )}
    </Sheet>
  );
}
