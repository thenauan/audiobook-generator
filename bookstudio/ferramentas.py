"""Pedidos rápidos do app (uma resposta JSON): dados de um áudio, provedores de IA, chaves no cofre do sistema e
componentes opcionais instalados.
Uso: python -m bookstudio.ferramentas <acao> [json]
  audio_info {"audio": caminho}            título, autor, capítulos, duração e capa do audiobook
  provedores                               provedores e modelos de IA, com quais têm chave salva
  salvar_chave {"provedor", "chave"}       guarda no cofre do sistema (Windows Credential Manager, Keychain...)
  apagar_chave {"provedor"}
  testar {"provedor", "modelo", "api_base"} pedido mínimo para validar a chave e o modelo
  componentes                              quais componentes opcionais estão instalados
"""
import json
import os
import sys

from bookstudio import caminhos  # noqa: F401 - põe o motor no sys.path

try:
    sys.stdout.reconfigure(encoding="utf-8")
except Exception:  # noqa: BLE001
    pass

# Componentes opcionais: módulo Python -> pacote do pip (instalados pelo app quando a função é usada)
COMPONENTES = {
    "transcricao": {"modulo": "faster_whisper", "pip": ["faster-whisper"], "mb": 200},
    "ia": {"modulo": "litellm", "pip": ["litellm"], "mb": 100},
    "ebooks": {"modulo": "platformdirs", "pip": ["platformdirs", "keyring", "httpx", "lingua-language-detector"], "mb": 60},
}


def _tem(modulo):
    import importlib.util
    return importlib.util.find_spec(modulo) is not None


def main():
    acao = sys.argv[1]
    dados = json.loads(sys.argv[2]) if len(sys.argv) > 2 else {}
    try:
        if acao == "audio_info":
            from bookstudio.conversao_audio_motor import ler_origem
            info = ler_origem(dados["audio"])
            r = {"title": info["titulo"], "author": info["autor"], "genre": info["genero"], "year": info["ano"],
                 "narrator": info["narrador"], "duration": info["duracao"], "cover": info["capa"],
                 "chapters": [{"title": c["title"], "start": c["start"], "end": c["end"]} for c in info["capitulos"]],
                 "has_sync": bool(info["letras"]) or os.path.isfile(os.path.splitext(dados["audio"])[0] + ".lrc")}
        elif acao == "provedores":
            from bookstudio.ebook.settings import get_saved_key, load_providers, mask
            r = {}
            for pid, p in load_providers().items():
                chave = None if p.get("sem_chave") else ((os.environ.get(p["env"]) if p.get("env") else None) or get_saved_key(pid))
                r[pid] = {"name": p["nome"], "needs_key": not p.get("sem_chave"), "key_site": p.get("site_chave"),
                          "api_base": p.get("api_base", ""), "asks_url": bool(p.get("pede_url")),
                          "models": p.get("modelos", []), "saved": bool(chave), "masked": mask(chave) if chave else ""}
        elif acao == "salvar_chave":
            from bookstudio.ebook.settings import save_key
            r = {"ok": save_key(dados["provedor"], dados["chave"].strip())}
        elif acao == "apagar_chave":
            from bookstudio.ebook.settings import delete_key
            r = {"ok": delete_key(dados["provedor"])}
        elif acao == "testar":
            from bookstudio.ebook.settings import get_saved_key, load_providers
            from bookstudio.ebook.translate.llm import LLMTranslator
            p = load_providers().get(dados["provedor"], {})
            chave = None if p.get("sem_chave") else ((os.environ.get(p["env"]) if p.get("env") else None) or get_saved_key(dados["provedor"]))
            tr = LLMTranslator("en", "pt-BR", dados["modelo"], chave, dados.get("api_base") or p.get("api_base") or None, provider=dados["provedor"])
            tr.test()
            r = {"ok": True}
        elif acao == "componentes":
            r = {k: {"installed": _tem(v["modulo"]), "mb": v["mb"], "pip": v["pip"]} for k, v in COMPONENTES.items()}
            from bookstudio.ebook.core import formats
            r["calibre"] = {"installed": bool(formats.find_calibre()) if _tem("platformdirs") else False}
        else:
            raise RuntimeError(f"ação desconhecida: {acao}")
        print(json.dumps({"ok": True, **r} if isinstance(r, dict) and "ok" not in r else r, ensure_ascii=False))
    except Exception as e:  # noqa: BLE001
        print(json.dumps({"ok": False, "error": str(e), "module": getattr(e, "name", None) if isinstance(e, ModuleNotFoundError) else None},
                         ensure_ascii=False))


if __name__ == "__main__":
    main()
