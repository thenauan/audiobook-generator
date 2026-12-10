// ===== BookStudio: o que dá para fazer com cada arquivo =====
// Um arquivo solto no Estúdio vira um card. A primeira tag do card é a ação, e as outras tags mudam conforme a ação
// (e o tipo de arquivo). "Criar audiobook" usa a conversão de sempre; as outras ações rodam os motores do pacote
// bookstudio/ no servidor (/api/studio/jobs), que mandam o progresso aos poucos.
import type { AppFile } from '../app/types';

export type StudioKind = 'ebook' | 'audio';
export type StudioAction = 'audiobook' | 'translate' | 'convert-ebook' | 'metadata' | 'convert-audio' | 'sync' | 'ebook-from-audio';

/** E-books que a narração lê (o resto só converte, traduz ou edita, com o Calibre) */
export const NARRATABLE_EXT = /\.(epub|pdf|mobi|azw|azw3|prc|txt)$/i;
export const EBOOK_EXT = /\.(epub|pdf|mobi|azw|azw3|prc|txt|docx|fb2|rtf|odt)$/i;
export const AUDIO_EXT = /\.(m4b|m4a|mp4|mp3|opus|ogg|flac|wav)$/i;
export const ACCEPTED_EXT = /\.(epub|pdf|mobi|azw|azw3|prc|txt|docx|fb2|rtf|odt|m4b|m4a|mp4|mp3|opus|ogg|flac|wav)$/i;
export const ACCEPT_ATTR = '.epub,.pdf,.mobi,.azw,.azw3,.prc,.txt,.docx,.fb2,.rtf,.odt,.m4b,.m4a,.mp4,.mp3,.opus,.ogg,.flac,.wav';

export const kindOf = (name: string): StudioKind | null => AUDIO_EXT.test(name) ? 'audio' : EBOOK_EXT.test(name) ? 'ebook' : null;

export interface ActionInfo { label: string; description: string; kind: StudioKind }
export const ACTIONS: Record<StudioAction, ActionInfo> = {
  'audiobook': { label: 'Criar audiobook', description: 'Narra o e-book com uma voz neural, com capítulos e capa', kind: 'ebook' },
  'translate': { label: 'Traduzir e-book', description: 'Traduz mantendo capítulos, títulos e formatação', kind: 'ebook' },
  'convert-ebook': { label: 'Converter formato', description: 'EPUB, PDF, TXT e, com o Calibre, MOBI, AZW3, DOCX…', kind: 'ebook' },
  'metadata': { label: 'Editar metadados', description: 'Título, autor, série, editora, ano, ISBN e sinopse', kind: 'ebook' },
  'convert-audio': { label: 'Converter formato', description: 'M4B, MP3, Opus, FLAC, WAV ou um MP3 por capítulo', kind: 'audio' },
  'sync': { label: 'Gerar texto sincronizado', description: 'Para ler junto com a narração no player', kind: 'audio' },
  'ebook-from-audio': { label: 'Gerar e-book', description: 'A IA transcreve o áudio: um capítulo por capítulo do áudio', kind: 'audio' },
};
export const actionsFor = (kind: StudioKind, narratable = true): StudioAction[] => kind === 'audio'
  ? ['convert-audio', 'sync', 'ebook-from-audio']
  : (narratable ? ['audiobook', 'translate', 'convert-ebook', 'metadata'] : ['translate', 'convert-ebook', 'metadata']);
export const defaultAction = (kind: StudioKind, narratable = true): StudioAction => kind === 'audio' ? 'convert-audio' : narratable ? 'audiobook' : 'convert-ebook';
export const actionOf = (f: AppFile): StudioAction => f.action || 'audiobook';

