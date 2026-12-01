import { ExternalLink, Search } from 'lucide-react';
import { youtubeId, ytSearchUrl, isMediaFile } from '../lib/utils';
import { refLink } from '../lib/seed';
import DemoPlayer from './DemoPlayer';
import { demoFrames } from '../lib/demos';
import { motionGif } from '../lib/motion';

const linkCls = 'inline-flex items-center gap-1 text-[13px] text-ink-400';
const Ext = ({ href, children }) => <a href={href} target="_blank" rel="noreferrer" className={linkCls}>{children} <ExternalLink size={12} /></a>;

/**
 * Demonstração de um exercício, nesta ordem:
 * 1. link do usuário (GIF/MP4 direto ou YouTube);
 * 2. animação embutida (DemoPlayer);
 * 3. atalhos de busca externos.
 */
export default function YouTubeEmbed({ url, title, exerciseId }) {
  const gymkee = refLink(exerciseId);
  if (isMediaFile(url)) {
    return (
      <div className="rounded-2xl overflow-hidden bg-white max-w-full">
        {/\.(mp4|webm)/i.test(url) ? <video src={url} autoPlay loop muted playsInline className="w-full max-h-[50dvh] object-contain" />
          : <img src={url} alt={`Demonstração: ${title}`} className="w-full max-h-[50dvh] object-contain" loading="lazy" />}
      </div>
    );
  }
  const id = youtubeId(url);
  if (!id && (motionGif(exerciseId) || demoFrames(exerciseId))) return <DemoPlayer exerciseId={exerciseId} title={title} />;
  if (!id) {
    return (
      <div className="rounded-2xl bg-ink-850 p-4 flex flex-col items-center gap-3">
        <a href={ytSearchUrl(title)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 h-10 px-4 rounded-xl bg-ink-800 text-ink-100"><Search size={16} /> Buscar no YouTube</a>
        <div className="flex gap-4">
          {gymkee && <Ext href={gymkee}>Gymkee</Ext>}
          <Ext href="https://www.gifdotreino.com/">Gif do Treino</Ext>
        </div>
      </div>
    );
  }
  const isShort = /shorts\//.test(url || '');
  return (
    <div className="flex flex-col gap-2">
      <div className={`relative w-full max-w-full overflow-hidden rounded-2xl bg-black ${isShort ? 'aspect-[9/16] max-h-[60dvh] mx-auto' : 'aspect-video'}`}>
        <iframe className="absolute inset-0 w-full h-full" src={`https://www.youtube-nocookie.com/embed/${id}?rel=0&modestbranding=1&playsinline=1`}
          title={`Vídeo: ${title}`} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen loading="lazy" />
      </div>
      <div className="flex justify-end gap-4">
        {gymkee && <Ext href={gymkee}>Gymkee</Ext>}
        <Ext href={`https://www.youtube.com/watch?v=${id}`}>YouTube</Ext>
      </div>
    </div>
  );
}
