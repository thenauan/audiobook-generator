// ===== Explorar: catálogo da internet (as mesmas fontes do Audiobook Player) =====
// Gratuitos: e-books do Project Gutenberg (Gutendex, com o EPUB para baixar) e audiobooks da LibriVox (archive.org).
// À venda: e-books e audiobooks da Apple Books (iTunes Search), com preço e links das lojas.
// O servidor do app faz as buscas (/api/explore/json) e o resultado fica guardado por algumas horas.
import { useSyncExternalStore } from 'react';

export interface OnlineItem {
  id: string;
  kind: 'audiobook' | 'ebook';
  title: string;
  author: string;
  cover: string;
  year?: string;
  language?: string;
  subjects: string[];
  genre?: string;
  url: string;
  source: 'gutendex' | 'archive' | 'apple';
  price?: string;
  priceValue?: number;
  sizeBytes?: number;
  description?: string;
  /** Gratuito: o arquivo para baixar (EPUB) ou o item do archive.org (o M4B é buscado na hora) */
  download?: string;
  archiveId?: string;
}
export interface OnlineSection { id: string; title: string; items: OnlineItem[] }

const getJson = async (url: string) => {
  const r = await fetch(`/api/explore/json?url=${encodeURIComponent(url)}`);
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || `HTTP ${r.status}`);
  return r.json();
};
const fold = (s?: string) => (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const cleanAuthor = (a: string) => {
  const semDatas = a.replace(/,?\s*\d{3,4}\s*-\s*\d{0,4}\??/g, '').trim().replace(/,$/, '');
  const m = /^([^,]+),\s*([^,]+)$/.exec(semDatas);
  return m ? `${m[2].trim()} ${m[1].trim()}` : semDatas;
};
/** Capa pelo servidor do app: carrega sem o bloqueio de outros sites (a página lê a cor dela) e não mostra o ícone
 *  genérico do Archive.org (aí fica a capa genérica do livro). E-books do Gutenberg: a capa do próprio Gutenberg */
const capaDe = (url: string) => url ? `/api/explore/cover?url=${encodeURIComponent(url)}` : '';
const capaArchive = (id: string) => {
  const g = /(\d+)gut$/.exec(id);
  return capaDe(g ? `https://www.gutenberg.org/cache/epub/${g[1]}/pg${g[1]}.cover.medium.jpg` : `https://archive.org/services/img/${id}`);
};
/** A capa como dados (para o item baixado: o endereço do servidor do app não vale fora dele) */
export async function capaComoDados(url: string): Promise<string | undefined> {
  try {
    const r = await fetch(url);
    if (!r.ok) return undefined;
    const b = await r.blob();
    return await new Promise(ok => { const f = new FileReader(); f.onload = () => ok(String(f.result)); f.onerror = () => ok(undefined); f.readAsDataURL(b); });
  } catch { return undefined; }
}
const IDIOMAS: [RegExp, string][] = [
  [/^(pt|por|portuguese|portugu[eê]s)/i, 'Português'], [/^(en|eng|english)$/i, 'Inglês'], [/^(es|spa|spanish)$/i, 'Espanhol'], [/^(fr|fre|fra|french)$/i, 'Francês'],
  [/^(de|ger|deu|german)$/i, 'Alemão'], [/^(it|ita|italian)$/i, 'Italiano'], [/^(ru|rus|russian)$/i, 'Russo'], [/^(ar|ara|arabic)$/i, 'Árabe'],
  [/^(la|lat|latin)$/i, 'Latim'], [/^(nl|dut|nld|dutch)$/i, 'Holandês'], [/^(zh|chi|zho|chinese)$/i, 'Chinês'], [/^(ja|jpn|japanese)$/i, 'Japonês'], [/^(pl|pol|polish)$/i, 'Polonês'],
];
const idioma = (v: unknown): string | undefined => {
  const l = String(Array.isArray(v) ? v[0] ?? '' : v ?? '').trim();
  return l ? IDIOMAS.find(([r]) => r.test(l))?.[1] || l : undefined;
};
const LANG_NAME: Record<string, string> = { pt: 'Português', en: 'Inglês', es: 'Espanhol', fr: 'Francês', de: 'Alemão', it: 'Italiano', ru: 'Russo', ar: 'Árabe' };

export async function gutendex(query: string, limite = 24): Promise<OnlineItem[]> {
  const d = await getJson(`https://gutendex.com/books/?${query}`);
  return (d.results || []).filter((b: any) => b.formats?.['application/epub+zip']).slice(0, limite).map((b: any): OnlineItem => ({
    id: `pg-${b.id}`, kind: 'ebook', title: b.title, author: cleanAuthor(b.authors?.[0]?.name || '') || 'Autor desconhecido',
    cover: capaDe(b.formats?.['image/jpeg'] || ''), url: `https://www.gutenberg.org/ebooks/${b.id}`, source: 'gutendex',
    download: b.formats['application/epub+zip'], subjects: b.subjects || [], language: LANG_NAME[(b.languages || [])[0]] || undefined,
  }));
}

async function gutenbergArchive(query: string, rows = 24): Promise<OnlineItem[]> {
  const fl = ['identifier', 'title', 'creator', 'language', 'subject', 'year'].map(f => `fl[]=${f}`).join('&');
  const d = await getJson(`https://archive.org/advancedsearch.php?q=${encodeURIComponent(`collection:gutenberg AND mediatype:texts${query}`)}&${fl}&sort[]=downloads+desc&rows=${rows}&output=json`);
  return (d.response?.docs || []).map((x: any): OnlineItem => ({
    id: `pg-${x.identifier}`, kind: 'ebook', title: String(Array.isArray(x.title) ? x.title[0] : x.title || ''),
    author: cleanAuthor(String(Array.isArray(x.creator) ? x.creator[0] : x.creator || '')) || 'Autor desconhecido',
    cover: capaArchive(x.identifier), url: `https://archive.org/details/${x.identifier}`, source: 'archive', archiveId: x.identifier,
    year: x.year ? String(x.year).slice(0, 4) : undefined, language: idioma(x.language),
    subjects: (Array.isArray(x.subject) ? x.subject : x.subject ? [x.subject] : []).filter((t: string) => !/^gutenberg$/i.test(t)),
  })).filter((it: OnlineItem) => it.title);
}

async function librivox(query: string, rows = 24): Promise<OnlineItem[]> {
  const fl = ['identifier', 'title', 'creator', 'language', 'subject', 'year', 'item_size'].map(f => `fl[]=${f}`).join('&');
  const d = await getJson(`https://archive.org/advancedsearch.php?q=${encodeURIComponent(`collection:librivoxaudio${query}`)}&${fl}&sort[]=downloads+desc&rows=${rows}&output=json`);
  return (d.response?.docs || []).map((x: any): OnlineItem => ({
    id: `lv-${x.identifier}`, kind: 'audiobook', title: String(Array.isArray(x.title) ? x.title[0] : x.title || '').replace(/\s*\((version \d+|dramatic reading|solo|abridged)\)\s*$/i, ''),
    author: cleanAuthor(String(Array.isArray(x.creator) ? x.creator[0] : x.creator || 'LibriVox')), cover: capaArchive(x.identifier),
    url: `https://archive.org/details/${x.identifier}`, source: 'archive', archiveId: x.identifier, year: x.year ? String(x.year).slice(0, 4) : undefined,
    subjects: (Array.isArray(x.subject) ? x.subject : x.subject ? [x.subject] : []).filter((s: string) => !/^(librivox|audiobooks?)$/i.test(s)),
    language: idioma(x.language), sizeBytes: x.item_size ? Math.round(Number(x.item_size) / 3) : undefined,
  }));
}

async function apple(term: string, media: 'ebook' | 'audiobook', country: string, limit = 15): Promise<OnlineItem[]> {
  if (!term.trim()) return [];
  const d = await getJson(`https://itunes.apple.com/search?term=${encodeURIComponent(term)}&media=${media}&country=${country}&limit=${limit}`);
  return (d.results || []).map((r: any): OnlineItem | null => {
    const title = String(r.trackName || r.collectionName || '').trim();
    const id = String(r.trackId || r.collectionId || '');
    if (!title || !id) return null;
    const valor = Number(r.price ?? r.collectionPrice);
    return {
      id: `apple-${id}`, kind: media, title, author: String(r.artistName || '').replace(/\s*&\s*/g, ', '),
      cover: capaDe(String(r.artworkUrl100 || r.artworkUrl60 || '').replace(/\/\d+x\d+(bb)?\.(jpg|png)$/, '/600x600bb.$2')),
      year: r.releaseDate ? String(r.releaseDate).slice(0, 4) : undefined, subjects: (r.genres || [r.primaryGenreName]).filter(Boolean),
      genre: r.primaryGenreName && !/^(books|livros|audiobooks)$/i.test(r.primaryGenreName) ? r.primaryGenreName : undefined,
      url: String(r.trackViewUrl || r.collectionViewUrl || ''), source: 'apple',
      price: valor > 0 ? (r.formattedPrice || new Intl.NumberFormat(undefined, { style: 'currency', currency: r.currency || 'USD' }).format(valor)) : undefined,
      priceValue: valor > 0 ? valor : undefined, description: String(r.description || '').replace(/<[^>]+>/g, ' ').trim(),
    };
  }).filter(Boolean) as OnlineItem[];
}

/** Loja da Apple com reserva: completa com um termo geral quando a busca traz pouco e, se a loja do país não tem
 *  audiobooks (a do Brasil não tem), usa a dos EUA */
async function appleLoja(termos: string[], media: 'ebook' | 'audiobook', country: string, limit: number): Promise<OnlineItem[]> {
  const listas: OnlineItem[][] = [];
  for (const pais of country === 'us' ? ['us'] : [country, 'us']) {
    for (const t of termos) {
      if (listas.flat().length >= 12) break;
      listas.push(await apple(t, media, pais, limit).catch(() => []));
    }
    if (listas.flat().length) break;
  }
  return mergeUnique(listas);
}

/** Lojas para um item à venda: a página na Apple Books e a busca do título nas outras */
export function storeLinks(item: OnlineItem) {
  const q = encodeURIComponent(`${item.title} ${item.author}`.trim());
  const audio = item.kind === 'audiobook';
  return [
    ...(item.source === 'apple' && item.url ? [{ name: 'Apple Books', url: item.url }] : []),
    { name: 'Amazon', url: `https://www.amazon.com.br/s?k=${q}${audio ? '&i=audible' : '&i=digital-text'}` },
    { name: 'Google Play', url: `https://play.google.com/store/search?q=${q}&c=books` },
    ...(audio ? [{ name: 'Audible', url: `https://www.audible.com/search?keywords=${q}` }] : []),
  ];
}

function mergeUnique(lists: OnlineItem[][]): OnlineItem[] {
  const out: OnlineItem[] = [];
  const vistos = new Set<string>();
  const max = Math.max(0, ...lists.map(l => l.length));
  for (let i = 0; i < max; i++) for (const l of lists) {
    const it = l[i];
    if (!it) continue;
    const k = `${fold(it.title.split(/[:;]/)[0])}|${fold(it.author).split(' ').pop()}`;
    if (vistos.has(k)) continue;
    vistos.add(k);
    out.push(it);
  }
  return out;
}

const CACHE = 'explore_suggestions_v4';
const SEIS_HORAS = 6 * 3600_000;

/** As seções de Explorar, a partir dos gostos da Biblioteca (autores e gêneros) e do idioma do app. Chama `aoAtualizar`
 *  a cada busca que termina (as seções aparecem aos poucos) e devolve a lista final. */
export async function loadSuggestions(profile: { authors: string[]; genres: string[]; uiLang: string; owned: string[] }, aoAtualizar?: (s: OnlineSection[]) => void): Promise<OnlineSection[]> {
  const pt = profile.uiLang.startsWith('pt');
  const lang = pt ? 'pt' : profile.uiLang.slice(0, 2);
  const chaveCache = `${CACHE}:${lang}:${fold(profile.authors.slice(0, 3).join(' '))}`;
  try {
    const c = JSON.parse(localStorage.getItem(chaveCache) || 'null');
    if (c && Date.now() - c.at < SEIS_HORAS && c.secoes?.length) { aoAtualizar?.(c.secoes); return c.secoes; }
  } catch { /* sem cache */ }
  const country = ({ pt: 'br', en: 'us', es: 'es', ru: 'ru', ar: 'sa' } as Record<string, string>)[lang] || 'us';
  const iaLang = ({ pt: 'Portuguese OR por', en: 'English OR eng', es: 'Spanish OR spa', ru: 'Russian OR rus', ar: 'Arabic OR ara' } as Record<string, string>)[lang] || 'English OR eng';
  const autores = profile.authors.slice(0, 3);
  const sobrenomes = autores.map(a => a.split(' ').pop() || '').filter(Boolean);
  const autorQ = sobrenomes.length ? ` AND creator:(${sobrenomes.map(x => `"${x.replace(/"/g, '')}"`).join(' OR ')})` : '';
  const geral = ({ pt: 'romance', es: 'novela', ru: 'роман', ar: 'رواية' } as Record<string, string>)[lang] || 'novel';
  const termoLoja = autores[0] || profile.genres[0] || geral;
  const termo2 = autores[1] || profile.genres[1];
  const tenho = new Set(profile.owned.map(fold));
  const limpar = (l: OnlineItem[]) => l.filter(it => !tenho.has(fold(it.title)));
  const r: Record<string, OnlineItem[]> = {};
  const montar = (): OnlineSection[] => {
    const secoes: OnlineSection[] = [
      { id: 'para-voce', title: 'Sugestões para você', items: limpar(mergeUnique([r.ebAutores || [], r.audAutores || [], r.audLang || []])) },
      { id: 'loja-ebooks', title: 'E-books à venda', items: limpar(mergeUnique([r.lojaE1 || [], r.lojaE2 || []])) },
      { id: 'loja-audiobooks', title: 'Audiobooks à venda', items: limpar(mergeUnique([r.lojaA1 || [], r.lojaA2 || []])) },
      { id: 'gratis-ebooks', title: 'E-books gratuitos', items: limpar(r.ebLang?.length ? r.ebLang : (r.ebTop || [])) },
      { id: 'gratis-audiobooks', title: 'Audiobooks gratuitos', items: limpar(r.audLang?.length ? r.audLang : (r.audTop || [])) },
      { id: 'mais-baixados', title: 'Os mais baixados', items: limpar(mergeUnique([r.ebTop || [], r.audTop || []])) },
    ];
    const usados = new Set<string>();
    return secoes.map(sec => {
      const items = sec.items.filter(it => !usados.has(it.id)).slice(0, 24);
      items.slice(0, 6).forEach(it => usados.add(it.id));
      return { ...sec, items };
    }).filter(sec => sec.items.length > 0);
  };
  const buscas: [string, () => Promise<OnlineItem[]>][] = [
    ['audLang', () => librivox(` AND language:(${iaLang})`)],
    ['ebLang', () => gutenbergArchive(` AND language:(${iaLang})`)],
    ['audTop', () => librivox('')],
    ['ebTop', () => gutenbergArchive('')],
    ['lojaE1', () => appleLoja([termoLoja, geral], 'ebook', country, 20)],
    ['lojaA1', () => appleLoja([termoLoja, geral, 'novel'], 'audiobook', country, 20)],
    ...(autorQ ? [['ebAutores', () => gutenbergArchive(autorQ, 12)], ['audAutores', () => librivox(autorQ, 12)]] as [string, () => Promise<OnlineItem[]>][] : []),
    ...(termo2 ? [['lojaE2', () => appleLoja([termo2], 'ebook', country, 15)], ['lojaA2', () => appleLoja([termo2], 'audiobook', country, 10)]] as [string, () => Promise<OnlineItem[]>][] : []),
  ];
  let falhou = false;
  await Promise.all(buscas.map(async ([k, f]) => {
    r[k] = await f().catch(() => { falhou = true; return []; });
    if (!r[k].length) falhou = true;
    aoAtualizar?.(montar());
  }));
  const final = montar();
  // Só guarda quando tudo veio: assim uma loja que falhou agora aparece na próxima vez que Explorar abrir
  try { if (final.length && !falhou) localStorage.setItem(chaveCache, JSON.stringify({ at: Date.now(), secoes: final })); } catch { /* sem espaço */ }
  return final;
}

