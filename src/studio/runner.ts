// ===== BookStudio: rodar as ações que não são "Criar audiobook" =====
// Cada card vira um trabalho no servidor (motor de e-book, de áudio ou de texto sincronizado). O progresso volta
// para o card; ao terminar, o resultado entra na Biblioteca e o card sai do Estúdio.
import type { AppFile, HistoryItem } from '../app/types';
import {
  actionOf, audioTarget, diskPathFor, ensureComponent, errorText, followJob, outputName, startJob, stopJob, STAGE_TEXT,
  studioTool, workFolder, type StudioEvent,
} from './studio';
import { languageCode } from '../data/voices';

const sep = (p: string) => (p.includes('\\') ? '\\' : '/');
const join = (dir: string, name: string) => `${dir.replace(/[\\/]+$/, '')}${sep(dir)}${name}`;
const extOf = (p: string) => (p.split('.').pop() || '').toLowerCase();

export interface RunnerDeps {
  update: (id: string, patch: Partial<AppFile>) => void;
  getFile: (id: string) => AppFile | undefined;
  outputFolder: () => Promise<string>;
  addToLibrary: (item: HistoryItem) => void;
  removeFile: (id: string) => void;
  showToast: (msg: string) => void;
  /** Padrões dos Ajustes para a tradução */
  translation: () => { engine: 'google' | 'llm' | 'ask'; provider: string; model: string; maxCost: number; target: string };
  syncDefaults: () => { destination: string; granularity: string };
  interfaceLang: string;
}

const running = new Map<string, { jobId?: string; signal: { stopped: boolean } }>();
export const isStudioRunning = (fileId: string) => running.has(fileId);

/** Pausa (ou cancela) o trabalho do card: o processo para; "Converter" começa de novo, aproveitando o que ficou guardado */
export async function pauseStudioFile(fileId: string, deps: Pick<RunnerDeps, 'update'>) {
  const r = running.get(fileId);
  if (!r) return;
  r.signal.stopped = true;
  if (r.jobId) await stopJob(r.jobId);
  running.delete(fileId);
  deps.update(fileId, { status: 'idle', paused: true, progress: 0, stageMessage: undefined });
}

async function pathOf(f: AppFile, deps: RunnerDeps): Promise<string> {
  if (f.diskPath) return f.diskPath;
  if (!f.fileObj) throw new Error('O arquivo original não está mais disponível. Carregue-o de novo.');
  const p = await diskPathFor(f.fileObj);
  deps.update(f.id, { diskPath: p });
  return p;
}

