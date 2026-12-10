// ===== Tela: settings-ai (Tradução e IA) =====
// Como os e-books são traduzidos: Google grátis ou IA (Claude, GPT, Gemini, DeepSeek, Mistral, OpenRouter, Ollama).
// As chaves ficam no cofre do sistema (Windows Credential Manager, Keychain do macOS...), nunca num arquivo de texto.
import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { MessageCircleQuestion, Bot, Globe, KeyRound, ChevronDown, Wallet, Languages, Check, Trash2, ExternalLink, Loader2, Captions, Pencil, X } from 'lucide-react';
import { transicaoConteudo } from '../navigation/transitions';
import { useApp } from '../app/AppContext';
import { studioTool, ensureComponent } from '../studio/studio';
import { TARGET_LANGUAGES, targetName } from '../studio/targetLanguages';

type Provedor = { name: string; needs_key: boolean; key_site?: string; models: { id: string; nome: string; recomendado?: boolean }[]; saved: boolean; masked: string };

const row = 'settings-list-row py-3 sm:py-3.5 px-4 sm:px-5 rounded-[32px] bg-card/60 backdrop-blur-xl transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4';
const pill = 'h-8 pl-3.5 pr-2.5 rounded-full bg-card/75 backdrop-blur-3xl shadow-sm text-[var(--text-main)] hover:bg-[var(--hover-fill)] flex items-center gap-1.5 text-xs font-semibold transition-all shrink-0 cursor-pointer';
const btn = 'h-8 px-4 rounded-full bg-card/75 backdrop-blur-3xl shadow-sm text-[var(--text-main)] hover:bg-[var(--hover-fill)] font-semibold text-xs transition-all flex items-center justify-center shrink-0 cursor-pointer gap-1.5 [&_svg]:text-inherit';

function Linha({ icon, titulo, sub, children }: { icon: React.ReactNode; titulo: string; sub: string; children: React.ReactNode }) {
  return (
    <div className={row}>
      <div className="flex items-center gap-4 min-w-0">
        <div className="w-10 h-10 rounded-full bg-winblue/10 text-winblue flex items-center justify-center shrink-0">{icon}</div>
        <div className="flex flex-col min-w-0">
          <span className="font-semibold text-base text-[var(--text-main)]">{titulo}</span>
          <span className="text-xs sm:text-sm text-[var(--text-muted)] mt-0.5">{sub}</span>
        </div>
      </div>
      <div className="flex items-center gap-2 shrink-0 self-start sm:self-center flex-wrap">{children}</div>
    </div>
  );
}

