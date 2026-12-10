#!/bin/bash
cd "$(dirname "$0")"
DIR="$(pwd)"

echo "==================================================="
echo "  BookStudio - Installer (Linux)  "
echo "  Note: An active internet connection is required. "
echo "  Approximate download size: ~300MB                "
echo "==================================================="

if ! command -v node &> /dev/null; then
    echo "[ERROR] Node.js not found! Please install Node.js."
    exit 1
fi

if ! command -v python3 &> /dev/null; then
    echo "[ERROR] Python3 not found! Please install Python3."
    exit 1
fi

if ! command -v ffmpeg &> /dev/null; then
    echo "[WARNING] FFmpeg not found. Install it (e.g. sudo apt install ffmpeg) to export M4B, Opus, FLAC and WAV."
fi

echo "Installing Node.js dependencies..."
if ! node scripts/instalar.mjs || ! npm run build; then
    echo "[ERROR] Could not install the app libraries. Check your internet connection and run this installer again."
    exit 1
fi

echo "Installing Python dependencies..."
python3 -m pip install ebooklib beautifulsoup4 lxml pypdf pdfplumber mobi deep-translator langdetect mutagen edge-tts tqdm colorama faster-whisper

echo "Creating system shortcut..."
mkdir -p ~/.local/share/applications
cat << EOF > ~/.local/share/applications/bookstudio.desktop
[Desktop Entry]
Name=BookStudio
Exec=bash -c "cd '$DIR' && npx electron electron-main.cjs"
Icon=$DIR/public/icon.png
Terminal=false
Type=Application
Categories=Utility;
EOF

chmod +x ~/.local/share/applications/bookstudio.desktop

# Try to copy the shortcut to the desktop if it exists
if [ -d "$HOME/Desktop" ]; then
    cp ~/.local/share/applications/bookstudio.desktop "$HOME/Desktop/"
    chmod +x "$HOME/Desktop/bookstudio.desktop"
elif [ -d "$HOME/Área de Trabalho" ]; then
    cp ~/.local/share/applications/bookstudio.desktop "$HOME/Área de Trabalho/"
    chmod +x "$HOME/Área de Trabalho/bookstudio.desktop"
fi

echo "Installation complete! The 'BookStudio' application should now be in your system menu or desktop."

