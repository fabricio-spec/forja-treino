import { Dumbbell, House, LibraryBig, Salad, TrendingUp } from 'lucide-react';

export const TABS = [
  { id: 'inicio', label: 'Início', icon: House },
  { id: 'treinos', label: 'Treinos', icon: Dumbbell },
  { id: 'biblioteca', label: 'Biblioteca', icon: LibraryBig },
  { id: 'nutricao', label: 'Nutrição', icon: Salad },
  { id: 'evolucao', label: 'Evolução', icon: TrendingUp },
];

export default function BottomNav({ tab, onChange, badge }) {
  return (
    <nav className="fixed bottom-0 inset-x-0 z-40 bg-ink-950/90 backdrop-blur-xl border-t border-ink-850"
      style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }} aria-label="Navegação principal">
      <ul className="max-w-lg mx-auto grid grid-cols-5">
        {TABS.map(({ id, label, icon: Icon }) => {
          const on = tab === id;
          return (
            <li key={id}>
              <button onClick={() => onChange(id)} aria-current={on ? 'page' : undefined}
                className={`w-full h-14 flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${on ? 'text-lime' : 'text-ink-400'}`}>
                <span className="relative">
                  <Icon size={22} strokeWidth={on ? 2.2 : 1.8} />
                  {badge?.[id] ? <span className="absolute -top-0.5 -right-1 w-2 h-2 rounded-full bg-warn" /> : null}
                </span>
                {label}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
