// ===== Tags do card no Estúdio =====
// A primeira tag escolhe o que fazer com o arquivo; as seguintes são as opções dessa ação. "Criar audiobook" usa as
// tags de sempre do card (voz, formato, gênero...), mostradas pelo próprio EbookCardItem.
import React from 'react';
import { motion } from 'motion/react';
import {
  Wand2, Languages, FileType2, PencilLine, AudioLines, Captions, BookText, Bot, Globe, FileAudio, BookOpen, Gauge, Library, Hash, Building2, Info,
} from 'lucide-react';
import type { ActiveSettingSelector, AppFile } from '../app/types';
import { audioFormatIcon } from '../app/audioFormatIcons';
import { SignalLow, SignalMedium, SignalHigh, FileText, Mic } from 'lucide-react';
import { useApp } from '../app/AppContext';
import { ACTIONS, AUDIO_OUT, EBOOK_FORMATS, NARRATABLE_EXT, SYNC_MODES, actionOf, actionsFor, diskPathFor, type StudioAction } from './studio';

const EBOOK_ACCEPT = '.epub,.pdf,.mobi,.azw,.azw3,.prc,.txt,.docx,.fb2,.rtf,.odt';
import { TARGET_LANGUAGES, targetName } from './targetLanguages';

const ACTION_ICONS: Record<StudioAction, React.ReactNode> = {
  'audiobook': <AudioLines size={14} className="shrink-0" />, 'translate': <Languages size={14} className="shrink-0" />,
  'convert-ebook': <FileType2 size={14} className="shrink-0" />, 'metadata': <PencilLine size={14} className="shrink-0" />,
  'convert-audio': <FileAudio size={14} className="shrink-0" />, 'sync': <Captions size={14} className="shrink-0" />,
  'ebook-from-audio': <BookText size={14} className="shrink-0" />,
};
export const actionIcon = (a: StudioAction, size = 12) => React.cloneElement(ACTION_ICONS[a] as React.ReactElement<any>, { size });

const QUALITY = [
  { value: 'voice', label: 'Voz', description: 'O mesmo som da voz, arquivos menores', icon: <Mic size={14} className="shrink-0" /> },
  { value: 'standard', label: 'Padrão', description: 'Arquivos médios', icon: <SignalLow size={14} className="shrink-0" /> },
  { value: 'high', label: 'Alta', description: 'Equilíbrio entre qualidade e tamanho', icon: <SignalMedium size={14} className="shrink-0" /> },
  { value: 'max', label: 'Máxima', description: 'Sem perdas audíveis', icon: <SignalHigh size={14} className="shrink-0" /> },
];
const SYNC_ICONS: Record<string, React.ReactNode> = {
  ambos: <Captions size={14} className="shrink-0" />, audio: <AudioLines size={14} className="shrink-0" />, texto: <FileText size={14} className="shrink-0" />,
};

interface Props {
  file: AppFile;
  onUpdateFile: (patch: Partial<AppFile>) => void;
  activeSettingSelector: ActiveSettingSelector | null;
  setActiveSettingSelector: (s: ActiveSettingSelector | null) => void;
}

const tagClass = 'group/tag h-8 px-3.5 rounded-full bg-black/5 dark:bg-white/10 hover:bg-neutral-200/80 dark:hover:bg-[var(--hover-fill)] text-[11px] font-semibold flex items-center gap-1.5 transition-all shrink-0 cursor-pointer';

function Tag({ id, icon, label, file, activeSettingSelector, open, title, accent }: {
  id: string; icon: React.ReactNode; label: string; file: AppFile; activeSettingSelector: ActiveSettingSelector | null;
  open: (el: HTMLElement) => void; title?: string; accent?: boolean;
}) {
  const aberto = activeSettingSelector?.id === `${id}-${file.id}`;
  return (
    <motion.button data-popup-trigger
      type="button"
      animate={aberto ? { scale: 1.22, opacity: 0, pointerEvents: 'none' } : { scale: 1, opacity: 1, pointerEvents: 'auto' }}
      transition={{ type: 'spring', stiffness: 500, damping: 30 }}
      onClick={(e) => { e.stopPropagation(); open(e.currentTarget); }}
      className={`${tagClass} ${accent ? '!bg-winblue/15 text-winblue' : 'text-[var(--text-main)]'}`}
      title={title}
    >
      <span className={`flex shrink-0 ${accent ? 'text-winblue' : 'text-[var(--text-main)]'}`}>{icon}</span>
      <span>{label}</span>
    </motion.button>
  );
}

