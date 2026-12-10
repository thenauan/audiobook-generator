"""Grava no próprio arquivo de áudio os dados editados no app: título, autor, gênero, narrador, idioma, ano, sinopse,
capa e os títulos dos capítulos. Nada é recodificado: as tags são reescritas e, no M4B, os capítulos são trocados
remontando o arquivo com cópia direta do áudio (FFmpeg -c copy).

Formatos: MP3 (ID3), M4B/M4A/MP4, FLAC, Opus/OGG (Vorbis comments) e WAV (ID3 dentro do WAV).
Uso: python inject_metadata.py dados.json  ->  imprime {"success", "fileUpdated", "message" | "error"}
"""
import base64
import json
import os
import subprocess
import sys
import tempfile

NO_WINDOW = 0x08000000 if os.name == "nt" else 0


def _capa(cover):
    """(bytes, mime) da capa nova; ignora endereços que não são imagem e capas genéricas em SVG."""
    if not cover or not isinstance(cover, str):
        return None, None
    try:
        if cover.startswith("data:"):
            header, encoded = cover.split(",", 1)
            if "svg" in header:
                return None, None
            return base64.b64decode(encoded), ("image/png" if "image/png" in header else "image/jpeg")
        if os.path.exists(cover):
            with open(cover, "rb") as f:
                return f.read(), ("image/png" if cover.lower().endswith(".png") else "image/jpeg")
    except Exception as e:  # noqa: BLE001
        print(f"Aviso ao ler a capa: {e}", file=sys.stderr)
    return None, None


def _capitulos_do_arquivo(caminho):
    """[(início, fim, título)] pelo ffprobe (vazio sem FFmpeg ou sem capítulos)."""
    try:
        r = subprocess.run(["ffprobe", "-v", "error", "-show_chapters", "-of", "json", caminho],
                           capture_output=True, text=True, encoding="utf-8", creationflags=NO_WINDOW, timeout=60)
        return sorted((float(c["start_time"]), float(c["end_time"]), (c.get("tags") or {}).get("title", ""))
                      for c in json.loads(r.stdout or "{}").get("chapters", []))
    except Exception:  # noqa: BLE001
        return []


def _capitulos_novos(caminho, data):
    """Os capítulos que o arquivo deve ter [(início, fim, título)], ou None se nada muda.
    - Com início e fim vindos do app (capítulos excluídos/juntados): a lista inteira, se for válida;
    - só com títulos: os tempos do arquivo com os títulos novos (mesma quantidade)."""
    pedidos = data.get("chapters") or []
    caps = _capitulos_do_arquivo(caminho)
    if not caps or not pedidos:
        return None
    novos = None
    try:
        if all(isinstance(c.get("start"), (int, float)) and isinstance(c.get("end"), (int, float)) for c in pedidos):
            novos = [(float(c["start"]), float(c["end"]), str(c.get("title") or "").strip() or f"Capítulo {n}")
                     for n, c in enumerate(pedidos, 1)]
            ok = all(f > i >= 0 for i, f, _ in novos) and all(a[1] <= b[0] + 0.01 for a, b in zip(novos, novos[1:])) \
                and novos[-1][1] <= caps[-1][1] + 1
            if not ok:
                novos = None
    except (TypeError, ValueError, AttributeError):
        novos = None
    if novos is None:
        titulos = [str((c or {}).get("title") or "").strip() for c in pedidos]
        if len(titulos) != len(caps):
            return None
        novos = [(i, f, t or antigo) for (i, f, antigo), t in zip(caps, titulos)]
    iguais = len(novos) == len(caps) and all(abs(a[0] - b[0]) < 0.01 and abs(a[1] - b[1]) < 0.01 and a[2] == b[2] for a, b in zip(novos, caps))
    return None if iguais else novos


def _hms(seg):
    ms = int(round(seg * 1000))
    return f"{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d}.{ms % 1000:03d}"