// Formatos de saída
export const EBOOK_FORMATS: { value: string; label: string; calibre?: boolean }[] = [
  { value: 'epub', label: 'EPUB' }, { value: 'pdf', label: 'PDF' }, { value: 'txt', label: 'TXT' },
  { value: 'azw3', label: 'AZW3 (Kindle)', calibre: true }, { value: 'mobi', label: 'MOBI (Kindle antigo)', calibre: true },
  { value: 'docx', label: 'DOCX (Word)', calibre: true }, { value: 'fb2', label: 'FB2', calibre: true },
  { value: 'rtf', label: 'RTF', calibre: true }, { value: 'odt', label: 'ODT', calibre: true },
];
export const AUDIO_OUT: { value: string; label: string; ext: string; description: string }[] = [
  { value: 'm4b', label: 'Audiobook .m4b', ext: '.m4b', description: 'Capítulos e capa, ideal para apps de audiobook' },
  { value: 'single', label: 'Arquivo único .mp3', ext: '.mp3', description: 'Compatível com qualquer player' },
  { value: 'opus', label: 'Arquivo único .opus', ext: '.opus', description: 'Melhor qualidade por tamanho' },
  { value: 'flac', label: 'Arquivo único .flac', ext: '.flac', description: 'Sem perda de qualidade (arquivo maior)' },
  { value: 'wav', label: 'Arquivo único .wav', ext: '.wav', description: 'Sem compressão, para edição' },
  { value: 'multiple', label: 'Um .mp3 por capítulo', ext: '', description: 'Faixas separadas numa pasta' },
];
export const SYNC_MODES: { value: 'ambos' | 'audio' | 'texto'; label: string; description: string }[] = [
  { value: 'ambos', label: 'Áudio e e-book', description: 'O mais preciso: o texto do livro alinhado à fala, palavra por palavra' },
  { value: 'audio', label: 'Só o áudio', description: 'A IA transcreve o que é falado; pode errar nomes, palavras parecidas e pontuação' },
  { value: 'texto', label: 'Só o texto', description: 'Aproximado e sem IA: as frases do livro distribuídas por capítulo' },
];

// Avisos de precisão: a transcrição pela IA pode errar
export const TRANSCRIPTION_WARNING = 'A transcrição pela IA pode errar nomes, palavras parecidas e pontuação. Revise o resultado.';

// ---------- Servidor ----------
async function json<T>(url: string, body?: unknown): Promise<T> {
  const res = await fetch(url, body === undefined ? undefined : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok && !(data && typeof data === 'object' && 'ok' in data)) throw new Error((data as any)?.error || `HTTP ${res.status}`);
  return data as T;
}

/** Caminho do arquivo no disco: no app de computador vem direto do arquivo (sem copiar); no navegador, o arquivo é enviado */
export async function diskPathFor(file: File): Promise<string> {
  const direto = (window as any).electron?.pathForFile?.(file);
  if (direto) return direto;
  const form = new FormData();
  form.append('file', file);
  form.append('filename', file.name);
  const res = await fetch('/api/studio/upload', { method: 'POST', body: form });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.path) throw new Error(data.error || 'não foi possível enviar o arquivo');
  return data.path;
}

export const studioTool = <T = any>(acao: string, dados?: unknown) => json<T & { ok: boolean; error?: string; module?: string }>('/api/studio/tool', { acao, dados });
export const workFolder = (base: string, title: string, author: string) =>
  json<{ path: string }>('/api/studio/work-folder', { base, title, author }).then(r => r.path);

export type StudioEvent = { type: string; [k: string]: any };
export const startJob = (motor: 'ebook' | 'audio' | 'sync', pedido: unknown) => json<{ id: string }>('/api/studio/jobs', { motor, pedido }).then(r => r.id);
export const stopJob = (id: string) => json('/api/studio/jobs/' + id + '/stop', {}).catch(() => undefined);
export const installComponent = (componente: 'transcricao' | 'ia' | 'ebooks') => json<{ id: string }>('/api/studio/install', { componente }).then(r => r.id);

/** Acompanha um trabalho até terminar. `onEvent` recebe cada evento; devolve o evento final (done ou error). */
export async function followJob(id: string, onEvent: (ev: StudioEvent) => void, signal?: { stopped: boolean }): Promise<StudioEvent> {
  let from = 0;
  for (;;) {
    if (signal?.stopped) return { type: 'stopped' };
    const r = await fetch(`/api/studio/jobs/${id}?from=${from}`).then(x => x.json()).catch(() => null);
    if (!r) { await new Promise(ok => setTimeout(ok, 1000)); continue; }
    if (r.lost) return { type: 'error', error: 'O trabalho foi interrompido (o app foi reiniciado).', lost: true };
    for (const ev of r.events) onEvent(ev);
    from = r.next;
    const fim = [...r.events].reverse().find((e: StudioEvent) => e.type === 'done' || e.type === 'error');
    if (fim) return fim;
    if (r.status === 'stopped') return { type: 'stopped' };
    if (r.status !== 'running') return { type: 'error', error: 'O trabalho terminou sem resultado.' };
    await new Promise(ok => setTimeout(ok, 500));
  }
}

