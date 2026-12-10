// ===== Tela: explore (Explorar) =====
// Como as sugestões online do Audiobook Player: e-books e audiobooks gratuitos (Project Gutenberg e LibriVox) e à
// venda (Apple Books), escolhidos pelos autores e gêneros da Biblioteca. O filtro fica no cabeçalho. Cada seção mostra
// uma linha; "Ver todos" abre a tela da seção com todos os itens. Um gratuito é baixado e entra no Estúdio; um à venda
// abre as lojas.
import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { BookOpen, Headphones, Download, ExternalLink, Loader2, ChevronRight } from 'lucide-react';
import { FaApple, FaAmazon, FaGooglePlay } from 'react-icons/fa';
import { SiAudible } from 'react-icons/si';
import { transicaoConteudo } from '../navigation/transitions';
import { useApp } from '../app/AppContext';
import { UniversalCard } from '../components/cards/UniversalCard';
import { AnchoredPopup } from '../components/AnchoredPopup';
import { MenuOptionItem } from '../components/Popovers';
import { applyFilters, exploreStore, filtersActive, itemDetails, loadSuggestions, storeLinks, useExploreFilters, type OnlineItem, type OnlineSection, capaComoDados } from '../studio/explore';

const STORE_ICON: Record<string, React.ReactNode> = { 'Apple Books': <FaApple size={14} />, Amazon: <FaAmazon size={14} />, 'Google Play': <FaGooglePlay size={13} />, Audible: <SiAudible size={15} /> };

/** Selo da capa, igual em todo lugar (cards e página do item): o preço, "À venda" ou "Grátis" */
export const exploreBadge = (item: OnlineItem) => item.price || (item.source === 'apple' ? 'À venda' : 'Grátis');
export const exploreBadgeIcon = (item: OnlineItem, size = 11) => item.kind === 'audiobook' ? <Headphones size={size} /> : <BookOpen size={size} />;

/** Grade de sugestões com o menu de cada card (baixar, ver no site, lojas) */
export function ExploreGrid({ items }: { items: OnlineItem[] }) {
  const { addPathToStudio, showToast, navigateTo } = useApp();
  const [aberto, setAberto] = useState<{ item: OnlineItem; anchor: HTMLElement } | null>(null);
  const [baixando, setBaixando] = useState('');

  const baixar = async (item: OnlineItem) => {
    setBaixando(item.id);
    try {
      let url = item.download;
      let nome = `${item.title.replace(/[\\/:*?"<>|]/g, '').slice(0, 80)}.epub`;
      if (item.archiveId) {
        const det = await itemDetails(item);
        if (!det.file) { showToast('Este item não tem um arquivo que o app consiga usar: abrindo a página para baixar por lá.'); window.open(item.url, '_blank'); return; }
        url = det.file.url; nome = det.file.name;
      }
      if (!url) throw new Error('arquivo indisponível');
      showToast(`Baixando "${item.title}"…`);
      const r = await fetch('/api/explore/download', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ url, filename: nome }) });
      const d = await r.json();
      if (!r.ok || !d.path) throw new Error(d.error || 'falha no download');
      setAberto(null);
      addPathToStudio(d.path, { title: item.title, author: item.author, cover: await capaComoDados(item.cover), year: item.year, action: item.kind === 'audiobook' ? 'convert-audio' : 'translate' });
      showToast(`"${item.title}" está no Estúdio. Escolha na primeira tag o que fazer com ele.`);
    } catch (e) {
      // O site pode recusar downloads automáticos: abre a página do livro para baixar por lá
      showToast(`Não foi possível baixar pelo app (${e instanceof Error ? e.message : e}). Abrindo a página do livro para baixar por lá.`);
      window.open(item.url, '_blank');
    } finally {
      setBaixando('');
    }
  };

  return (
    <>
      <div className="grid grid-cols-6 gap-4">
        {items.map(item => (
          <UniversalCard
            key={item.id}
            id={item.id}
            title={item.title}
            subtitle={item.author}
            image={item.cover}
            badgeText={exploreBadge(item)}
            badgeIcon={exploreBadgeIcon(item)}
            onClick={() => { exploreStore.setOpen(item); navigateTo('explore-item'); }}
            isMenuOpen={aberto?.item.id === item.id}
            onOptions={(anchor) => setAberto({ item, anchor })}
          />
        ))}
      </div>
      <AnimatePresence>
        {aberto && (
          <AnchoredPopup key="explore-item" anchor={aberto.anchor} width={300} estimatedHeight={aberto.item.source === 'apple' ? 260 : 200} onClose={() => setAberto(null)}>
            <div className="p-2 flex flex-col">
              <div className="px-3 pt-2 pb-1.5">
                <h4 className="text-sm font-bold text-[var(--text-main)]">{aberto.item.title}</h4>
                <p className="text-xs text-[var(--text-muted)] mt-0.5">{[aberto.item.author, aberto.item.year, aberto.item.price].filter(Boolean).join(' · ')}</p>
              </div>
              {aberto.item.source === 'apple' ? (
                storeLinks(aberto.item).map(l => (
                  <MenuOptionItem key={l.name} icon={STORE_ICON[l.name]} onClick={() => { window.open(l.url, '_blank'); setAberto(null); }}>
                    {`Comprar em ${l.name}`}
                  </MenuOptionItem>
                ))
              ) : (<>
                <MenuOptionItem icon={baixando === aberto.item.id ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />} onClick={() => { if (!baixando) void baixar(aberto.item); }}>
                  {baixando === aberto.item.id ? 'Baixando…' : 'Baixar para o Estúdio'}
                </MenuOptionItem>
                <MenuOptionItem icon={<ExternalLink size={14} />} onClick={() => { window.open(aberto.item.url, '_blank'); setAberto(null); }}>
                  Ver no site
                </MenuOptionItem>
              </>)}
            </div>
          </AnchoredPopup>
        )}
      </AnimatePresence>
    </>
  );
}

