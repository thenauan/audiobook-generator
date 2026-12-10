// ===== Tela: explore-item (página de uma sugestão) =====
// No mesmo desenho da página de um livro (capa ao lado do título), como no Audiobook Player:
// - gratuito (Project Gutenberg ou LibriVox): "Baixar para o Estúdio" e "Abrir no site";
// - à venda (Apple Books): "Ver na Apple Books" e a busca do título nas outras lojas, cada uma com o ícone dela.
import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Download, ExternalLink, Loader2 } from 'lucide-react';
import { FaApple, FaAmazon, FaGooglePlay } from 'react-icons/fa';
import { SiAudible } from 'react-icons/si';
import { transicaoConteudo } from '../navigation/transitions';
import { useApp } from '../app/AppContext';
import { getGenericBookCover } from '../lib/covers';
import { itemDetails, storeLinks, useExploreOpen, capaComoDados } from '../studio/explore';
import { CoverPageTint, useCoverColor } from '../components/CoverPageTint';
import { SynopsisSection } from '../components/SynopsisSection';
import { exploreBadge, exploreBadgeIcon } from './ExploreScreen';

const primaryBtn = 'h-10 px-5 rounded-full bg-winblue/20 shadow-xl backdrop-blur-3xl hover:bg-winblue/30 text-winblue text-xs font-bold transition-all flex items-center gap-2 cursor-pointer disabled:opacity-60 [&_svg]:text-inherit';
const secondaryBtn = 'h-10 px-4 rounded-full bg-card/75 backdrop-blur-3xl shadow-xl hover:bg-[var(--hover-fill)] text-xs font-semibold text-[var(--text-main)] transition-all flex items-center gap-2 cursor-pointer [&_svg]:text-inherit';
const STORE_ICON: Record<string, React.ReactNode> = {
  'Apple Books': <FaApple size={14} />, Amazon: <FaAmazon size={14} />, 'Google Play': <FaGooglePlay size={13} />, Audible: <SiAudible size={15} />,
};
const tamanho = (b?: number) => !b ? '' : b >= 1e9 ? `${(b / 1e9).toFixed(1)} GB` : `${Math.max(1, Math.round(b / 1e6))} MB`;

