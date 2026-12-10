"""E-books no app, num processo à parte: ler os dados, estimar e fazer a tradução, converter o formato e salvar
metadados. Fala com o app por linhas JSON: {"type": "stage"|"progress"|"estimate"|"info"|"done"|"error", ...}.

Pedido (JSON): {"acao": "info"|"estimar"|"traduzir"|"converter"|"metadados", "entrada": caminho, "saida": caminho,
  "origem": "en", "destino": "pt-BR", "motor": {"tipo": "google"|"llm", "provedor": "gemini", "modelo": "...",
  "api_base": ""}, "limite_usd": 5.0, "meta": {campo: valor}}
Uso: python -m bookstudio.ebook_motor pedido.json
As traduções ficam num cache: pausar (encerrar o processo) e começar de novo nunca traduz nem paga duas vezes.
"""
import asyncio
import json
import os
import sys
import tempfile
from pathlib import Path

from bookstudio import caminhos  # noqa: F401 - põe o motor no sys.path


try:
    sys.stdout.reconfigure(encoding="utf-8")  # o app lê as linhas JSON em UTF-8
except Exception:  # noqa: BLE001
    pass


def emitir(**evento):
    print(json.dumps(evento, ensure_ascii=False), flush=True)


def _store():
    from bookstudio.ebook.settings import CACHE_DIR
    from bookstudio.ebook.storage.cache import Store
    CACHE_DIR.mkdir(parents=True, exist_ok=True)
    return Store(CACHE_DIR / "traducoes.db")


def _tradutor(pedido, origem, destino):
    from bookstudio.ebook import languages
    motor = pedido.get("motor") or {}
    if motor.get("tipo") == "llm":
        from bookstudio.ebook.settings import get_saved_key, load_providers
        from bookstudio.ebook.translate.llm import LLMTranslator
        pid = motor.get("provedor") or "gemini"
        prov = load_providers().get(pid, {})
        chave = None
        if not prov.get("sem_chave"):
            env = prov.get("env")
            chave = (os.environ.get(env) if env else None) or get_saved_key(pid)
            if not chave and pid != "custom":
                raise RuntimeError("no_api_key")
        tr = LLMTranslator(origem, destino, motor.get("modelo") or "", chave, motor.get("api_base") or prov.get("api_base") or None,
                           parallel=4, provider=pid)
        tr.max_cost_usd = float(pedido.get("limite_usd") or 0)
        return tr
    from bookstudio.ebook.translate.google import GoogleFreeTranslator
    src, tgt = languages.get(origem), languages.get(destino)
    return GoogleFreeTranslator(src.google if src else "auto", tgt.google if tgt else destino, parallel=2)


def _info(book, caminho):
    from bookstudio.ebook.core import formats
    from bookstudio.ebook.core.detect import detect_language
    idioma = book.language
    if not idioma:
        try:
            lang, _ = detect_language(book)
            idioma = lang.code if lang else ""
        except Exception:  # noqa: BLE001 - detector indisponível
            idioma = ""
    fmt = formats.ext_of(Path(caminho))
    return {"title": book.title, "authors": book.authors, "language": idioma, "format": fmt,
            "chapters": len(book.content_chapters), "publisher": book.publisher, "year": book.year,
            "description": book.description, "subjects": book.subjects, "series": book.series,
            "series_index": book.series_index, "isbn": book.isbn,
            "can_edit_metadata": formats.can_edit_metadata(fmt),
            "writable": [f for f in formats.WRITE_ORDER if formats.can_write(f)],
            "calibre": bool(formats.find_calibre())}


def _estimativa(tr, est):
    from bookstudio.ebook.translate.llm import LLMTranslator, model_prices
    custo = None
    if isinstance(tr, LLMTranslator):
        minutos = max(1, round(est.batches * 12 / max(1, tr.limiter.max) / 60))
        precos = model_prices(tr.model)
        entrada = est.pending_chars / 3.5 + est.batches * (450 + 4 * len(tr.glossary) + 80)
        saida = est.pending_chars / 3.5 * 1.2
        if precos:
            custo = round((entrada * precos[0] + saida * precos[1]) * 1.1, 4)
    else:
        minutos = max(1, round(est.batches * 3 / max(1, tr.limiter.max) / 60))
        custo = 0.0
    return {"units": est.total_units, "pending": est.pending_units, "chars": est.pending_chars, "requests": est.batches,
            "cost_usd": custo, "minutes": minutos}