/** Instala um componente opcional (transcrição, IA) mostrando o andamento; true se instalou */
export async function ensureComponent(componente: 'transcricao' | 'ia' | 'ebooks', onStage: (msg: string) => void): Promise<boolean> {
  const st = await studioTool<Record<string, { installed: boolean; mb: number }>>('componentes').catch(() => null);
  if (st && (st as any)[componente]?.installed) return true;
  const nomes = { transcricao: 'a transcrição por IA', ia: 'a tradução por IA', ebooks: 'as ferramentas de e-book' };
  onStage(`Instalando ${nomes[componente]} (só na primeira vez)…`);
  const id = await installComponent(componente);
  const fim = await followJob(id, () => undefined);
  return fim.type === 'done' || fim.type !== 'error';
}

// Textos das etapas dos motores (códigos estáveis)
export const STAGE_TEXT: Record<string, string> = {
  eb_reading: 'Lendo o e-book', eb_glossary: 'Montando o glossário de nomes', eb_translating: 'Traduzindo',
  eb_saving: 'Gravando o arquivo', eb_saving_metadata: 'Gravando os metadados',
  ca_reading: 'Lendo o audiobook', ca_splitting: 'Separando os capítulos', ca_encoding: 'Montando o novo formato',
  sy_loading_model: 'Carregando a IA de transcrição', sy_transcribing: 'Transcrevendo o áudio', sy_aligning: 'Alinhando o texto à fala',
  sy_estimating: 'Distribuindo o texto pelos capítulos', sy_saving: 'Salvando o texto sincronizado', sy_writing_ebook: 'Gravando o e-book',
};

const ERROR_TEXT: Record<string, string> = {
  no_api_key: 'Falta a chave da IA escolhida. Cole a chave em Ajustes › Tradução por IA.',
  budget: 'O limite de gasto deste livro foi atingido. O que já foi traduzido ficou guardado: aumente o limite em Ajustes › Tradução por IA e converta de novo.',
  missing_whisper: 'Falta instalar a transcrição por IA.',
};
export const errorText = (ev: StudioEvent) => (ev.code && ERROR_TEXT[ev.code]) || ev.error || 'Falha desconhecida.';

