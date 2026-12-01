import { useState } from 'react';
import { useStore } from '../lib/store';
import { Button, Header, List, Row } from '../components/ui';
import ProfileForm from '../components/ProfileForm';
import cover from '../assets/bg/onboarding.webp';

/** Cadastro inicial: capa → perfil → como começar ('build' = do zero, 'examples' = fichas de exemplo). */
export default function Onboarding({ onDone }) {
  const { profile, setProfile } = useStore();
  const [p, setP] = useState(profile);
  const [step, setStep] = useState(0);
  const finish = (save, choice) => { setProfile({ ...(save ? p : profile), onboarded: true }); onDone(choice); };

  if (step === 0) return (
    <div className="relative min-h-full bg-ink-950 flex flex-col justify-end">
      <img src={cover} alt="" aria-hidden="true" className="fixed inset-0 w-full h-full object-cover" />
      <div className="fixed inset-0 bg-gradient-to-b from-transparent via-ink-950/50 to-ink-950" />
      <div className="relative max-w-lg mx-auto w-full px-6 pb-10 flex flex-col gap-3">
        <h1 className="text-5xl font-bold tracking-tight text-ink-100 mb-5">Forja</h1>
        <Button size="lg" onClick={() => setStep(1)}>Começar</Button>
        <Button variant="plain" onClick={() => finish(false)}>Pular</Button>
      </div>
    </div>
  );

  return (
    <div className="min-h-full bg-ink-950">
      <div className="max-w-lg mx-auto pb-10">
        {step === 1 ? <>
          <Header title="Seu perfil" back={() => setStep(0)} />
          <div className="px-4 flex flex-col gap-6">
            <ProfileForm value={p} onChange={setP} />
            <Button size="lg" onClick={() => setStep(2)}>Continuar</Button>
          </div>
        </> : <>
          <Header title="Como quer começar?" back={() => setStep(1)} />
          <div className="px-4">
            <List>
              <Row title="Montar meu treino" onClick={() => finish(true, 'build')} />
              <Row title="Usar fichas de exemplo" onClick={() => finish(true, 'examples')} />
            </List>
          </div>
        </>}
      </div>
    </div>
  );
}