def _m4b_capitulos(caminho, novos):
    """Grava no M4B a lista de capítulos [(início, fim, título)], remontando o arquivo sem recodificar."""
    from mutagen.mp4 import MP4
    tags_antes = dict(MP4(caminho).tags or {})
    esc = lambda s: s.replace("\\", "\\\\").replace("=", "\\=").replace(";", "\\;").replace("#", "\\#").replace("\n", " ")
    pasta = os.path.dirname(os.path.abspath(caminho))
    with tempfile.TemporaryDirectory(prefix="bookstudio-meta-") as tmp:
        meta = os.path.join(tmp, "capitulos.txt")
        with open(meta, "w", encoding="utf-8") as f:
            f.write(";FFMETADATA1\n")
            for ini, fim, titulo in novos:
                f.write(f"[CHAPTER]\nTIMEBASE=1/1000\nSTART={int(round(ini * 1000))}\nEND={int(round(fim * 1000))}\ntitle={esc(titulo)}\n\n")
        saida = os.path.join(pasta, f".{os.path.basename(caminho)}.bookstudio-tmp.m4b")
        r = subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", caminho, "-i", meta, "-map", "0:a",
                            "-map_chapters", "1", "-c", "copy", "-movflags", "+faststart", "-f", "mp4", saida],
                           capture_output=True, text=True, encoding="utf-8", errors="replace", creationflags=NO_WINDOW)
        if r.returncode != 0 or not os.path.exists(saida):
            try:
                os.remove(saida)
            except OSError:
                pass
            raise RuntimeError(f"FFmpeg não conseguiu trocar os capítulos: {r.stderr[-300:]}")
        # As tags (e a capa) de antes voltam; as novas são gravadas logo depois
        novo = MP4(saida)
        if novo.tags is None:
            novo.add_tags()
        for k, v in tags_antes.items():
            novo.tags[k] = v
        novo.save()
        os.replace(saida, caminho)
    return True