/** Extensão de saída de cada ação */
export function outputName(f: AppFile): string {
  const base = (f.title || 'livro').replace(/[\\/:*?"<>|]/g, '').trim().slice(0, 100) || 'livro';
  const a = actionOf(f);
  if (a === 'translate') return `${base} (${f.studio?.targetLang || 'pt-BR'}).${f.studio?.ebookFormat || 'epub'}`;
  if (a === 'convert-ebook') {
    const atual = (f.filename || f.diskPath || '').split('.').pop()?.toLowerCase();
    const fmt = f.studio?.ebookFormat && f.studio.ebookFormat !== atual ? f.studio.ebookFormat : (atual === 'epub' ? 'pdf' : 'epub');
    return `${base}.${fmt}`;
  }
  if (a === 'metadata') return `${base} (editado).${(f.filename || '').split('.').pop() || 'epub'}`;
  if (a === 'ebook-from-audio') return `${base}.${f.studio?.ebookFormat || 'epub'}`;
  if (a === 'convert-audio') {
    const fmt = AUDIO_OUT.find(x => x.value === audioTarget(f));
    return fmt?.value === 'multiple' ? base : `${base}${fmt?.ext || '.m4b'}`;
  }
  return base;
}

// ---------- Estimativas (Informações de conversão) ----------
const KBPS: Record<string, Record<string, number>> = {
  m4b: { voice: 64, standard: 96, high: 128, max: 256 }, single: { voice: 96, standard: 128, high: 192, max: 320 },
  multiple: { voice: 96, standard: 128, high: 192, max: 320 }, opus: { voice: 40, standard: 48, high: 64, max: 128 },
  flac: { voice: 400, standard: 500, high: 600, max: 700 }, wav: { voice: 384, standard: 705, high: 1411, max: 1411 },
};
const tempo = (seg: number) => seg < 60 ? 'Menos de 1 minuto' : seg < 3600 ? `~${Math.round(seg / 60)} min` : `~${Math.floor(seg / 3600)}h ${Math.round((seg % 3600) / 60)}min`;
const tamanho = (mb: number) => mb >= 1024 ? `~${(mb / 1024).toFixed(1)} GB` : `~${Math.max(1, Math.round(mb))} MB`;
const duracao = (seg: number) => seg >= 3600 ? `${Math.floor(seg / 3600)}h ${Math.round((seg % 3600) / 60)}min` : `${Math.max(1, Math.round(seg / 60))} min`;

/** Linhas do pop-up "Informações de conversão" para as ações do BookStudio ([rótulo, valor]) */
export function studioEstimateRows(f: AppFile, engineDefault: 'google' | 'llm' | 'ask'): [string, string][] {
  const a = actionOf(f);
  const o = f.studio || {};
  const dur = o.durationSec || 0;
  const linhas: [string, string][] = [['O que será feito', ACTIONS[a].label]];
  if (a === 'translate') {
    const e = o.estimate;
    const ia = (o.engine || engineDefault) === 'llm';
    linhas.push(['Tempo estimado', e ? tempo(e.minutes * 60) : 'Calculando…']);
    linhas.push(['Custo', e ? (e.costUsd === null ? 'Preço do modelo desconhecido' : e.costUsd === 0 ? 'Grátis' : `~US$ ${e.costUsd.toFixed(2)}`) : (ia ? 'Calculando…' : 'Grátis')]);
    if (e) linhas.push(['Texto a traduzir', `${Math.round(e.chars / 1000).toLocaleString()} mil caracteres`]);
    linhas.push(['Formato do e-book', (o.ebookFormat || 'epub').toUpperCase()]);
  } else if (a === 'convert-ebook' || a === 'metadata') {
    const calibre = ['azw3', 'mobi', 'docx', 'fb2', 'rtf', 'odt'].includes(o.ebookFormat || '');
    linhas.push(['Tempo estimado', calibre ? 'Menos de 1 minuto (com o Calibre)' : 'Alguns segundos']);
    if (a === 'convert-ebook') linhas.push(['Formato do e-book', (o.ebookFormat || 'epub').toUpperCase()]);
  } else if (a === 'convert-audio') {
    const fmt = o.audioFormat || 'm4b';
    const kb = KBPS[fmt]?.[o.audioQuality || 'high'] || 128;
    linhas.push(['Tempo estimado', dur ? tempo(dur * 0.03 + 10) : '—']);
    linhas.push(['Duração do audiobook', dur ? duracao(dur) : '—']);
    linhas.push(['Tamanho do arquivo', dur ? tamanho(dur * kb / 8 / 1024) : '—']);
    linhas.push(['Capítulos', o.chapterCount ? String(o.chapterCount) : '—']);
    linhas.push(['Formato do áudio', AUDIO_OUT.find(x => x.value === fmt)?.label || fmt]);
  } else if (a === 'sync' || a === 'ebook-from-audio') {
    const ia = a === 'ebook-from-audio' || (o.syncMode || 'ambos') !== 'texto';
    linhas.push(['Tempo estimado', dur ? tempo(ia ? dur * 0.35 + 30 : 15) : '—']);
    linhas.push(['Duração do audiobook', dur ? duracao(dur) : '—']);
    linhas.push(['Como', a === 'ebook-from-audio' ? 'Transcrição pela IA (pode conter erros)' : (SYNC_MODES.find(m => m.value === (o.syncMode || 'ambos'))?.label || '')]);
    if (a === 'ebook-from-audio') linhas.push(['Formato do e-book', (o.ebookFormat || 'epub').toUpperCase()]);
  }
  return linhas;
}

/** Estimativa da tradução (tempo e custo): lê o e-book e conta o que falta traduzir */
export async function estimateTranslation(f: AppFile, engine: { tipo: string; provedor: string; modelo: string }, target: string) {
  const entrada = f.diskPath || (f.fileObj ? await diskPathFor(f.fileObj) : '');
  if (!entrada) return null;
  const id = await startJob('ebook', { acao: 'estimar', entrada, destino: target, motor: engine });
  const fim = await followJob(id, () => undefined);
  if (fim.type !== 'done' || !fim.estimate) return null;
  return { diskPath: entrada, estimate: { costUsd: fim.estimate.cost_usd ?? null, minutes: fim.estimate.minutes, chars: fim.estimate.chars } };
}

/** Formato de saída da conversão de áudio: o escolhido, ou o primeiro diferente do formato atual do arquivo */
export function audioTarget(f: AppFile): string {
  const ext = ((f.filename || f.diskPath || '').split('.').pop() || '').toLowerCase();
  const atual = ({ m4b: 'm4b', m4a: 'm4b', mp4: 'm4b', mp3: 'single', opus: 'opus', ogg: 'opus', flac: 'flac', wav: 'wav' } as Record<string, string>)[ext];
  const escolhido = f.studio?.audioFormat;
  if (escolhido && escolhido !== atual) return escolhido;
  return AUDIO_OUT.find(x => x.value !== atual)?.value || 'm4b';
}