export async function runStudioFile(f: AppFile, deps: RunnerDeps): Promise<void> {
  if (running.has(f.id)) return;
  const signal = { stopped: false };
  running.set(f.id, { signal });
  const action = actionOf(f);
  const o = f.studio || {};
  const stage = (msg: string) => deps.update(f.id, { stageMessage: msg });
  deps.update(f.id, { status: 'processing', progress: 0, paused: false, stageMessage: 'Preparando', errorMessage: undefined, errorDetails: undefined });
  try {
    const entrada = await pathOf(f, deps);
    const base = await deps.outputFolder();
    const pasta = await workFolder(base, f.title, f.author);
    const tr = deps.translation();

    // Componentes que a ação precisa (instalados na primeira vez, com aviso)
    if (!(await ensureComponent('ebooks', stage))) throw new Error('Não foi possível instalar as ferramentas de e-book.');
    const usaIA = action === 'translate' && (o.engine || tr.engine) === 'llm';
    if (usaIA && !(await ensureComponent('ia', stage))) throw new Error('Não foi possível instalar a tradução por IA.');
    const transcreve = action === 'ebook-from-audio' || (action === 'sync' && (o.syncMode || 'ambos') !== 'texto');
    if (transcreve && !(await ensureComponent('transcricao', stage))) throw new Error('Não foi possível instalar a transcrição por IA.');

    let motor: 'ebook' | 'audio' | 'sync' = 'ebook';
    let pedido: Record<string, unknown> = {};
    const saida = join(pasta, outputName(f));
    if (action === 'translate' || action === 'convert-ebook' || action === 'metadata') {
      const meta: Record<string, unknown> = { title: f.title, authors: f.author ? [f.author] : [] };
      if (action === 'metadata') {
        Object.assign(meta, { publisher: o.publisher || '', year: f.year || '', description: f.description || '', series: o.series || '',
          series_index: o.seriesIndex || '', isbn: o.isbn || '', subjects: [f.genre, f.subgenre].filter(Boolean).join(', ').split(/,\s*/).filter(Boolean) });
      }
      pedido = {
        acao: action === 'translate' ? 'traduzir' : action === 'convert-ebook' ? 'converter' : 'metadados',
        entrada, saida, meta, origem: languageCode(f.language) || '', destino: o.targetLang || tr.target,
        motor: { tipo: o.engine || tr.engine, provedor: o.provider || tr.provider, modelo: o.model || tr.model },
        limite_usd: tr.maxCost,
      };
    } else if (action === 'convert-audio') {
      motor = 'audio';
      pedido = { audio: entrada, out: saida, format: audioTarget(f), quality: o.audioQuality || 'high', title: f.title,
        meta: { titulo: f.title, autor: f.author, genero: f.genre, ano: f.year, narrador: f.narrator, capa: f.customCover || f.cover },
        titles: (f.chapters || []).map(c => c.title),
        chapters: (f.chapters || []).every(c => typeof c.start === 'number' && typeof c.end === 'number') ? (f.chapters || []).map(c => ({ title: c.title, start: c.start, end: c.end })) : undefined };
    } else {
      motor = 'sync';
      const modo = action === 'ebook-from-audio' ? 'ebook' : (o.syncMode || 'ambos');
      let ebook = '';
      if (modo === 'ambos' || modo === 'texto') {
        if (o.pairedPath) ebook = o.pairedPath;
        else {
          const par = o.pairedId ? deps.getFile(o.pairedId) : undefined;
          if (!par) throw new Error('Carregue o e-book desta obra na tag "E-book" (ou use o modo "Só o áudio").');
          ebook = await pathOf(par, deps);
        }
      }
      const sd = deps.syncDefaults();
      pedido = { modo, audio: entrada, ebook, out: saida, out_dir: pasta, title: f.title, author: f.author,
        language: languageCode(f.language) || undefined, granularity: sd.granularity, destination: sd.destination };
    }

    if (signal.stopped) return;
    const jobId = await startJob(motor, pedido);
    running.set(f.id, { jobId, signal });
    deps.update(f.id, { studio: { ...o, jobId } });
    const fim: StudioEvent = await followJob(jobId, (ev) => {
      if (ev.type === 'stage') stage(STAGE_TEXT[ev.code] || ev.code || 'Trabalhando');
      else if (ev.type === 'progress') {
        const patch: Partial<AppFile> = { progress: Math.max(0, Math.min(99, Number(ev.pct) || 0)) };
        if (typeof ev.done === 'number' && typeof ev.total === 'number') { patch.partsDone = ev.done; patch.partsTotal = ev.total; patch.partsUnit = action === 'translate' ? 'trechos' : 'capítulos'; }
        deps.update(f.id, patch);
      }
    }, signal);
    if (fim.type === 'stopped' || signal.stopped) return;
    if (fim.type === 'error') {
      deps.update(f.id, { status: 'error', errorMessage: errorText(fim), errorDetails: fim.details });
      return;
    }

    // Pronto: entra na Biblioteca (na obra) e sai do Estúdio
    const paths: string[] = fim.paths || [];
    const principal = paths.find(p => !/\.(lrc|srt|vtt)$|\.sync\.json$/i.test(p)) || paths[0] || saida;
    const kind: HistoryItem['kind'] = action === 'convert-audio' ? 'audiobook' : action === 'sync' ? 'sync' : 'ebook';
    deps.addToLibrary({
      id: `${kind}-${f.id}`, title: f.title, author: f.author, genre: f.genre, subgenre: f.subgenre, narrator: f.narrator,
      language: action === 'translate' ? (o.targetLang || tr.target) : f.language, year: f.year,
      date: new Date().toLocaleString(deps.interfaceLang), createdAt: Date.now(), status: 'success', cover: f.customCover || f.cover, coverColor: f.coverColor,
      path: kind === 'sync' ? (paths.find(p => /\.lrc$/i.test(p)) || principal) : principal, files: paths, kind,
      ebookFormat: kind === 'ebook' ? extOf(principal) : undefined, description: f.description,
      fromTranscription: action === 'ebook-from-audio' || (action === 'sync' && (o.syncMode || 'ambos') === 'audio'),
      hasTranscript: kind === 'sync' ? true : undefined,
    });
    deps.update(f.id, { status: 'success', progress: 100, generatedPaths: paths, stageMessage: undefined });
    const custo = fim.report?.cost_usd ? ` Custo: US$ ${Number(fim.report.cost_usd).toFixed(2)}.` : '';
    const faltou = fim.report?.untranslated ? ` ${fim.report.untranslated} trechos ficaram no original.` : '';
    deps.showToast(`"${f.title}" pronto e adicionado à Biblioteca.${custo}${faltou}`);
    setTimeout(() => deps.removeFile(f.id), 1000);
  } catch (e) {
    if (!signal.stopped) deps.update(f.id, { status: 'error', errorMessage: e instanceof Error ? e.message : String(e) });
  } finally {
    running.delete(f.id);
  }
}

/** Dados de um áudio (título, autor, capa, capítulos, duração) ou de um e-book que a narração não lê */
export async function loadStudioInfo(f: AppFile, file: File, update: RunnerDeps['update']): Promise<void> {
  try {
    const diskPath = await diskPathFor(file);
    update(f.id, { diskPath });
    if (f.kind === 'audio') {
      const r = await studioTool<any>('audio_info', { audio: diskPath });
      if (!r.ok) throw new Error(r.error || 'não foi possível ler o áudio');
      update(f.id, {
        title: r.title || f.title, author: r.author || f.author, genre: r.genre || f.genre, year: r.year || f.year,
        narrator: r.narrator || f.narrator, cover: r.cover || f.cover, metadataStatus: 'loaded', metadataPartial: true,
        chapters: (r.chapters || []).map((c: any, i: number) => ({ id: `cap-${i + 1}`, title: c.title || `Capítulo ${i + 1}`, start: Number(c.start) || 0, end: Number(c.end) || 0, duration: Math.max(0, (c.end || 0) - (c.start || 0)) })),
        studio: { ...(f.studio || {}), durationSec: r.duration, chapterCount: (r.chapters || []).length },
      });
    } else {
      await ensureComponent('ebooks', () => undefined);
      const id = await startJob('ebook', { acao: 'info', entrada: diskPath });
      const fim = await followJob(id, () => undefined);
      if (fim.type !== 'done') throw new Error(errorText(fim));
      const i = fim.info || {};
      update(f.id, {
        title: i.title || f.title, author: (i.authors || []).join(', ') || f.author, year: i.year || f.year,
        description: i.description || f.description, metadataStatus: 'loaded', metadataPartial: true,
        studio: { ...(f.studio || {}), series: i.series, seriesIndex: i.series_index, publisher: i.publisher, isbn: i.isbn },
      });
    }
  } catch (e) {
    update(f.id, { metadataStatus: 'error', errorMessage: undefined });
  }
}
