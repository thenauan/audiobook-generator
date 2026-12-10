// ===== Tela: explore-section ("Ver todos" de uma seção de Explorar) =====
// Como as sub-páginas "Ver todos" do Audiobook Player: o título da seção e todos os itens dela, na ordem e com os
// filtros do botão de filtro do cabeçalho.
import React, { useMemo } from 'react';
import { motion } from 'motion/react';
import { transicaoConteudo } from '../navigation/transitions';
import { applyFilters, useExploreFilters, useExploreSection } from '../studio/explore';
import { ExploreGrid } from './ExploreScreen';

export function ExploreSectionScreen() {
  const secao = useExploreSection();
  const filtros = useExploreFilters();
  const itens = useMemo(() => secao ? applyFilters(secao.items, filtros) : [], [secao, filtros]);
  if (!secao) return <div className="text-sm text-[var(--text-muted)]">Escolha uma seção em Explorar.</div>;
  return (
    <motion.div key={`screen-explore-section-${secao.id}`} variants={transicaoConteudo} initial="escondido" animate="visivel" exit="saindo" className="w-full flex flex-col">
      <h1 className="text-4xl md:text-5xl font-semibold tracking-tight text-[var(--text-main)] mb-12 max-md:mb-6">{secao.title}</h1>
      {itens.length ? <ExploreGrid items={itens} /> : <p className="text-sm text-[var(--text-muted)]">Nada com estes filtros.</p>}
    </motion.div>
  );
}

export default ExploreSectionScreen;
