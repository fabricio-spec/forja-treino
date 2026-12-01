import { useState } from 'react';
import { ChevronDown, Youtube } from 'lucide-react';
import { GROUPS } from '../lib/seed';
import { EQUIPMENT } from '../lib/exsearch';
import { demoFrames } from '../lib/demos';
import { motionGif } from '../lib/motion';
import { isValidMediaUrl } from '../lib/utils';

function PillSelect({ label, value, onChange, options, all }) {
  const on = value !== 'Todos';
  return (
    <label className={`relative h-9 pl-3 pr-8 rounded-lg inline-flex whitespace-nowrap items-center text-sm font-medium ${on ? 'bg-lime-soft text-lime' : 'bg-ink-850 text-ink-300'}`}>
      {on ? value : all}
      <ChevronDown size={15} className="absolute right-2.5 pointer-events-none" />
      <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} className="absolute inset-0 opacity-0 w-full">
        <option value="Todos">{all}: todos</option>
        {options.map((o) => <option key={o}>{o}</option>)}
      </select>
    </label>
  );
}

/** Filtros da biblioteca: grupo muscular e equipamento. */
export function Filters({ group, setGroup, equip, setEquip, className = '' }) {
  return (
    <div className={`flex gap-2 ${className}`}>
      <PillSelect label="Grupo muscular" value={group} onChange={setGroup} options={GROUPS} all="Grupo" />
      <PillSelect label="Equipamento" value={equip} onChange={setEquip} options={EQUIPMENT} all="Equipamento" />
    </div>
  );
}

/** Miniatura: quadro próprio do app, senão o GIF da ExerciseDB (carrega só quando aparece na tela). */
export function ExerciseThumb({ ex }) {
  const f = demoFrames(ex.id);
  const [failed, setFailed] = useState(false);
  const gif = !f && !failed && motionGif(ex.id);
  if (f || gif) return <img src={f ? f[0] : gif} alt="" loading="lazy" decoding="async" onError={() => setFailed(true)} className="w-12 h-10 shrink-0 rounded-lg object-cover bg-white" />;
  return <span className={`w-12 h-10 shrink-0 rounded-lg grid place-items-center ${isValidMediaUrl(ex.videoUrl) ? 'bg-lime-soft text-lime' : 'bg-ink-800 text-ink-500'}`}><Youtube size={18} /></span>;
}
