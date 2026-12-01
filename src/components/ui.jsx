// Componentes de interface compartilhados. Toda tela é montada só com eles + Tailwind.
import { useEffect } from 'react';
import { ChevronLeft, ChevronRight, Minus, Plus, Search } from 'lucide-react';
import { goBack, useBackClose } from '../lib/nav';

const BUTTON = {
  primary: 'bg-lime text-ink-950 font-semibold active:bg-lime-deep',
  secondary: 'bg-ink-800 text-ink-100 active:bg-ink-700',
  danger: 'bg-danger/15 text-danger',
  plain: 'text-ink-300 active:text-ink-100',
};
const SIZE = { sm: 'h-9 px-3.5 text-sm', md: 'h-11 px-4', lg: 'h-12 px-5 text-[17px]' };

export function Button({ variant = 'primary', size = 'md', className = '', ...rest }) {
  return <button className={`inline-flex items-center justify-center gap-2 rounded-xl transition disabled:opacity-40 ${BUTTON[variant]} ${SIZE[size]} ${className}`} {...rest} />;
}

export const Card = ({ className = '', ...rest }) => <div className={`rounded-2xl bg-ink-900 border border-ink-800 ${className}`} {...rest} />;

/** Título de seção. */
export const Label = ({ className = '', ...rest }) => <span className={`text-[13px] font-medium text-ink-400 ${className}`} {...rest} />;

export const Pill = ({ tone = 'neutral', className = '', ...rest }) => {
  const t = { neutral: 'bg-ink-800 text-ink-300', lime: 'bg-lime-soft text-lime', warn: 'bg-warn/15 text-warn' }[tone];
  return <span className={`inline-flex items-center gap-1 h-6 px-2 rounded-md text-xs font-medium ${t} ${className}`} {...rest} />;
};

const INPUT = 'h-11 rounded-xl bg-ink-850 border border-ink-700 px-3.5 text-ink-100 placeholder:text-ink-500 focus:border-lime outline-none';

export function Field({ label, id, className = '', ...rest }) {
  return (
    <label htmlFor={id} className={`flex flex-col gap-1.5 ${className}`}>
      {label && <Label>{label}</Label>}
      <input id={id} className={INPUT} {...rest} />
    </label>
  );
}

export function Select({ label, id, ...rest }) {
  return (
    <label htmlFor={id} className="flex flex-col gap-1.5">
      <Label>{label}</Label>
      <select id={id} className={INPUT} {...rest} />
    </label>
  );
}

export function SearchField({ id, value, onChange, placeholder = 'Buscar' }) {
  return (
    <label className="flex items-center gap-2 h-11 rounded-xl bg-ink-850 border border-ink-700 px-3.5 focus-within:border-lime">
      <Search size={17} className="text-ink-400" />
      <input id={id} type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder}
        className="flex-1 min-w-0 bg-transparent outline-none text-ink-100 placeholder:text-ink-500" />
    </label>
  );
}

/** Campo numérico com − / + grandes (fácil com uma mão). */
export function Stepper({ label, value, onChange, step = 1, min = 0, suffix, id, compact = false }) {
  const set = (n) => onChange(Math.max(min, Math.round(n * 100) / 100));
  const btn = `${compact ? 'w-8' : 'w-11'} shrink-0 h-full grid place-items-center active:bg-ink-700`;
  return (
    <div className="flex flex-col gap-1.5 min-w-0">
      {label && <Label>{label}</Label>}
      <div className="flex items-center h-11 rounded-xl bg-ink-850 border border-ink-700 overflow-hidden">
        <button type="button" aria-label={`Diminuir ${label ?? ''}`} onClick={() => set((Number(value) || 0) - step)} className={`${btn} text-ink-300`}><Minus size={16} /></button>
        <input id={id} inputMode="decimal" value={value} onChange={(e) => onChange(e.target.value.replace(',', '.'))} onBlur={(e) => set(Number(e.target.value) || 0)}
          className={`num flex-1 min-w-0 w-full bg-transparent text-center font-semibold ${compact ? 'text-lg' : 'text-xl'} text-ink-100 outline-none`} />
        {suffix && <span className="text-xs text-ink-400 -ml-1 mr-1">{suffix}</span>}
        <button type="button" aria-label={`Aumentar ${label ?? ''}`} onClick={() => set((Number(value) || 0) + step)} className={`${btn} text-lime`}><Plus size={16} /></button>
      </div>
    </div>
  );
}