def inject_metadata(data):
    file_path = data.get("filePath")
    if not file_path or not os.path.exists(file_path):
        return {"success": False, "error": f"Arquivo não encontrado: {file_path}", "fileUpdated": False}

    title = str(data.get("title") or "").strip()
    author = str(data.get("author") or "").strip()
    genre = str(data.get("genre") or "").strip()
    subgenre = str(data.get("subgenre") or "").strip()
    combined_genre = f"{genre}, {subgenre}" if (genre and subgenre) else (genre or subgenre)
    narrator = str(data.get("narrator") or "").strip()
    language = str(data.get("language") or "").strip()
    year = str(data.get("year") or "").strip()
    description = str(data.get("description") or "").strip()
    cover_bytes, cover_mime = _capa(data.get("cover"))
    novos = _capitulos_novos(file_path, data)
    ext = os.path.splitext(file_path)[1].lower()
    capitulos_trocados = False

    try:
        if ext in (".mp3", ".wav"):
            from mutagen.id3 import APIC, CHAP, COMM, CTOC, TALB, TCOM, TCON, TDRC, TIT2, TLAN, TPE1, TPE2, TXXX
            if ext == ".mp3":
                from mutagen.mp3 import MP3 as Arquivo
            else:
                from mutagen.wave import WAVE as Arquivo
            audio = Arquivo(file_path)
            if audio.tags is None:
                audio.add_tags()
            tags = audio.tags
            if title:
                tags.setall("TIT2", [TIT2(encoding=3, text=title)])
                tags.setall("TALB", [TALB(encoding=3, text=title)])
            if author:
                tags.setall("TPE1", [TPE1(encoding=3, text=author)])
                tags.setall("TPE2", [TPE2(encoding=3, text=author)])
            if combined_genre:
                tags.setall("TCON", [TCON(encoding=3, text=combined_genre)])
            if narrator:
                tags.setall("TCOM", [TCOM(encoding=3, text=narrator)])
                tags.add(TXXX(encoding=3, desc="Narrator", text=narrator))
            if language:
                tags.setall("TLAN", [TLAN(encoding=3, text=language)])
            if year:
                tags.setall("TDRC", [TDRC(encoding=3, text=year)])
            if description:
                tags.add(COMM(encoding=3, lang="por", desc="description", text=description))
                tags.add(COMM(encoding=3, lang="por", desc="", text=description))
            if cover_bytes:
                tags.delall("APIC")
                tags.add(APIC(encoding=3, mime=cover_mime, type=3, desc="Cover", data=cover_bytes))
            # Capítulos (CHAP + CTOC): a lista inteira é regravada
            if novos:
                tags.delall("CHAP")
                tags.delall("CTOC")
                ids = []
                for n, (ini, fim, titulo) in enumerate(novos, 1):
                    cid = f"ch{n}"
                    ids.append(cid)
                    tags.add(CHAP(element_id=cid, start_time=int(round(ini * 1000)), end_time=int(round(fim * 1000)),
                                  sub_frames=[TIT2(encoding=3, text=titulo)]))
                tags.add(CTOC(element_id="toc", flags=3, child_element_ids=ids, sub_frames=[TIT2(encoding=3, text="Chapters")]))
                capitulos_trocados = True
            if ext == ".mp3":
                audio.save(v2_version=3)
            else:
                audio.save()

        elif ext in (".m4b", ".m4a", ".mp4"):
            from mutagen.mp4 import MP4, MP4Cover
            if novos:
                capitulos_trocados = _m4b_capitulos(file_path, novos)
            audio = MP4(file_path)
            if audio.tags is None:
                audio.add_tags()
            tags = audio.tags
            if title:
                tags["\xa9nam"] = [title]
                tags["\xa9alb"] = [title]
            if author:
                tags["\xa9ART"] = [author]
                tags["aART"] = [author]
            if combined_genre:
                tags["\xa9gen"] = [combined_genre]
            if narrator:
                tags["\xa9wrt"] = [narrator]
            if year:
                tags["\xa9day"] = [year]
            if description:
                tags["desc"] = [description]
                tags["\xa9cmt"] = [description]
            if cover_bytes:
                fmt = MP4Cover.FORMAT_PNG if cover_mime == "image/png" else MP4Cover.FORMAT_JPEG
                tags["covr"] = [MP4Cover(cover_bytes, imageformat=fmt)]
            audio.save()

        elif ext in (".flac", ".opus", ".ogg", ".oga"):
            if ext == ".flac":
                from mutagen.flac import FLAC as Arquivo
            elif ext == ".opus":
                from mutagen.oggopus import OggOpus as Arquivo
            else:
                from mutagen.oggvorbis import OggVorbis as Arquivo
            from mutagen.flac import Picture
            audio = Arquivo(file_path)
            if audio.tags is None:
                audio.add_tags()
            for chave, valor in (("title", title), ("album", title), ("artist", author), ("albumartist", author),
                                 ("genre", combined_genre), ("composer", narrator), ("narrator", narrator),
                                 ("language", language), ("date", year), ("description", description), ("comment", description)):
                if valor:
                    audio[chave] = [valor]
            if cover_bytes:
                pic = Picture()
                pic.type, pic.mime, pic.desc, pic.data = 3, cover_mime, "Cover", cover_bytes
                if ext == ".flac":
                    audio.clear_pictures()
                    audio.add_picture(pic)
                else:
                    audio["metadata_block_picture"] = [base64.b64encode(pic.write()).decode("ascii")]
            if novos:
                for k in [k for k in audio.keys() if k.upper().startswith("CHAPTER")]:
                    del audio[k]
                for n, (ini, _fim, titulo) in enumerate(novos):
                    audio[f"CHAPTER{n:03d}"] = [_hms(ini)]
                    audio[f"CHAPTER{n:03d}NAME"] = [titulo]
                capitulos_trocados = True
            audio.save()

        else:
            return {"success": False, "fileUpdated": False, "error": f"O formato {ext or 'sem extensão'} não guarda esses dados no arquivo."}
    except Exception as err:  # noqa: BLE001
        return {"success": False, "fileUpdated": False, "error": f"Não foi possível gravar no arquivo: {err}"}

    msg = "Dados gravados no arquivo." + (" Capítulos atualizados." if capitulos_trocados else "")
    return {"success": True, "fileUpdated": True, "chaptersUpdated": capitulos_trocados, "message": msg}


if __name__ == "__main__":
    try:
        sys.stdout.reconfigure(encoding="utf-8")
    except Exception:  # noqa: BLE001
        pass
    if len(sys.argv) < 2:
        print(json.dumps({"success": False, "error": "Argumento de dados ausente"}))
        sys.exit(1)
    arg = sys.argv[1]
    try:
        if os.path.exists(arg):
            with open(arg, "r", encoding="utf-8") as f:
                data = json.load(f)
        else:
            data = json.loads(arg)
        print(json.dumps(inject_metadata(data), ensure_ascii=False))
    except Exception as e:  # noqa: BLE001
        print(json.dumps({"success": False, "error": str(e)}, ensure_ascii=False))
        sys.exit(1)