/** Detalhes da página do item: sinopse e o arquivo para baixar (EPUB do Gutenberg, M4B da LibriVox) */
export async function itemDetails(item: OnlineItem): Promise<{ description?: string; runtime?: string; file?: { url: string; name: string; size?: number } }> {
  if (item.source === 'apple') return { description: item.description };
  if (!item.archiveId) return {};
  const d = await getJson(`https://archive.org/metadata/${item.archiveId}`);
  const desc = String(Array.isArray(d.metadata?.description) ? d.metadata.description[0] : d.metadata?.description || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  const files = d.files || [];
  const alvo = item.kind === 'audiobook' ? files.find((x: any) => /\.m4b$/i.test(x.name || '')) : files.find((x: any) => /\.epub$/i.test(x.name || '') && !/images/i.test(x.name)) || files.find((x: any) => /\.epub$/i.test(x.name || ''));
  return {
    description: desc, runtime: d.metadata?.runtime,
    file: alvo ? { url: `https://archive.org/download/${item.archiveId}/${encodeURIComponent(alvo.name)}`, name: alvo.name, size: Number(alvo.size) || undefined } : undefined,
  };
}

// ---------- Filtros (botão no cabeçalho, como no Player) ----------
export interface OnlineFilterState {
  kind: 'all' | 'audiobook' | 'ebook';
  pay: 'all' | 'free' | 'paid';
  genres: string[];
  languages: string[];
  priceMin?: number; priceMax?: number;
  yearMin?: number; yearMax?: number;
  sort: 'affinity' | 'recent' | 'title' | 'price';
}
const EMPTY: OnlineFilterState = { kind: 'all', pay: 'all', genres: [], languages: [], sort: 'affinity' };
let filtros: OnlineFilterState = EMPTY;
let todosItens: OnlineItem[] = [];
let aberto: OnlineItem | null = null;
const ouvintes = new Set<() => void>();
const avisar = () => ouvintes.forEach(l => l());
let secoesTodas: OnlineSection[] | null = null;
let secaoAberta = '';
export const exploreStore = {
  // As seções carregadas (voltar de uma seção ou de um item não busca de novo) e a seção aberta em "Ver todos"
  getSections: () => secoesTodas,
  setSections(s: OnlineSection[]) { secoesTodas = s; todosItens = s.flatMap(x => x.items); avisar(); },
  getSection: () => secoesTodas?.find(s => s.id === secaoAberta) || null,
  setSection(id: string) { secaoAberta = id; avisar(); },
  getFilters: () => filtros,
  setFilters(f: OnlineFilterState) { filtros = f; avisar(); },
  reset() { filtros = EMPTY; avisar(); },
  getItems: () => todosItens,
  getOpen: () => aberto,
  setOpen(i: OnlineItem | null) { aberto = i; avisar(); },
  setItems(i: OnlineItem[]) { todosItens = i; avisar(); },
  subscribe(l: () => void) { ouvintes.add(l); return () => { ouvintes.delete(l); }; },
};
export const useExploreFilters = () => useSyncExternalStore(exploreStore.subscribe, exploreStore.getFilters, exploreStore.getFilters);
export const useExploreSection = () => useSyncExternalStore(exploreStore.subscribe, exploreStore.getSection, exploreStore.getSection);
export const useExploreItems = () => useSyncExternalStore(exploreStore.subscribe, exploreStore.getItems, exploreStore.getItems);
export const filtersActive = (f: OnlineFilterState) => f.kind !== 'all' || f.pay !== 'all' || f.genres.length > 0 || f.languages.length > 0
  || f.priceMin != null || f.priceMax != null || f.yearMin != null || f.yearMax != null || f.sort !== 'affinity';
export const itemGenre = (it: OnlineItem) => it.genre || (it.subjects[0] || '').split(' -- ')[0].replace(/\s*\(.*\)$/, '');

export function applyFilters(items: OnlineItem[], f: OnlineFilterState): OnlineItem[] {
  const dentro = (v: number | undefined, min?: number, max?: number) => (min == null || (v != null && v >= min)) && (max == null || (v != null && v <= max));
  const out = items.filter(it =>
    (f.kind === 'all' || it.kind === f.kind) &&
    (f.pay === 'all' || (f.pay === 'paid') === (it.source === 'apple')) &&
    (f.genres.length === 0 || f.genres.includes(itemGenre(it))) &&
    (f.languages.length === 0 || (it.language && f.languages.includes(it.language))) &&
    dentro(it.priceValue, f.priceMin, f.priceMax) &&
    dentro(it.year ? Number(it.year) : undefined, f.yearMin, f.yearMax));
  if (f.sort === 'recent') return [...out].sort((a, b) => Number(b.year || 0) - Number(a.year || 0));
  if (f.sort === 'title') return [...out].sort((a, b) => a.title.localeCompare(b.title));
  if (f.sort === 'price') return [...out].sort((a, b) => (a.priceValue ?? 0) - (b.priceValue ?? 0));
  return out;
}

/** Audiobook da LibriVox: o arquivo .m4b (com capítulos) quando existe */
export async function m4bOf(archiveId: string): Promise<{ url: string; name: string } | null> {
  const d = await getJson(`https://archive.org/metadata/${archiveId}`);
  const f = (d.files || []).find((x: any) => /\.m4b$/i.test(x.name || ''));
  return f ? { url: `https://archive.org/download/${archiveId}/${encodeURIComponent(f.name)}`, name: f.name } : null;
}

export const useExploreOpen = () => useSyncExternalStore(exploreStore.subscribe, exploreStore.getOpen, exploreStore.getOpen);
