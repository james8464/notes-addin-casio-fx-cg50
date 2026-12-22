# Notes for the Casio fx-CG50

Read plain text on a Casio fx-CG50 and search across folders with **F2**. Headings and lists keep their formatting. Long lines of code can scroll sideways.

## Install

1. Download [NOTES.g3a from release 1.1.0](https://github.com/james8464/notes-addin-casio-fx-cg50/releases/download/v1.1.0/NOTES.g3a). The source ZIP contains the build tools. The compiled add-in is a separate download.
2. Connect the calculator in USB storage mode. Copy `NOTES.g3a` to the root of the storage drive.
3. Create a folder named `NOTES` alongside the add-in and copy your `.txt` files into it. Eject the drive and open **NOTES** from the calculator's main menu.

The browser starts in `NOTES`. It can read files in subfolders like these.

```
\fls0\NOTES\Maths\Pure\integration.txt
\fls0\NOTES\French\vocab.txt
\fls0\NOTES\CS\FloatingPoint\examples.txt
```

## Controls

### File browser

| Button | Action |
|--------|--------|
| `UP` / `DOWN` | Move selection |
| `EXE` or `F1` | Open folder / file |
| `F2` | Search all `.txt` files |
| `F6` or `EXIT` | Parent folder |
| `MENU` or `AC` | Quit |

### Text viewer

| Button | Action |
|--------|--------|
| `UP` / `DOWN` | Scroll line by line |
| `LEFT` / `RIGHT` | Horizontal scroll (unwrap wide lines) |
| `F3` | Page up |
| `F4` | Page down |
| `F1` | Next search match / next page |
| `F2` | Previous search match / previous page |
| `F5` | Find text in current file |
| `F6` or `EXIT` | Back to file browser |

## Features

- **Markdown formatting**: headings (`#`–`####`), bullets (`-` / `*`), numbered lists, blockquotes (`>`), horizontal rules (`---`)
- **Word wrapping**: ordinary prose wraps at word boundaries
- **Preserve mode**: code-like lines (long unbroken strings) display unwrapped; press `RIGHT` to shift view horizontally, `LEFT` to shift back
- **In-file search** (`F5`): case-insensitive, highlights matches, `F1`/`F2` to jump between hits
- **Search all files** (`F2` in browser): scans filenames, folder names, and file contents; results ranked by relevance (name match > content match > more hits = higher)
- **Search history**: last query is remembered; `UP`/`DOWN` in the search box recalls past queries
- **Long filenames**: auto-scroll marquee in the title bar
- **Viewing and search** — The viewer shows up to 16 KB or 768 wrapped lines, whichever comes first. Search reads the whole file and keeps the top 64 results. [Controls and search details](source/docs/NOTES_README.md)
- **System file filtering**: ignores `.DS_Store`, `._*`, `.Trashes`, etc.
- **Alphabetical sort**: folders listed before files

## Build from source

```bash
./source/compile notes
```

The build writes `calculator/NOTES.g3a` and requires Docker. See `source/tools/docker/Dockerfile.notes-source` for the cross-compiler image.
