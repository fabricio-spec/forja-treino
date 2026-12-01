import { useRef, useState } from 'react';
import { Download, Upload } from 'lucide-react';
import { exportBackup, readBackupFile, restoreBackup, summarize } from '../lib/backup';
import { toast } from '../lib/toast';
import { Button, Confirm, Label } from './ui';

/** Exportar / importar um arquivo .json com todos os perfis deste aparelho. */
export default function BackupSection() {
  const input = useRef(null);
  const [pending, setPending] = useState(null); // backup lido, aguardando confirmação
  const [error, setError] = useState('');

  const doExport = async () => {
    const r = await exportBackup();
    if (r === 'downloaded') toast('Backup baixado');
    if (r === 'shared') toast('Backup compartilhado');
  };
  const onFile = async (e) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    setError('');
    try { setPending(await readBackupFile(f)); } catch (err) { setError(err.message); }
  };
  const describe = (b) => {
    const when = new Date(b.exportedAt).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
    const profiles = summarize(b).map((p) => `${p.name} (${p.workouts} fichas, ${p.sessions} treinos)`).join(', ');
    return `Substituir todos os dados deste aparelho pelo backup de ${when}? ${profiles}.`;
  };

  return (
    <section className="flex flex-col gap-2">
      <Label>Backup</Label>
      <div className="grid grid-cols-2 gap-2">
        <Button variant="secondary" onClick={doExport}><Download size={16} /> Exportar</Button>
        <Button variant="secondary" onClick={() => input.current?.click()}><Upload size={16} /> Importar</Button>
      </div>
      <input ref={input} type="file" accept="application/json,.json" className="hidden" onChange={onFile} aria-label="Escolher arquivo de backup" />
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      {pending && <Confirm text={describe(pending)} label="Substituir" onCancel={() => setPending(null)} onConfirm={() => restoreBackup(pending)} />}
    </section>
  );
}
