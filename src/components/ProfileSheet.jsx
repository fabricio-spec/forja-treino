import { useState } from 'react';
import { Check, Plus, RotateCcw, UserRound } from 'lucide-react';
import { useStore } from '../lib/store';
import { ACTIVE_PROFILE, listProfiles, createProfile, switchProfile, deleteProfile } from '../lib/storage';
import { Button, Confirm, Field, Label, List, Row, Sheet } from './ui';
import ProfileForm from './ProfileForm';
import BackupSection from './BackupSection';

export const initials = (name) => (name || '').trim().split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();

const Avatar = ({ name, active, size = 'w-9 h-9' }) => (
  <span className={`${size} shrink-0 rounded-full grid place-items-center text-sm font-semibold ${active ? 'bg-lime text-ink-950' : 'bg-ink-800 text-ink-300'}`}>{initials(name) || <UserRound size={17} />}</span>
);

/** Botão redondo com as iniciais, no cabeçalho do Início. */
export function ProfileButton({ onClick }) {
  const { profile } = useStore();
  return <button onClick={onClick} aria-label="Meu perfil"><Avatar name={profile.name} active size="w-10 h-10" /></button>;
}

export default function ProfileSheet({ open, onClose }) {
  const { profile, setProfile, resetAll } = useStore();
  const [draft, setDraft] = useState(profile);
  const [newName, setNewName] = useState('');
  const [adding, setAdding] = useState(false);
  const [confirm, setConfirm] = useState(null); // 'reset' | id do perfil a apagar
  const [saved, setSaved] = useState(false);
  const profiles = listProfiles();
  const dirty = JSON.stringify(draft) !== JSON.stringify(profile);

  const save = () => { setProfile({ ...draft, onboarded: true }); setSaved(true); setTimeout(() => setSaved(false), 1800); };

  return (
    <Sheet open={open} onClose={onClose} title="Meu perfil" full>
      <div className="flex flex-col gap-8">
        <section className="flex flex-col gap-4">
          <ProfileForm value={draft} onChange={setDraft} />
          <Button size="lg" onClick={save} disabled={!dirty && !saved}>{saved ? <><Check size={18} /> Salvo</> : 'Salvar'}</Button>
        </section>

        <section className="flex flex-col gap-2">
          <Label>Perfis</Label>
          <List>
            {profiles.map((p) => p.id === ACTIVE_PROFILE
              ? <Row key={p.id} left={<Avatar name={p.name} active />} title={p.name} chevron={false} right={<Check size={18} className="text-lime" />} />
              : <Row key={p.id} left={<Avatar name={p.name} />} title={p.name} right={<span className="flex gap-4 text-sm shrink-0">
                  <button aria-label={`Apagar perfil ${p.name}`} onClick={() => setConfirm(p.id)} className="text-danger">Apagar</button>
                  <button onClick={() => switchProfile(p.id)} className="text-lime font-medium">Entrar</button>
                </span>} />)}
            {!adding && <Row left={<span className="w-9 h-9 grid place-items-center text-lime"><Plus size={18} /></span>} title="Novo perfil" chevron={false} onClick={() => setAdding(true)} />}
          </List>
          {profiles.some((p) => p.id === confirm) && (
            <Confirm text={`Apagar ${profiles.find((p) => p.id === confirm).name} e todos os dados dele?`} label="Apagar" onCancel={() => setConfirm(null)} onConfirm={() => deleteProfile(confirm)} />
          )}
          {adding && (
            <form className="flex flex-col gap-2" onSubmit={(e) => { e.preventDefault(); switchProfile(createProfile(newName.trim())); }}>
              <Field id="new-profile" value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Nome" autoFocus />
              <div className="grid grid-cols-2 gap-2">
                <Button type="button" variant="secondary" onClick={() => setAdding(false)}>Cancelar</Button>
                <Button type="submit">Criar</Button>
              </div>
            </form>
          )}
        </section>

        <BackupSection />

        <section className="flex flex-col gap-2">
          <Button variant="secondary" onClick={() => { setProfile({ ...profile, onboarded: false }); location.reload(); }}><RotateCcw size={16} /> Refazer cadastro</Button>
          {confirm === 'reset'
            ? <Confirm text="Apagar fichas, histórico e dados deste perfil?" label="Apagar tudo" onCancel={() => setConfirm(null)} onConfirm={resetAll} />
            : <Button variant="plain" className="!text-danger" onClick={() => setConfirm('reset')}>Apagar dados deste perfil</Button>}
        </section>
      </div>
    </Sheet>
  );
}