/** Controle segmentado: options = [[valor, rótulo], ...]. */
export function Segmented({ value, onChange, options, label, className = '' }) {
  return (
    <div role="tablist" aria-label={label} className={`grid grid-flow-col auto-cols-fr rounded-xl bg-ink-850 p-1 ${className}`}>
      {options.map(([v, l]) => (
        <button key={v} role="tab" aria-selected={value === v} onClick={() => onChange(v)}
          className={`h-8 rounded-lg text-sm font-medium transition ${value === v ? 'bg-ink-700 text-ink-100' : 'text-ink-400'}`}>{l}</button>
      ))}
    </div>
  );
}

/** Lista agrupada no estilo Ajustes do iOS. */
export const List = ({ className = '', ...rest }) => <ul className={`rounded-2xl bg-ink-900 border border-ink-800 divide-y divide-ink-800 overflow-hidden ${className}`} {...rest} />;

/** Linha de lista: [left] título / detalhe [right]. Sem onClick vira só leitura. */
export function Row({ left, title, detail, right, onClick, selected = false, chevron = !!onClick }) {
  const body = (
    <>
      {left}
      <span className="min-w-0 flex-1">
        <span className="block text-ink-100 truncate">{title}</span>
        {detail && <span className="num block text-[13px] text-ink-400 truncate">{detail}</span>}
      </span>
      {right}
      {chevron && <ChevronRight size={17} className="text-ink-500 shrink-0" />}
    </>
  );
  const cls = `w-full min-h-[52px] flex items-center gap-3 px-4 py-2.5 text-left ${selected ? 'bg-lime-soft' : ''}`;
  return <li>{onClick ? <button type="button" onClick={onClick} className={`${cls} active:bg-ink-850`}>{body}</button> : <div className={cls}>{body}</div>}</li>;
}

/** Número grande + legenda curta. */
export const Stat = ({ value, label }) => (
  <div className="min-w-0">
    <div className="num text-2xl font-semibold text-ink-100 truncate">{value}</div>
    <div className="text-[13px] text-ink-400">{label}</div>
  </div>
);

/** Confirmação inline para ações destrutivas. */
export function Confirm({ text, label, onConfirm, onCancel }) {
  return (
    <div className="rounded-2xl border border-danger/40 bg-danger/10 p-3 flex flex-col gap-2.5">
      {text && <p className="text-sm text-ink-200">{text}</p>}
      <div className="grid grid-cols-2 gap-2">
        <Button variant="secondary" onClick={onCancel}>Cancelar</Button>
        <Button variant="danger" onClick={onConfirm}>{label}</Button>
      </div>
    </div>
  );
}

export const BackButton = ({ onClick = goBack }) => (
  <button onClick={onClick} className="h-10 -ml-2 pr-2 inline-flex items-center text-[17px] text-lime"><ChevronLeft size={24} /> Voltar</button>
);

/** Cabeçalho de tela: Voltar (true = histórico, função = ação própria, false = sem), título grande e ação à direita. */
export function Header({ title, back = true, right, children }) {
  return (
    <header className="px-4 pb-3" style={{ paddingTop: 'calc(env(safe-area-inset-top, 0px) + 0.5rem)' }}>
      <div className="h-10 flex items-center">{back && <BackButton onClick={back === true ? undefined : back} />}</div>
      <div className="flex items-center justify-between gap-3">
        <h1 className="min-w-0 text-[32px] leading-tight font-bold tracking-tight text-ink-100 [text-wrap:balance]">{title}</h1>
        {right}
      </div>
      {children}
    </header>
  );
}

export function Sheet({ open, onClose, title, children, full = false }) {
  useBackClose(open, onClose);
  useEffect(() => {
    if (!open) return;
    const k = (e) => e.key === 'Escape' && onClose?.();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center" role="dialog" aria-modal="true" aria-label={title}>
      <button aria-label="Fechar" tabIndex={-1} className="absolute inset-0 bg-black/70" onClick={onClose} />
      <div className={`rise relative w-full max-w-lg bg-ink-900 border-t border-ink-800 rounded-t-2xl flex flex-col ${full ? 'h-[94dvh]' : 'max-h-[88dvh]'}`}
        style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}>
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 px-4 h-14 shrink-0">
          <span><BackButton onClick={onClose} /></span>
          <h2 className="font-semibold text-ink-100 truncate max-w-[60vw]">{title}</h2>
        </div>
        <div className="overflow-y-auto px-4 pb-6 flex-1">{children}</div>
      </div>
    </div>
  );
}