export function ExploreScreen() {
  const { history, interfaceLang, navigateTo } = useApp();
  const [secoes, setSecoes] = useState<OnlineSection[] | null>(() => exploreStore.getSections());
  const filtros = useExploreFilters();

  useEffect(() => {
    let vivo = true;
    const contar = (l: string[]) => [...l.reduce((m, x) => m.set(x, (m.get(x) || 0) + 1), new Map<string, number>()).entries()].sort((a, b) => b[1] - a[1]).map(([x]) => x);
    const mostrar = (s: OnlineSection[]) => {
      setSecoes(s);
      exploreStore.setSections(s);
    };
    loadSuggestions({
      authors: contar(history.map(h => h.author).filter(a => a && a !== 'Desconhecido')),
      genres: contar(history.flatMap(h => (h.genre || '').split(/,\s*/)).filter(Boolean)),
      uiLang: interfaceLang || 'pt-BR',
      owned: history.map(h => h.title),
    }, (parcial) => {
      // Cada busca que termina já aparece
      if (!vivo || parcial.length === 0) return;
      mostrar(parcial);
    }).then(s => {
      if (vivo) mostrar(s);
    }).catch(() => vivo && setSecoes(v => v || []));
    return () => { vivo = false; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Com filtros, uma lista só com tudo o que passa por eles
  const filtrados = useMemo(() => filtersActive(filtros) && secoes ? applyFilters(secoes.flatMap(s => s.items).filter((it, i, a) => a.findIndex(x => x.id === it.id) === i), filtros) : null, [filtros, secoes]);

  return (
    <motion.div key="screen-explore" variants={transicaoConteudo} initial="escondido" animate="visivel" exit="saindo" className="w-full flex flex-col">
      <h1 className="text-4xl md:text-5xl font-semibold tracking-tight text-[var(--text-main)] mb-12 max-md:mb-6">Explorar</h1>

      {!secoes ? (
        <div className="flex items-center gap-2.5 text-sm text-[var(--text-muted)] min-h-[30vh] justify-center"><Loader2 size={16} className="animate-spin" /><span>Buscando sugestões…</span></div>
      ) : secoes.length === 0 ? (
        <p className="text-sm text-[var(--text-muted)]">Sem conexão com os catálogos agora. Confira a internet e abra Explorar de novo.</p>
      ) : filtrados ? (
        filtrados.length ? <ExploreGrid items={filtrados} /> : <p className="text-sm text-[var(--text-muted)]">Nada com estes filtros.</p>
      ) : (
        <div className="space-y-12">
          {secoes.map(s => (
            <section key={s.id}>
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl font-bold text-[var(--text-main)]">{s.title}</h3>
                {/* Uma linha só; o resto fica na tela da seção */}
                {s.items.length > 6 && (
                  <motion.button data-hover-grow onClick={() => { exploreStore.setSection(s.id); navigateTo('explore-section'); }}
                    className="h-8 pl-3.5 pr-2.5 rounded-full bg-card/75 backdrop-blur-3xl shadow-sm text-[var(--text-main)] hover:bg-[var(--hover-fill)] flex items-center gap-1 text-xs font-semibold transition-all cursor-pointer shrink-0 ml-3 [&_svg]:text-inherit">
                    <span>Ver todos</span>
                    <ChevronRight size={15} className="-mr-0.5 rtl:rotate-180" />
                  </motion.button>
                )}
              </div>
              <ExploreGrid items={s.items.slice(0, 6)} />
            </section>
          ))}
        </div>
      )}
    </motion.div>
  );
}

export default ExploreScreen;