export function StudioTags({ file, onUpdateFile, activeSettingSelector, setActiveSettingSelector }: Props) {
  const { files, trEngine, trProvider, trModel, showToast } = useApp();
  const action = actionOf(file);
  const o = file.studio || {};
  const set = (patch: Partial<NonNullable<AppFile['studio']>>) => onUpdateFile({ studio: { ...o, ...patch } });
  const sel = (id: string, el: HTMLElement, title: string, currentValue: any, options: any[], onSelect: (v: any) => void, extra: Partial<ActiveSettingSelector> = {}) =>
    setActiveSettingSelector({ id: `${id}-${file.id}`, triggerEl: el, title, currentValue, options, onSelect, captions: true, ...extra });
  const common = { file, activeSettingSelector };
  const narratable = file.kind !== 'audio' && NARRATABLE_EXT.test(file.filename || file.diskPath || '');
  const pairInput = React.useRef<HTMLInputElement>(null);
  // Texto sincronizado: sugere sozinho o e-book da mesma obra que estiver no Estúdio (dá para trocar na tag)
  const sugestao = action === 'sync' && !o.pairedId && !o.pairedPath ? suggestPair(file, files) : undefined;
  React.useEffect(() => { if (sugestao) set({ pairedId: sugestao }); }, [sugestao]); // eslint-disable-line react-hooks/exhaustive-deps

  const tags: React.ReactNode[] = [];
  // 1. O que fazer
  tags.push(
    <Tag key="action" id="action" {...common} accent icon={actionIcon(action)} label={ACTIONS[action].label} title="Escolher o que fazer com este arquivo"
      open={(el) => sel('action', el, 'O que fazer', action,
        actionsFor(file.kind || 'ebook', narratable || action === 'audiobook').map(a => ({ value: a, label: ACTIONS[a].label, description: ACTIONS[a].description, icon: ACTION_ICONS[a] })),
        (v: StudioAction) => {
          onUpdateFile({ action: v });
          if (v === 'audiobook' && !file.fileObj) showToast('Para narrar este e-book, carregue o arquivo de novo no Estúdio.');
          if (v === 'metadata') showToast('Toque no lápis do card para editar todos os metadados.');
        })} />,
  );

  if (action === 'translate') {
    const engine = o.engine || (trEngine === 'ask' ? undefined : trEngine);
    tags.push(
      <Tag key="target" id="target" {...common} icon={<Globe size={12} />} label={o.targetLang ? `Para: ${targetName(o.targetLang)}` : 'Escolher idioma'}
        open={(el) => sel('target', el, 'Traduzir para', o.targetLang || '',
          TARGET_LANGUAGES.map(l => ({ value: l.code, label: `${l.flag} ${l.name}`, icon: <Languages size={14} className="shrink-0" /> })), (v) => set({ targetLang: v, estimate: null }))} />,
      <Tag key="engine" id="engine" {...common} icon={engine === 'llm' ? <Bot size={12} /> : <Globe size={12} />}
        label={!engine ? 'Escolher como traduzir' : engine === 'llm' ? `IA: ${(o.model || trModel).split('/').pop()}` : 'Google grátis'}
        open={(el) => sel('engine', el, 'Como traduzir', engine, [
          { value: 'llm', label: 'Com IA', description: 'Alta qualidade; cobrado pelo provedor (chave em Ajustes › Tradução e IA)', icon: <Bot size={14} /> },
          { value: 'google', label: 'Google grátis', description: 'Qualidade média, sem custo e sem chave', icon: <Globe size={14} /> },
        ], (v) => set({ engine: v, provider: v === 'llm' ? (o.provider || trProvider) : o.provider, model: v === 'llm' ? (o.model || trModel) : o.model, estimate: null }))} />,
    );
  }
  if (action === 'translate' || action === 'convert-ebook' || action === 'ebook-from-audio') {
    const fmt = o.ebookFormat || 'epub';
    // Converter para o mesmo formato não faz sentido: o formato atual do e-book não aparece
    const atual = action === 'convert-ebook' ? ((file.filename || file.diskPath || '').split('.').pop() || '').toLowerCase() : '';
    const formatos = (action === 'ebook-from-audio' ? EBOOK_FORMATS.filter(f => !f.calibre) : EBOOK_FORMATS).filter(f => f.value !== atual);
    tags.push(
      <Tag key="efmt" id="efmt" {...common} icon={<BookOpen size={12} />} label={(EBOOK_FORMATS.find(f => f.value === fmt)?.label || fmt).split(' ')[0]}
        open={(el) => sel('efmt', el, 'Formato do e-book', fmt,
          formatos.map(f => ({ value: f.value, label: f.label, description: f.calibre ? 'Precisa do Calibre instalado' : undefined, icon: f.value === 'txt' ? <FileText size={14} className="shrink-0" /> : <BookOpen size={14} className="shrink-0" /> })), (v) => set({ ebookFormat: v }))} />,
    );
  }
  if (action === 'metadata') {
    const campo = (id: 'series' | 'publisher' | 'isbn', titulo: string, icon: React.ReactNode, rotulo: string) => (
      <Tag key={id} id={id} {...common} icon={icon} label={o[id] ? `${rotulo}: ${o[id]}` : `+ ${rotulo}`}
        open={(el) => sel(id, el, titulo, o[id] || '', [], (v) => set({ [id]: String(v || '').trim() } as any),
          { mode: 'input', initialInputValue: o[id] || '', inputPlaceholder: titulo })} />
    );
    tags.push(campo('series', 'Série', <Library size={12} />, 'Série'), campo('publisher', 'Editora', <Building2 size={12} />, 'Editora'), campo('isbn', 'ISBN', <Hash size={12} />, 'ISBN'));
  }
  if (action === 'convert-audio') {
    // O formato atual do áudio não aparece (converter para ele mesmo não muda nada)
    const extAtual = ((file.filename || file.diskPath || '').split('.').pop() || '').toLowerCase();
    const atualAudio = ({ m4b: 'm4b', m4a: 'm4b', mp4: 'm4b', mp3: 'single', opus: 'opus', ogg: 'opus', flac: 'flac', wav: 'wav' } as Record<string, string>)[extAtual];
    const opcoesAudio = AUDIO_OUT.filter(f => f.value !== atualAudio);
    const fmt = o.audioFormat && o.audioFormat !== atualAudio ? o.audioFormat : (opcoesAudio[0]?.value || 'm4b');
    const q = o.audioQuality || 'high';
    tags.push(
      <Tag key="afmt" id="afmt" {...common} icon={<FileAudio size={12} />} label={AUDIO_OUT.find(f => f.value === fmt)?.label || fmt}
        open={(el) => sel('afmt', el, 'Formato do áudio', fmt, opcoesAudio.map(f => ({ value: f.value, label: f.label, description: f.description, icon: audioFormatIcon(f.value as any, 14) })), (v) => set({ audioFormat: v }))} />,
      <Tag key="aq" id="aq" {...common} icon={<Gauge size={12} />} label={`Qualidade: ${QUALITY.find(x => x.value === q)?.label}`}
        open={(el) => sel('aq', el, 'Qualidade do áudio', q, QUALITY, (v) => set({ audioQuality: v }))} />,
    );
  }
  if (action === 'sync') {
    const modo = o.syncMode || 'ambos';
    tags.push(
      <Tag key="smode" id="smode" {...common} icon={<Wand2 size={12} />} label={SYNC_MODES.find(m => m.value === modo)?.label || modo}
        open={(el) => sel('smode', el, 'Como gerar o texto', modo, SYNC_MODES.map(m => ({ ...m, icon: SYNC_ICONS[m.value] })), (v) => set({ syncMode: v }))} />,
    );
    if (modo !== 'audio') {
      // O e-book da obra é carregado direto pela tag (fica com este card; a tag mostra só o nome dele)
      tags.push(
        <Tag key="pair" id="pair" {...common} icon={<BookOpen size={12} />} label={o.pairedName ? o.pairedName : '+ Carregar o e-book'}
          title="Carregar o e-book desta obra"
          open={() => pairInput.current?.click()} />,
        <input key="pair-input" ref={pairInput} type="file" className="hidden" accept={EBOOK_ACCEPT}
          onChange={async (e) => {
            const arq = e.target.files?.[0];
            e.target.value = '';
            if (!arq) return;
            try {
              const caminho = await diskPathFor(arq);
              set({ pairedPath: caminho, pairedName: arq.name.replace(/\.[^/.]+$/, ''), pairedId: undefined });
            } catch (err) { showToast(`Não foi possível carregar o e-book: ${err instanceof Error ? err.message : err}`); }
          }} />,
      );
    }
  }
  if (action === 'ebook-from-audio' || (action === 'sync' && (o.syncMode || 'ambos') === 'audio')) {
    tags.push(
      <span key="aviso" className="h-8 px-3.5 rounded-full bg-amber-500/12 text-amber-600 dark:text-amber-400 text-[11px] font-semibold flex items-center gap-1.5 shrink-0" title="A transcrição pela IA pode errar nomes, palavras parecidas e pontuação">
        <Info size={12} className="shrink-0" />
        <span>Pode conter erros</span>
      </span>,
    );
  }
  return <>{tags}</>;
}

/** Sugere o e-book da mesma obra para o texto sincronizado (mesmo título) */
export function suggestPair(audio: AppFile, all: AppFile[]): string | undefined {
  const norm = (s: string) => (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const t = norm(audio.title);
  return all.find(f => f.id !== audio.id && f.kind !== 'audio' && t && (norm(f.title) === t || norm(f.title).startsWith(t) || t.startsWith(norm(f.title))))?.id;
}
