// ===== Filtro do Explorar (botão do cabeçalho, como no Audiobook Player) =====
// Tipo, gratuito ou à venda, gênero, idioma, preço, ano e ordem. O pop-up nasce do botão; mostra quantos itens ficam
// com os filtros, e "Limpar" e "Aplicar".
import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ListFilter, X, Check } from 'lucide-react';
import { AnchoredPopup } from './AnchoredPopup';
import { applyFilters, exploreStore, filtersActive, itemGenre, useExploreFilters, useExploreItems, type OnlineFilterState } from '../studio/explore';

const chip = (on: boolean) => `h-8 px-3.5 rounded-full text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${on ? 'bg-winblue/20 text-winblue' : 'bg-card/75 text-[var(--text-main)] hover:bg-[var(--hover-fill)]'}`;
const numInput = 'h-9 w-full min-w-0 px-3.5 rounded-full bg-card/75 text-[var(--text-main)] text-xs font-semibold placeholder:text-[var(--text-muted)] focus:outline-none focus:bg-winblue/15';

export function ExploreFilterButton() {
  const f = useExploreFilters();
  const items = useExploreItems();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const [draft, setDraft] = useState<OnlineFilterState>(f);
  const genres = [...new Set(items.map(itemGenre).filter(Boolean))].sort().slice(0, 24);
  const languages = [...new Set(items.map(i => i.language).filter(Boolean) as string[])].sort();
  const hasPaid = items.some(i => i.source === 'apple');
  const hasFree = items.some(i => i.source !== 'apple');
  const hasAudio = items.some(i => i.kind === 'audiobook');
  const hasEbook = items.some(i => i.kind === 'ebook');
  const hasYear = items.some(i => i.year);
  const toggle = (list: string[], v: string) => list.includes(v) ? list.filter(x => x !== v) : [...list, v];
  const num = (v: string) => (v.trim() === '' || Number.isNaN(Number(v)) ? undefined : Number(v));
  const count = applyFilters(items, draft).length;
  const close = () => setAnchor(null);

  const range = (label: string, min: number | undefined, max: number | undefined, set: (a?: number, b?: number) => void) => (
    <div>
      <span className="text-xs text-[var(--text-muted)] font-medium block mb-1.5 px-1">{label}</span>
      <div className="flex items-center gap-2">
        <input inputMode="decimal" className={numInput} placeholder="Mín." value={min ?? ''} onChange={e => set(num(e.target.value), max)} />
        <span className="text-[var(--text-muted)] text-xs">–</span>
        <input inputMode="decimal" className={numInput} placeholder="Máx." value={max ?? ''} onChange={e => set(min, num(e.target.value))} />
      </div>
    </div>
  );
  const group = (label: string, children: React.ReactNode) => (
    <div>
      <span className="text-xs text-[var(--text-muted)] font-medium block mb-1.5 px-1">{label}</span>
      <div className="flex flex-wrap gap-1.5">{children}</div>
    </div>
  );

  return (
    <>
      <motion.button data-popup-trigger
        onClick={(e) => { e.stopPropagation(); window.dispatchEvent(new Event('close-all-popups')); setDraft(f); setAnchor(e.currentTarget); }}
        title="Filtrar" aria-label="Filtrar"
        animate={anchor ? { scale: 1.22, opacity: 0, pointerEvents: 'none' } : { scale: 1, opacity: 1, pointerEvents: 'auto' }}
        className={`w-9 h-9 flex items-center justify-center rounded-full shadow-xl backdrop-blur-3xl transition-all cursor-pointer [&_svg]:text-inherit ${filtersActive(f) ? 'bg-winblue/20 text-winblue hover:bg-winblue/30' : 'bg-card/75 text-[var(--text-main)] hover:bg-[var(--hover-fill)]'}`}
      >
        <ListFilter size={15} />
      </motion.button>
      <AnimatePresence>
        {anchor && (
          <AnchoredPopup key="explore-filters" anchor={anchor} width={340} estimatedHeight={520} align="right" onClose={close}>
            <div className="flex flex-col max-h-[min(70vh,620px)]">
              <div className="shrink-0 px-5 pt-4 pb-3"><span className="text-sm font-bold text-[var(--text-main)]">Filtrar</span></div>
              <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar px-4 py-1">
                <div className="flex flex-col gap-4 text-left rtl:text-right">
                  {hasAudio && hasEbook && group('Tipo', (['all', 'audiobook', 'ebook'] as const).map(k => (
                    <button key={k} className={chip(draft.kind === k)} onClick={() => setDraft({ ...draft, kind: k })}>{k === 'all' ? 'Todos' : k === 'audiobook' ? 'Audiobooks' : 'E-books'}</button>
                  )))}
                  {hasPaid && hasFree && group('Preço', (['all', 'free', 'paid'] as const).map(k => (
                    <button key={k} className={chip(draft.pay === k)} onClick={() => setDraft({ ...draft, pay: k })}>{k === 'all' ? 'Todos' : k === 'free' ? 'Gratuitos' : 'À venda'}</button>
                  )))}
                  {genres.length > 1 && group('Gêneros', genres.map(g => (
                    <button key={g} className={chip(draft.genres.includes(g))} onClick={() => setDraft({ ...draft, genres: toggle(draft.genres, g) })}>{g}</button>
                  )))}
                  {languages.length > 1 && group('Idioma', languages.map(l => (
                    <button key={l} className={chip(draft.languages.includes(l))} onClick={() => setDraft({ ...draft, languages: toggle(draft.languages, l) })}>{l}</button>
                  )))}
                  {hasPaid && range('Preço', draft.priceMin, draft.priceMax, (a, b) => setDraft({ ...draft, priceMin: a, priceMax: b }))}
                  {hasYear && range('Ano', draft.yearMin, draft.yearMax, (a, b) => setDraft({ ...draft, yearMin: a, yearMax: b }))}
                  {group('Ordenar', ([...(['affinity', 'recent', 'title'] as const), ...(hasPaid ? (['price'] as const) : [])]).map(k => (
                    <button key={k} className={chip(draft.sort === k)} onClick={() => setDraft({ ...draft, sort: k })}>
                      {k === 'affinity' ? 'Para você' : k === 'recent' ? 'Mais recentes' : k === 'title' ? 'Título' : 'Preço'}
                    </button>
                  )))}
                </div>
              </div>
              <div className="shrink-0 px-4 pt-3 pb-4">
                <div className="flex items-center gap-2.5">
                  <span className="flex-1 min-w-0 px-1 text-xs text-[var(--text-muted)] text-left rtl:text-right">{count === 1 ? '1 resultado' : `${count} resultados`}</span>
                  <motion.button data-hover-grow onClick={() => { exploreStore.reset(); close(); }} className="h-8 px-4 text-xs rounded-full bg-card/75 shadow-sm text-[var(--text-main)] font-semibold flex items-center gap-1.5 cursor-pointer">
                    <X size={13} /><span>Limpar</span>
                  </motion.button>
                  <motion.button data-hover-grow onClick={() => { exploreStore.setFilters(draft); close(); }} className="h-8 px-4 text-xs rounded-full bg-winblue/20 shadow-md text-winblue font-semibold flex items-center gap-1.5 cursor-pointer">
                    <Check size={13} /><span>Aplicar</span>
                  </motion.button>
                </div>
              </div>
            </div>
          </AnchoredPopup>
        )}
      </AnimatePresence>
    </>
  );
}
