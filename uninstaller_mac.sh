#!/bin/bash
# Removes BookStudio: the app's files (a fixed list), its shortcuts and, if you want, its settings.
# Your audiobooks, e-books and texts are kept, and so are Node.js, Python and FFmpeg.
cd "$(dirname "$0")" || exit 1
if ! grep -q '"audiobook-generator"' package.json 2>/dev/null; then
    echo "[ERROR] This folder does not look like BookStudio. Nothing was removed."; exit 1
fi
read -r -p "Uninstall BookStudio from $(pwd)? [y/N] " r
case "$r" in [yY]*) ;; *) echo "Cancelled."; exit 0;; esac
read -r -p "Also delete settings and the Library list? [y/N] " s

for d in "$HOME/Desktop" "$HOME/Área de Trabalho" "$HOME/.local/share/applications"; do
    rm -f "$d/bookstudio.desktop"
done
[ "$(uname)" = "Darwin" ] && rm -rf "$HOME/Desktop/BookStudio.app"
case "$s" in [yY]*)
    rm -rf "$HOME/.audiobook-generator" "$HOME/.config/audiobook-generator" "$HOME/Library/Application Support/audiobook-generator";;
esac
rm -rf node_modules dist
if [ ! -d .git ]; then
    rm -rf src public scripts bookstudio build_tools uploads __pycache__ "Audiobook Generator with AI (Mac).app"
    rm -f audio_output.py book_structure.py capa_generica.py converter.py ebook_audiobook_converter.py extract_metadata.py \
        inject_metadata.py library_scan.py sync_audiobook.py sync_text_tools.py texto_falado.py updater.py emojis_fala.json \
        metadata.json electron-main.cjs preload.cjs index.html package.json package-lock.json server.ts server.mjs \
        tsconfig.json vite.config.ts README.md CHANGELOG.md .gitignore .reiniciar installer_linux.sh installer_mac.sh \
        "Audiobook Generator with AI (Linux)" uninstaller_mac.sh uninstaller_linux.sh
    here="$(pwd)"; cd .. && rmdir "$here" 2>/dev/null
fi
echo "BookStudio was uninstalled."