export function ExploreItemScreen() {
  const item = useExploreOpen();
  const { addPathToStudio, showToast } = useApp();
  const [det, setDet] = useState<Awaited<ReturnType<typeof itemDetails>> | null>(null);
  const [baixando, setBaixando] = useState(false);
  const [capaFalhou, setCapaFalhou] = useState(false);
  // Fundo da página na cor da capa, como no Player
  const corCapa = useCoverColor(item?.cover, item?.title, item?.author);
  useEffect(() => {
    if (!item) return;
    setDet(null); setCapaFalhou(false);
    let vivo = true;
    itemDetails(item).then(d => vivo && setDet(d)).catch(() => vivo && setDet({}));
    return () => { vivo = false; };
  }, [item?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!item) return <div className="text-sm text-[var(--text-muted)]">Escolha uma sugestão em Explorar.</div>;

  const pago = item.source === 'apple';
  const capa = !item.cover || capaFalhou ? getGenericBookCover(item.title, item.author, undefined) : item.cover;
  const baixar = async () => {
    if (!det?.file) { window.open(item.url, '_blank'); return; }
    setBaixando(true);
    try {
      showToast(`Baixando "${item.title}"…`);
      const r = await fetch('/api/explore/download', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ url: det.file.url, filename: det.file.name }) });
      const d = await r.json();
      if (!r.ok || !d.path) throw new Error(d.error || 'falha no download');
      addPathToStudio(d.path, { title: item.title, author: item.author, cover: await capaComoDados(item.cover), year: item.year, description: det.description, action: item.kind === 'audiobook' ? 'convert-audio' : 'translate' });
      showToast(`"${item.title}" está no Estúdio. Escolha na primeira tag o que fazer com ele.`);
    } catch (e) {
      showToast(`Não foi possível baixar pelo app (${e instanceof Error ? e.message : e}). Abrindo a página do livro para baixar por lá.`);
      window.open(item.url, '_blank');
    } finally {
      setBaixando(false);
    }
  };
  // Dados em linha, separados por "•", como no Player
  const meta = [
    pago ? (item.kind === 'audiobook' ? 'Audiobook à venda' : 'E-book à venda') : item.kind === 'audiobook' ? 'Audiobook gratuito' : 'E-book gratuito',
    item.genre || item.subjects[0]?.split(' -- ')[0], det?.runtime, item.year, item.language && `Idioma: ${item.language}`,
    pago ? 'Apple Books' : item.kind === 'audiobook' ? 'LibriVox' : 'Project Gutenberg', tamanho(det?.file?.size),
  ].filter(Boolean) as string[];

  return (
    <CoverPageTint color={corCapa}>
    <motion.div key={`screen-explore-item-${item.id}`} variants={transicaoConteudo} initial="escondido" animate="visivel" exit="saindo" className="w-full flex flex-col gap-8 mt-4">
      <div className="flex flex-row items-center gap-8 w-full">
        {/* Capa com o selo (preço, "À venda" ou "Grátis"), o mesmo dos cards */}
        <div className="relative shrink-0">
          <img src={capa} alt={item.title} onError={() => setCapaFalhou(true)} className="w-[175px] h-[280px] rounded-3xl object-cover shadow-2xl shrink-0 bg-[var(--ios-fill)]" />
          <div className="absolute top-3 left-3 rtl:left-auto rtl:right-3 z-10 h-7 px-3 rounded-full bg-black/60 backdrop-blur-md flex items-center gap-1.5 shadow-lg text-white pointer-events-none text-xs font-bold">
            {pago ? <FaApple size={13} /> : exploreBadgeIcon(item, 13)}<span>{exploreBadge(item)}</span>
          </div>
        </div>
        <div className="flex flex-col justify-center space-y-4 flex-1 min-w-0">
          <div>
            <h1 className="text-4xl md:text-5xl font-semibold tracking-tight text-[var(--text-main)] [overflow-wrap:anywhere]">{item.title}</h1>
            {item.author && <h3 className="text-xl font-semibold text-[var(--text-muted)] mt-1">{item.author}</h3>}
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-medium text-[var(--text-muted)] tracking-wide mt-2">
              {meta.map((m, k) => (
                <React.Fragment key={k}>
                  {k > 0 && <span className="text-[var(--text-muted)]/60">•</span>}
                  <span>{m}</span>
                </React.Fragment>
              ))}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            {pago ? (
              storeLinks(item).map((l, k) => (
                <motion.button key={l.name} data-hover-grow onClick={() => window.open(l.url, '_blank')} className={k === 0 ? primaryBtn : secondaryBtn}>
                  {STORE_ICON[l.name]}<span>{k === 0 ? `Ver na ${l.name}` : l.name}</span>
                </motion.button>
              ))
            ) : (<>
              <motion.button data-hover-grow onClick={baixar} disabled={baixando || !det} className={primaryBtn}>
                {baixando || !det ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
                <span>{!det ? 'Procurando o arquivo…' : det.file ? 'Baixar para o Estúdio' : 'Abrir no site para baixar'}</span>
              </motion.button>
              <motion.button data-hover-grow onClick={() => window.open(item.url, '_blank')} className={secondaryBtn}>
                <ExternalLink size={14} /><span>Abrir no site</span>
              </motion.button>
            </>)}
          </div>
          {pago && <p className="text-xs text-[var(--text-muted)] max-w-md">A compra é feita na loja. Depois de baixar o arquivo, adicione ele ao Estúdio para converter.</p>}
        </div>
      </div>
      <SynopsisSection text={det?.description || item.description} title={item.title} color={corCapa} loading={!det} />
    </motion.div>
    </CoverPageTint>
  );
}

export default ExploreItemScreen;
