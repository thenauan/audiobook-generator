# Changelog

All notable changes to **Audiobook Generator** — the free ebook to audiobook converter (EPUB, PDF, MOBI, AZW3, TXT → M4B, MP3).

[⬇️ Download the latest version](https://github.com/thenauan/audiobook-generator/releases/latest)

---

## [2.0.1] — 2026-12-10

### Fixed
- **Library:** when you scroll, the small title now appears in the center of the header, like on every other screen. The filter tabs shrink to icons to make room for it.

## [2.0.0] — 2026-12-10

**Audiobook Generator is now BookStudio**: audiobooks, e-book translation and conversion, and synced text in one app, with the same look and feel as the Audiobook Player.

### Added
- **Studio** (was Converter): drop e-books (EPUB, PDF, MOBI, AZW3, TXT, DOCX, FB2, RTF, ODT) or audiobooks (M4B, MP3, Opus, FLAC, WAV). The card's first tag chooses what to do, and the other tags change with the action and the file type:
  - E-books: create an audiobook, translate, convert the format or edit the metadata (series, publisher, ISBN…).
  - Audiobooks: convert the format (chapters, cover, metadata and synced text kept), create the synced text (audio and e-book, audio only or text only) or create an e-book from the audio.
  - A badge on the cover says whether it is an e-book or an audiobook. Format tags never offer the format the file already has.
- **E-book translation** with AI (Claude, GPT, Gemini, DeepSeek, Mistral, OpenRouter, Ollama) or free Google, keeping chapters and formatting. The estimated time and cost show in Conversion information, with a spending limit per book. Every passage is cached: pausing or retrying never pays twice.
- **Settings › Translation and AI**: default language and engine, provider and model, API keys in the system vault, connection test, spending limit and AI transcription.
- **Pause**: a card's ✕ pauses that job; Convert continues it.
- **Library** (was Converted): tabs in the header for Books, Audiobooks, E-books and Texts, each opening the full list sorted by "Sort by" with the side index. Books shows each book once with its types on the cover; a book with several versions opens its own page, with a card per file.
- **The book page** has buttons to generate the audiobook (when there is only an e-book), generate the synced text (when the audiobook has none) and edit the book's data in all its files at once.
- **Explore**: free e-books and audiobooks (Project Gutenberg, LibriVox) to download into the Studio, and e-books and audiobooks for sale (Apple Books), with the Player's filter in the header.
- "Always ask" for the default voice, format, translation language and translation engine.
- Sort by conversion date (with the exact time) and by file size; the year options say they are the publication year.
- Optional parts (AI transcription, AI translation, e-book tools) are installed the first time they are needed.
- Help topics for the Studio, audiobooks you already have, translating and converting e-books, and Explore.
- **Uninstaller** for Windows (also in Windows' Installed apps), macOS and Linux. It removes only the app; your books are kept.

### Changed
- New name and title: the app symbol with "Studio", in the Audiobook Player's lettering. Window, installer and shortcut are called BookStudio.
- In the desktop app, files are read straight from disk (no copy, even for audio files of several GB). Everything made from a book goes in one folder per book.
- The library item menu has "Use in the Studio" instead of "Generate text"; texts get the book's cover.
- Edit book options shows only what applies to the file and the action; "Edit metadata" makes the card's pencil stand out.
- The Studio's drop area moves in the app's colors (blue, green, red, yellow and black or white).

### Fixed
- The installer and the app could fail with a missing library or a locked folder (common inside OneDrive). They now check every library and repair the installation, and installer errors show the reason.
- Chapters of some M4B files were read with the wrong times.
- Square corners showed around covers on hover; edit fields were hard to see on the black background.

### Transition
- Same repository and automatic update. This version still ships the old launcher and installer names next to the new ones, so existing shortcuts keep working.

## [1.6.3] — 2026-11-13

### Added
- **What's new screen** after every update, like the Audiobook Player's, over the moving background.

### Changed
- **Start screens, the what's new screen and the drop area use your accent color** (blue by default) in the moving background, instead of fixed blue, red and green.
- **Settings buttons that open pop-ups or run actions** have the Player's highlight and shadow.
- **The new title everywhere:** the app symbol and "Generator" together, at the same height, on the welcome screen, What's new, Settings › System and the start screen.
- The moving background and the What's new list have their own light and dark tones for each accent color.

## [1.6.2] — 2026-11-13

### Changed
- **Settings rows, cards, buttons and pop-ups look exactly like the Audiobook Player** in light and dark mode: settings rows use the iOS gray fill (stronger on hover), and the glass, shadows, outlines, focus and sidebar match the Player.
- Light-mode accent blue is the Player's #0066CC.

## [1.6.1] — 2026-11-13

### Changed
- Other apps shows the current Audiobook Player icon.

## [1.6.0] — 2026-11-13

### Added
- **New app icon** in every place: window, taskbar, Dock, shortcuts, launchers and installers. Small sizes are drawn for each size, so the icon stays sharp in the taskbar and the window title.
- **New sidebar title:** the app symbol followed by "Generator", like the Audiobook Player.
- **"Loading e-book metadata…"** on the card while a book is being read; until title and author arrive, only Delete works and Convert waits.
- Confirmation before deleting a chapter marker in the metadata editor, growing from the button like the other confirmations.

### Changed
- **Same look and feel as the Audiobook Player:** iOS blue as the default accent (orange stays as an option, the other colors are softer), pure black dark mode and white light mode, the Player's glass, outlines and shadows, the system font, and the Player's press and hover springs on every button. Header buttons, buttons that open pop-ups and action buttons inside pop-ups grow on hover and have a shadow.
- **Faster metadata:** a reader is kept ready in the background, so title, author and cover show up in about 0.2 s instead of 1.5 s, and the whole book is read in about 0.5 s.
- Surfaces stand out from the background in both themes (light gray in light mode, iOS gray fill in dark mode), including the sidebar.
- Font size works like the Audiobook Player: Standard and Large (+20%). "Small" was the same size as Standard; it moves to Standard.
- "Close app" is a red pill with its name and closes right away, like in the Player.
- Pop-ups with a back button show "More options" on it and center their title. "Mais detalhes" is smaller and stays next to the button that opened it.
- Initial setup: the content scrolls under the buttons with a progressive blur, the description sits under the title, and on a voice the icon itself becomes the play button.
- Synopsis accepts up to 2,000 characters. In Converted, "See all" appears only with more than 6 items, and "Play snippet" is first in the audiobook options.
- Release notes in Settings show their section names in the app language ("Added", "Fixed"…), not in capitals.
- Launchers start the Electron installed in the app folder (faster, no terminal window), with `npx electron` as a fallback.

### Fixed
- Leftover outlines around title and author fields, the long-chapter notice and other items; group names in the genre pop-ups were all in capitals.
- A new version could open with the old interface or icon kept in the cache for up to an hour.

## [1.5.2] — 2026-11-11

### Fixed
- Version 1.5.1 was published with an invisible character at the start of `package.json`, which could stop the app from starting. Everything from 1.5.1 is included.

## [1.5.1] — 2026-11-11

### Added
- **Poetry books are split by poem:** each poem becomes a chapter with its title, also when the book has no chapters (EPUB with or without a table of contents, titles in bold, one poem per file, TXT). Untitled poems get their first line as title, numbered poems keep the number ("V. First line"), and each line of verse is its own line in the synced text.

### Fixed
- Poems with the same title ("Sonnet") or without a title were removed from the audiobook. Lines of verse were joined into one line in TXT files.
- **Subtitles no longer become chapters:** in books with chapters and subtitles inside them (in the table of contents or as headings), and in chapters divided by narrator, the subtitles stay inside their chapter. Books with parts and chapters keep their chapters.

## [1.5.0] — 2026-11-11

### Changed
- **Easier-to-read synced text:** words now show the punctuation of the book (`Hi!`, `so:`, `—Come`, `“Yes?”`), sentences that clearly ended without a period are split (a pause before a capital letter, or a period left in the middle of a line), and very long sentences are split at `;`, `:`, dashes or commas instead of filling a whole paragraph. Dialogue stays together ("—Are you coming? —she asked."), and names and abbreviations (Mr., Dr.) are not split. This applies to conversions and to "Generate text" in Converted.
- **Priority while the app is in front:** with the app window in front, the conversion runs at normal priority and with up to 32 voice connections; minimized or behind other windows, it goes back to below-normal priority and up to 20 connections, so you can keep using the computer. The app says this when a conversion starts. Lite mode is not affected.
- **Synced text now defaults to sentences and words together.** Settings saved under the old default move to the new one once.
- WAV no longer keeps the synced text inside the audio, where almost no player could read it: WAV and "One MP3 per chapter" always save it to the library folder, and the app says so.
- **Adaptive conversion by default, much faster:** voice connections tune themselves between 3 and 32 to what Microsoft's service handles at the moment (up while it keeps up, down on errors or slowness; retries no longer hold a connection while waiting, and the timeout follows the real time of each block). Audio steps use all CPU cores but one, at below-normal priority.
- **M4B assembled in parallel by chapter** (a 2 h 16 min book: 92 s → 16 s).
- Lite mode stays as the option for slower computers (one book at a time, 4 connections, lowest priority).
- **Lite mode moved to Settings › System and about**, and it now also removes the glow effects (halos behind the header title, glows around buttons and icons, the blurred entrance of cards and pop-ups), which looked like hard-edged color patches without the blur.

### Removed
- **Turbo mode:** the adaptive conversion already goes beyond it. Anyone who had it on moves to adaptive.

### Fixed
- **A book with Roman numerals in lowercase ("século xix") no longer fails** while preparing the text. Only valid numerals are converted ("século mil" stays as it is), and from now on a reading rule that fails leaves only that piece of text unchanged instead of stopping the conversion.
- On Windows, the conversion's lower priority (and the lowest one in Lite mode) was never applied because of a 64-bit call error. It works now.
- **Every audiobook now gets a narrator and a cover in the file:** the narrator falls back to the voice's name, and books without a cover get the generic cover shown in the app.
- The app now reads the finished file back and warns if a title, author, narrator, genre, year, cover or chapters could not be written.
- **Failures now say why in plain words:** a full disk, a file open in another program, no permission, no internet, not enough memory or an FFmpeg problem each get their own message.
- **A failed book offers clear choices:** Try again, Cancel and, when the translation failed, Continue without translating (the book is narrated in its own language, with a voice of that language).
- If the synced text fails, the audio is kept and the book offers Try again and Continue without the text: neither narrates the book again, and the file is replaced instead of creating a "(2)" copy.
- The WAV description no longer says it has no cover, and the help explains what each format can hold.
- Blocks with the same text no longer compete for the same temporary file, and a failed block write is retried.

### Added
- **The narrator no longer reads things literally, on any subject:** "Brasil x Noruega" is read as "contra" instead of "multiplicação", "3 x 1" as a score, "10 x 20 cm" as a size and "2 x 3 = 6" as math. The same goes for law (art. 5º, § 2º, inc. II, Lei nº 8.666/93), medicine and units with singular and plural (500 mg/dia, 1 ml, mmHg), recipes (1/2 xícara, ½), science (CO₂, 10⁶, x², ≥, π), Bible citations (Jo 3:16), academic references (p. 12, pp. 12-15, et al., op. cit.), finance (R$ 5 mi, p.p., US$), technology (C++, 16 GB), full dates, ordinals (1º, 2ª), times, Roman numerals, @names, #tags and links. Footnote marks, asterisks, dividers, invisible ebook characters and PDF ligatures no longer break the reading, and paragraphs in all capitals are read as normal text, keeping the acronyms. These rules cover Portuguese, English and Spanish, live in tables in `texto_falado.py`, and your pronunciation dictionary comes first.
- **Emojis are read by name** in the voice's language (⚽ → "bola de futebol"), in 13 languages; repeated emojis are read once, and in other languages they are skipped.
- **The whole interface in English, Spanish, Arabic and Russian:** texts written in Portuguese throughout the app are now translated on screen, including Help. English was translated by hand; Spanish, Arabic and Russian were translated automatically and may contain errors, which the app says in Settings and in a header notification.
- **Generate text in Converted** now follows the sentences/words choice from the settings.
- **Lite mode suggestion for weaker computers:** the app reads the processor (model and cores) and memory and, with 4 cores or fewer, less than 8 GB of RAM or an entry-level processor (Celeron, Pentium, Atom, Athlon…), recommends Lite mode: pre-selected in the initial setup, a "Recommended for this computer" badge with the computer's specs in Settings › System and about (where Lite mode now lives), and a one-time header notification for existing users. Developer mode: *Simulate weak computer*.
- **Automatic updates** (Settings › System and about): the app checks GitHub Releases when it opens and every 6 hours, downloads the zip for your system, installs it over the app folder (and runs `npm install` when dependencies change) and asks you to restart. It can be turned off.
- **Updates button**: check now, see the new version and its release notes, download and install, and restart — with progress.
- Every update notice (new version, downloading, installing, ready, error) appears in the header notifications; clicking it opens the updates panel.
- Developer mode: **Simulate update available** (version 9.9.9 with release notes; download, install and restart are simulated).
- Development folders (with `.git`) are never overwritten: they are told to use `git pull`.

## [1.4.0] — 2026-10-31

### Added
- **"Voice" audio quality, now the default:** MP3 96k and AAC 64k at 24 kHz (the voices' own sample rate) and Opus 40k. Same sound as "High" in files about half the size, and a faster final step. Users who never changed the quality move to "Voice" once.
- **MP3 without FFmpeg:** the chapters are concatenated in Python and chapters and cover go in the ID3 tags; without FFmpeg, other formats are converted to MP3 with a warning (no volume levelling or 1.5 s chapter pause).
- **Settings saved on disk** (`~/.audiobook-generator/settings.json`), loaded before the app opens: they no longer reset after closing the app or opening it in another window or port.
- Engine events and errors carry stable codes (`code`, `args`, `unitCode`) next to the Portuguese text, for other interfaces to translate.

### Fixed
- A missing FFmpeg no longer crashes the chapter step: it is skipped and the voice is kept as it came.

## [1.3.0] — 2026-10-31

### Fixed
- Voice sample buttons are white/gray (not the accent color), also while playing, and playing a sample no longer makes pop-ups and cards shake.
- Conversion progress updates are grouped and only the card that changed is redrawn.
- Converted audiobooks no longer appear twice in **Converted** (existing duplicates are removed when the app opens).
- Audiobook preview play/pause: only one preview plays at a time, the button turns into pause right away and a second click stops it — no more double playback or previews that can't be paused.
- The edit screen now shows when an audiobook has synchronized text (checked in the file itself: metadata and .lrc/.srt/.sync.json next to it).

### Added
- **Lite mode** (Settings › Interface and initial setup), for slower computers. It changes the interface **and** the conversion:
  - Interface: no background blur, opaque cards and pop-ups, still color backgrounds.
  - Conversion: one book at a time (the others wait "In queue"), 4 voice connections instead of 10, one FFmpeg at a time, one translation part at a time and the lowest CPU priority. Slower, same audio quality, and the computer stays free. Applies to conversions started after it is turned on.
  - Explained in Settings and in a new **Lite mode and Turbo mode** Help topic.
- **Turbo mode** (Settings › Conversion), for powerful computers: 12 voice connections instead of 10, one FFmpeg per CPU core (up to 8), 6 translation parts at a time and normal CPU priority. Faster, especially with several or long books, using more CPU and memory. Lite and Turbo are mutually exclusive.
- **Converted is saved on disk** (`~/.audiobook-generator/library.json`), the same for every window and port: converted audiobooks no longer disappear after closing and reopening the app.
- Audiobooks found in the save folder are **recovered in Converted with their embedded cover and metadata**: title, author, narrator, genre, subgenre, year, language, description, duration, chapters and synced text. Books recovered earlier with the generic cover are completed automatically.
- On first launch only the welcome screen and initial setup load; the rest of the app loads afterwards.
- Animations pause when the window is minimized, hidden or out of focus, and only cards visible on screen animate.
- The app opens in **optimized (production) mode**: the interface is compiled once (and again only after an update) instead of running in development mode; secondary screens load on demand with a loading icon.
- **More genres and subgenres** (38 genres, 42 subgenres), including **LGBTQIA+**, Sapphic and MLM romance, Queer fiction, LGBTQIA+ memoirs, Diversity & inclusion, Romantasy, Dark romance, Cozy mystery and more.
- **Several genres and subgenres per book**, separated by commas: pick as many as you want in the book card (the pop-up stays open) or tap them on the edit screen.
- **Cards follow the real cover:** the book color (animated background, border, progress bar and highlights) now comes from the cover image itself instead of a palette color.

### Changed
- **One progress percentage** for the whole book (reading, translation, narration, volume, final file and text), always moving forward; the step text no longer shows its own percentage.
- Next to the time remaining, the count of the current step: parts narrated, chapters with volume adjusted, chapters in the M4B, chapter files generated or text chunks translated.
- **Time remaining** follows the real pace of the conversion and keeps adjusting (recent pace + average pace, smoothed).
- Publication **year** is read from the ebook and written to the audiobook (MP3, M4B, FLAC, Opus).
- **Round desktop icon** (Windows, macOS and app window).

---

## [1.2.0] — 2026-10-30

### Supported formats
- **Input:** EPUB, PDF (with selectable text), MOBI, **AZW / AZW3 / PRC (Kindle, without DRM)** and TXT — Kindle files can now be chosen in the file picker and dropped in the Converter.
- **Output:** **M4B is now the default format** (one file with chapters and cover). MP3 (single file or one per chapter), Opus, FLAC and WAV are still available, with Standard, High or Maximum quality.
- **Synced text:** .lrc, .srt and .sync.json, now split **by sentence, word by word, or both**.

### Voices and languages
- **313 Microsoft neural voices in 73 languages** (was 39 voices): books can be narrated in any language that has a voice, even if the interface is not in that language — French, German, Italian, Japanese, Chinese, Korean, Greek, Swedish, Polish, Turkish, Hindi and many more.
- **Voice samples for every voice** in Portuguese, English, Spanish, Arabic and Russian (131 voices), with a play button that appears when you hover a voice.
- Voice lists show the book's language first; "Voices in other languages" opens all the others, grouped by language.
- Language detection by code or name in any language ("el", "Greek", "Grego", "Ελληνικά"); generic chapter titles are written in the book's language (about 25 languages) or as plain numbers.
- Voices that Microsoft lists but no longer serves are left out, so a conversion never starts with a broken voice.

### Translation
- New language tag on each book: **Fix language** (choose or type the right one) and **Translate to** (Portuguese, English, Spanish, Arabic or Russian).
- More reliable translation through Google's public translation endpoint, with cache and automatic retries.

### Conversion
- All books in a batch now advance **at the same time** (the voice connections are shared evenly).
- **Real download speed** on each card, and progress until the very end: chapters narrated, chapter volume adjustment and final file assembly with FFmpeg's real percentage.
- Conversions run at low priority, in the background and **without opening console windows**; Ctrl+C or closing a console no longer interrupts them.
- The same book can't be converted twice at once (a lock prevents two app windows from competing for the same files).
- Ebooks load faster: cover, title and author appear first, then the chapters; several books are read in a queue, with automatic retries.
- Large books with big covers no longer fail when sent to the converter.

### Errors
- Error messages are complete and **selectable**, with **"View details"** (step, error type, technical log) and **"Copy error"**.
- **"Retry all"** button when one or more conversions fail.
- Clear message when the app's local service is not running.

### First launch
- New **welcome screen** and **initial setup in pages**: Interface, Conversion, Text and Storage & folders — everything fits on screen, no scrolling.
- If no save folder is chosen, the app creates **Documents/Audiobook Generator** automatically. "View folder" opens it from Settings.

### Library and interface
- Deleting an audiobook or text in **Converted** sends its files to the **Recycle Bin** (recoverable).
- 42 cover and highlight colors (was 24), grouped by hue.
- Captions in Settings options, larger pop-up titles, cleaner highlights without outlines, settings names in sentence case.
- Developer mode only appears in search (//dev) and turns on when an option is chosen.
- New app icon and new Audiobook Player icon.
- Help: new **Voices and languages** topic and updated guides.
- The app no longer reloads by itself when left in the background.

---

## [1.1.0] — 2026-10-26

- New interface: side menu, pop-ups that grow from their buttons, light and dark themes, interface in Portuguese, English, Spanish, Arabic and Russian.
- Audio formats M4B, MP3, Opus, FLAC and WAV (single file with chapters and cover, or one MP3 per chapter) with Standard, High or Maximum quality.
- Synced text during conversion or later, from the book + audio or from the audio alone, saved in the audio metadata, in the library folder, or both.
- Converted library with multi-select delete, confirmations with covers, and sorting.
- First launch with welcome and initial setup; Help with step-by-step guides, features and FAQ; Other Apps with Audiobook Player.
- Chapter detection rewritten (table of contents, headings, PDF bookmarks), text cleanup for narration and resumable conversions.

## [1.0.0] — 2026-09-02

- Standardized executables and new installer for Windows, macOS and Linux.

[1.2.0]: https://github.com/thenauan/audiobook-generator/releases/tag/1.2.0
[1.1.0]: https://github.com/thenauan/audiobook-generator/releases/tag/1.1.0
[1.0.0]: https://github.com/thenauan/audiobook-generator/releases/tag/1.0.0