def main():
    pedido = json.load(open(sys.argv[1], encoding="utf-8"))
    from bookstudio.ebook.core import formats
    from bookstudio.ebook.core.model import EbookError
    from bookstudio.ebook.translate.base import BudgetExceeded, FatalTranslateError
    acao = pedido["acao"]
    entrada = Path(pedido["entrada"])
    try:
        with tempfile.TemporaryDirectory(prefix="bookstudio-") as tmp:
            workdir = Path(tmp)
            emitir(type="stage", code="eb_reading")
            book = formats.read_book(entrada, workdir)
            info = _info(book, entrada)
            if acao == "info":
                emitir(type="done", info=info)
                return
            if pedido.get("meta"):
                book.set_metadata(pedido["meta"])
            saida = Path(pedido["saida"])
            saida.parent.mkdir(parents=True, exist_ok=True)
            if acao == "metadados":
                emitir(type="stage", code="eb_saving_metadata")
                formats.save_metadata(book, entrada, saida, workdir)
                emitir(type="done", paths=[str(saida)])
                return
            if acao in ("estimar", "traduzir"):
                from bookstudio.ebook.translate.pipeline import estimate, translate_book
                origem = pedido.get("origem") or info["language"] or "en"
                destino = pedido["destino"]
                tr = _tradutor(pedido, origem, destino)
                store = _store()
                try:
                    if (pedido.get("motor") or {}).get("tipo") == "llm":
                        from bookstudio.ebook.core.glossary import build_glossary
                        emitir(type="stage", code="eb_glossary")
                        tr.set_glossary(build_glossary(book, origem))
                    est = estimate(book, tr, store, origem, destino)
                    if acao == "estimar":
                        emitir(type="done", estimate=_estimativa(tr, est), info=info)
                        return
                    emitir(type="stage", code="eb_translating")
                    total = max(1, est.total_units)
                    feitos = {"n": est.total_units - est.pending_units}

                    def ao_progresso(n, _previa):
                        feitos["n"] += n
                        emitir(type="progress", pct=min(99.0, feitos["n"] / total * 95), done=feitos["n"], total=total,
                               cost=round(getattr(tr, "spent_usd", 0.0), 4))
                    report = asyncio.run(translate_book(book, tr, store, origem, destino, ao_progresso))
                finally:
                    store.close()
                emitir(type="stage", code="eb_saving")
                formats.write_book(book, saida, workdir)
                emitir(type="done", paths=[str(saida)], report={"units": report.total_units, "cache": report.from_cache,
                       "translated": report.translated, "untranslated": report.untranslated, "cost_usd": round(report.cost_usd, 4)})
                return
            if acao == "converter":
                if not book.language and info["language"]:
                    book.language = info["language"]
                emitir(type="stage", code="eb_saving")
                formats.write_book(book, saida, workdir)
                emitir(type="done", paths=[str(saida)])
                return
            raise RuntimeError(f"ação desconhecida: {acao}")
    except BudgetExceeded as e:
        emitir(type="error", code="budget", error=str(e))
    except FatalTranslateError as e:
        emitir(type="error", code="translator", error=str(e))
    except EbookError as e:
        emitir(type="error", code="ebook", error=str(e))
    except Exception as e:  # noqa: BLE001
        import traceback
        code = str(e) if str(e) in ("no_api_key",) else None
        if isinstance(e, ModuleNotFoundError):
            code = "missing_module"
        emitir(type="error", code=code, error=f"{type(e).__name__}: {e}", module=getattr(e, "name", None),
               details=traceback.format_exc()[-3000:])


if __name__ == "__main__":
    main()