export function SettingsAIScreen() {
  const { trEngine, setTrEngine, trProvider, setTrProvider, trModel, setTrModel, trMaxCost, setTrMaxCost, trTarget, setTrTarget,
    activeSettingSelector, setActiveSettingSelector, showToast } = useApp();
  const [provs, setProvs] = useState<Record<string, Provedor> | null>(null);
  const [chave, setChave] = useState('');
  // Chave da API: "Editar" abre o campo; "Excluir" marca para apagar. "Salvar" só aparece quando há uma mudança
  const [editandoChave, setEditandoChave] = useState(false);
  const [apagarChave, setApagarChave] = useState(false);
  const cancelarChave = () => { setEditandoChave(false); setApagarChave(false); setChave(''); };
  useEffect(cancelarChave, [trProvider]);
  const [ocupado, setOcupado] = useState<'' | 'salvar' | 'testar' | 'instalar'>('');
  const [componentes, setComponentes] = useState<Record<string, { installed: boolean; mb: number }> | null>(null);
  const carregar = () => studioTool<any>('provedores').then(r => { if (r.ok) { const { ok, ...rest } = r; setProvs(rest as any); } }).catch(() => setProvs({}));
  useEffect(() => { void carregar(); studioTool<any>('componentes').then(r => r.ok && setComponentes(r)).catch(() => undefined); }, []);
  const prov = provs?.[trProvider];

  const seletor = (id: string, el: HTMLElement, title: string, currentValue: any, options: any[], onSelect: (v: any) => void) =>
    setActiveSettingSelector({ id, triggerEl: el, title, hideTitle: true, captions: true, currentValue, options, onSelect });
  const morph = (id: string) => activeSettingSelector?.id === id ? { scale: 1.22, opacity: 0, pointerEvents: 'none' as const } : { scale: 1, opacity: 1, pointerEvents: 'auto' as const };

  const salvar = async () => {
    if (apagarChave) { setOcupado('salvar'); await apagar(); setOcupado(''); cancelarChave(); return; }
    if (!chave.trim()) return;
    setOcupado('salvar');
    const r = await studioTool('salvar_chave', { provedor: trProvider, chave }).catch(() => ({ ok: false }));
    setOcupado('');
    cancelarChave();
    showToast(r.ok ? 'Chave guardada no cofre do sistema.' : 'Não foi possível guardar a chave no cofre do sistema.');
    void carregar();
  };
  const testar = async () => {
    setOcupado('testar');
    if (!(await ensureComponent('ia', (m) => showToast(m)))) { setOcupado(''); showToast('Não foi possível instalar a tradução por IA.'); return; }
    const r = await studioTool('testar', { provedor: trProvider, modelo: trModel }).catch((e) => ({ ok: false, error: String(e) }));
    setOcupado('');
    showToast(r.ok ? `Conexão com ${trModel.split('/').pop()} funcionando.` : `A IA não respondeu: ${(r as any).error || 'erro desconhecido'}`);
  };
  const apagar = async () => {
    await studioTool('apagar_chave', { provedor: trProvider }).catch(() => undefined);
    showToast('Chave apagada.');
    void carregar();
  };
  const instalarTranscricao = async () => {
    setOcupado('instalar');
    const ok = await ensureComponent('transcricao', (m) => showToast(m));
    setOcupado('');
    showToast(ok ? 'Transcrição por IA instalada.' : 'Não foi possível instalar a transcrição por IA.');
    studioTool<any>('componentes').then(r => r.ok && setComponentes(r)).catch(() => undefined);
  };

  return (
    <motion.div key="screen-settings-ai" variants={transicaoConteudo} initial="escondido" animate="visivel" exit="saindo" className="w-full flex flex-col">
      <div className="mb-12 max-md:mb-6">
        <h1 className="text-4xl md:text-5xl font-semibold text-[var(--text-main)] tracking-tight">Tradução e IA</h1>
      </div>

      <div className="space-y-2.5">
        <Linha icon={<Languages size={20} />} titulo="Traduzir para" sub="Idioma padrão dos e-books traduzidos (cada card pode usar outro)">
          <motion.button data-popup-trigger animate={morph('tr-target')} transition={{ type: 'spring', stiffness: 500, damping: 30 }} className={pill}
            onClick={(e) => { e.stopPropagation(); seletor('tr-target', e.currentTarget, 'Traduzir para', trTarget, [{ value: 'ask', label: 'Perguntar sempre', description: 'Escolha em cada arquivo, na tag do card', icon: <MessageCircleQuestion size={14} className="shrink-0" /> }, ...TARGET_LANGUAGES.map(l => ({ value: l.code, label: `${l.flag} ${l.name}`, icon: <Languages size={14} className="shrink-0" /> }))], setTrTarget); }}>
            <span>{trTarget === 'ask' ? 'Perguntar sempre' : targetName(trTarget)}</span><ChevronDown size={14} className="-mr-0.5 text-[var(--text-muted)]" />
          </motion.button>
        </Linha>

        <Linha icon={trEngine === 'llm' ? <Bot size={20} /> : <Globe size={20} />} titulo="Como traduzir" sub="IA: alta qualidade, cobrada pelo provedor. Google: qualidade média, grátis e sem chave">
          <motion.button data-popup-trigger animate={morph('tr-engine')} transition={{ type: 'spring', stiffness: 500, damping: 30 }} className={pill}
            onClick={(e) => { e.stopPropagation(); seletor('tr-engine', e.currentTarget, 'Como traduzir', trEngine, [
              { value: 'ask', label: 'Perguntar sempre', description: 'Escolha em cada arquivo, na tag do card', icon: <MessageCircleQuestion size={14} className="shrink-0" /> },
              { value: 'llm', label: 'Com IA', description: 'Alta qualidade; o provedor cobra por uso', icon: <Bot size={14} /> },
              { value: 'google', label: 'Google grátis', description: 'Qualidade média, sem custo', icon: <Globe size={14} /> },
            ], setTrEngine); }}>
            <span>{trEngine === 'ask' ? 'Perguntar sempre' : trEngine === 'llm' ? 'Com IA' : 'Google grátis'}</span><ChevronDown size={14} className="-mr-0.5 text-[var(--text-muted)]" />
          </motion.button>
        </Linha>

        {trEngine !== 'google' && (<>
          <Linha icon={<Bot size={20} />} titulo="Provedor e modelo" sub={prov ? `${prov.name}${prov.saved ? ` · chave ${prov.masked}` : prov.needs_key ? ' · sem chave' : ''}` : 'Carregando…'}>
            <motion.button data-popup-trigger animate={morph('tr-prov')} transition={{ type: 'spring', stiffness: 500, damping: 30 }} className={pill}
              onClick={(e) => { e.stopPropagation(); if (!provs) return; seletor('tr-prov', e.currentTarget, 'Provedor', trProvider,
                Object.entries(provs).map(([k, p]) => ({ value: k, label: p.name, description: p.saved ? `Chave ${p.masked}` : p.needs_key ? 'Precisa de uma chave' : 'Sem chave' })),
                (v) => { setTrProvider(v); const m = provs[v]?.models?.find(x => x.recomendado) || provs[v]?.models?.[0]; if (m) setTrModel(m.id); }); }}>
              <span>{prov?.name.split(' (')[0] || trProvider}</span><ChevronDown size={14} className="-mr-0.5 text-[var(--text-muted)]" />
            </motion.button>
            <motion.button data-popup-trigger animate={morph('tr-model')} transition={{ type: 'spring', stiffness: 500, damping: 30 }} className={pill}
              onClick={(e) => { e.stopPropagation(); seletor('tr-model', e.currentTarget, 'Modelo', trModel,
                (prov?.models || []).map(m => ({ value: m.id, label: m.nome, description: m.recomendado ? 'Recomendado: melhor custo-benefício para livros' : undefined })), setTrModel); }}>
              <span>{prov?.models.find(m => m.id === trModel)?.nome || trModel.split('/').pop()}</span><ChevronDown size={14} className="-mr-0.5 text-[var(--text-muted)]" />
            </motion.button>
          </Linha>

          {prov?.needs_key && (
            <Linha icon={<KeyRound size={20} />} titulo="Chave da API" sub="Guardada no cofre do sistema, nunca num arquivo de texto">
              {(!prov.saved || editandoChave) && !apagarChave && (
                <input type="password" value={chave} onChange={(e) => setChave(e.target.value)} autoFocus={editandoChave}
                  onKeyDown={(e) => { if (e.key === 'Enter') void salvar(); if (e.key === 'Escape') cancelarChave(); }}
                  placeholder={prov.saved ? `Nova chave (agora ${prov.masked})` : 'Cole a chave aqui'}
                  className="h-8 w-56 px-4 rounded-full bg-card/75 text-xs text-[var(--text-main)] placeholder:text-[var(--text-muted)] outline-none focus:bg-winblue/15 transition-all" />
              )}
              {apagarChave && <span className="text-xs font-semibold text-red-500 px-1">A chave será apagada ao salvar</span>}
              {/* Salvar: só com uma chave nova digitada ou com a exclusão marcada */}
              <AnimatePresence initial={false}>
                {(apagarChave || chave.trim() !== '') && (
                  <motion.button key="salvar-chave" data-hover-grow className={`${btn} !bg-winblue !text-white hover:!bg-winblue/90`} onClick={salvar} disabled={ocupado !== ''}
                    initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.6 }} transition={{ type: 'spring', stiffness: 500, damping: 30 }}>
                    {ocupado === 'salvar' ? <Loader2 size={13} className="animate-spin" /> : <Check size={13} />}<span>Salvar</span>
                  </motion.button>
                )}
              </AnimatePresence>
              {prov.saved && (editandoChave || apagarChave ? (
                <motion.button data-hover-grow className={btn} onClick={cancelarChave}><X size={13} /><span>Cancelar</span></motion.button>
              ) : (<>
                <motion.button data-hover-grow className={btn} onClick={() => setEditandoChave(true)}><Pencil size={13} /><span>Editar chave</span></motion.button>
                <motion.button data-hover-grow className={`${btn} !text-red-500 hover:!bg-red-500/20`} onClick={() => setApagarChave(true)}><Trash2 size={13} /><span>Excluir</span></motion.button>
              </>))}
              {prov.key_site && !apagarChave && (
                <motion.button data-hover-grow className={btn} onClick={() => window.open(prov.key_site, '_blank')}>
                  <span>Pegar uma chave</span><ExternalLink size={13} />
                </motion.button>
              )}
            </Linha>
          )}

          <Linha icon={<Check size={20} />} titulo="Testar a conexão" sub="Um pedido mínimo, para conferir a chave e o modelo">
            <motion.button className={btn} onClick={testar} disabled={ocupado !== ''}>
              {ocupado === 'testar' ? <Loader2 size={13} className="animate-spin" /> : <Check size={13} />}<span>Testar</span>
            </motion.button>
          </Linha>

          <Linha icon={<Wallet size={20} />} titulo="Limite de gasto por livro" sub="A tradução pausa ao chegar no limite; o que já foi traduzido fica guardado">
            <motion.button data-popup-trigger animate={morph('tr-cost')} transition={{ type: 'spring', stiffness: 500, damping: 30 }} className={pill}
              onClick={(e) => { e.stopPropagation(); seletor('tr-cost', e.currentTarget, 'Limite de gasto', trMaxCost,
                [1, 2, 5, 10, 20, 0].map(v => ({ value: v, label: v ? `US$ ${v}` : 'Sem limite' })), (v) => setTrMaxCost(Number(v))); }}>
              <span>{trMaxCost ? `US$ ${trMaxCost}` : 'Sem limite'}</span><ChevronDown size={14} className="-mr-0.5 text-[var(--text-muted)]" />
            </motion.button>
          </Linha>
        </>)}

        <Linha icon={<Captions size={20} />} titulo="Transcrição por IA" sub={componentes?.transcricao?.installed
          ? 'Instalada: texto sincronizado e e-book a partir do áudio, no seu computador (nada é enviado)'
          : `Usada no texto sincronizado de audiobooks e no e-book a partir do áudio (cerca de ${componentes?.transcricao?.mb || 200} MB)`}>
          {componentes && !componentes.transcricao?.installed && (
            <motion.button className={btn} onClick={instalarTranscricao} disabled={ocupado !== ''}>
              {ocupado === 'instalar' ? <Loader2 size={13} className="animate-spin" /> : null}<span>Instalar agora</span>
            </motion.button>
          )}
        </Linha>
      </div>
    </motion.div>
  );
}
