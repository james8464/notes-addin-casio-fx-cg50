# Reading notes on the fx-CG50

`NOTES.g3a` opens plain text files. Edit your notes on your computer and copy them back to the calculator. Images and rich text aren’t supported.

## Folder Layout

Create a top-level folder called `NOTES` in calculator storage. Copy all note folders and `.txt` files inside it.

The app starts at:

`\\fls0\\NOTES\\`

It cannot browse or search outside this folder.

Example:

```text
\\fls0\\NOTES\\Maths\\Pure\\integration.txt
\\fls0\\NOTES\\Maths\\Stats\\normal.txt
\\fls0\\NOTES\\CS\\FloatingPoint\\examples.txt
```

## Controls

Main browser:

- `UP/DOWN`: move selection.
- `EXE` or `F1`: open selected folder/text file.
- `F2`: search all text files.
- `F6` or `EXIT`: parent folder.
- `MENU` or `AC`: quit.

Text viewer:

- `UP/DOWN`: scroll.
- `PAGEUP` or `F3`: page up.
- `PAGEDOWN` or `F4`: page down.
- `LEFT/RIGHT`: horizontal scroll for wide lines and tables.
- `F1`: next search match if searching, otherwise next page.
- `F2`: previous search match if searching, otherwise previous page.
- `F5`: enter a new search inside the current file.
- `F6`, `EXIT`, or `AC`: back.

## Finding a note

Press `F2` in the browser to search paths, filenames and the contents of every `.txt` file under `\\fls0\\NOTES\\`. Press it again to edit the previous query.

For example, a search for `normal` might list `normal.txt` above `notes.txt (3)`. The first file matches by name. The second contains three matches. Filename matches rank highest, followed by folder names. Earlier and repeated hits in the text improve a file’s rank.

Search reads past the viewer’s limit of 16 KB or 768 displayed lines. If you find a file but can’t see the match, [split it into shorter notes](https://james8464.github.io/notes-addin-casio-fx-cg50/prepare/) on your computer. Check each numbered file before copying it to the calculator.

Search result controls:

- `UP/DOWN`: move through ranked results.
- `EXE` or `F1`: open the selected result.
- `F2`: start a new search with the previous query pre-filled.
- `PAGEUP` or `F3`: jump up through results.
- `PAGEDOWN` or `F4`: jump down through results.
- `F6`, `EXIT`, or `AC`: return to the folder browser.

Opening a content result opens the file and jumps to the first displayed matching line. `F1` and `F2` then move between matches without asking for the query again.

## Text Display

Text is rendered with a deliberately small markdown-like formatter using the calculator mini font. This keeps the viewer predictable and avoids spacing issues on the fx-CG50 screen.

The viewer:

- shows the current folder/file name in the top title bar,
- recognises nested headings from `# heading` through `#### heading` and styles each level differently,
- recognises `- item` and `* item` bullets,
- recognises numbered lists such as `1. item` or `1) item`,
- recognises quote/callout lines beginning `> text`,
- recognises simple divider lines such as `---`,
- wraps ordinary lines at word boundaries,
- preserves indentation,
- turns tabs into spaces,
- keeps table-like/code lines unwrapped,
- supports horizontal scrolling for wide lines and tables with `LEFT/RIGHT`, including snapping to the final reachable offset,
- colours the matched search text directly,
- does not show line numbers in the file viewer.

`F1/F2` move between search matches when a search is active. Otherwise, they page down/up.

Table-like lines are detected when a line contains explicit column separators such as tabs, multiple `|` characters, or ASCII table borders. Ordinary prose with commas or repeated spaces is not treated as a table.

Formatter design:

- one file read into a fixed-size buffer,
- one pass over the file to split display lines,
- word wrapping by `PrintMini` preview width,
- 17 px display rows with 9 visible rows, matching common fx-CG `PrintMini` text-area spacing,
- no per-word background redraws,
- wide-line horizontal scroll is capped by visible mini-font width, with a small right margin for the physical fx-CG screen,
- all search/file searches use linear KMP matching,
- file-content search scans the same normalised text that the viewer displays,
- in-file search tracks source lines, so hits inside horizontally scrolled table/code lines open on the correct source line,
- common UTF-8 note characters are normalised to calculator-safe ASCII before display, e.g. smart quotes, long dashes, arrows, ellipses, bullets, and common set symbols.

The folder browser ignores calculator/macOS system files such as `.DS_Store`, `.Trashes`, `.fseventsd`, and `._*.txt` AppleDouble files. Folders are shown before files, and entries are sorted alphabetically.

## Search Algorithm

A match can start at the end of one 16 KB chunk and finish in the next. Knuth–Morris–Pratt (KMP) keeps track of how much of the query has matched, so the search can continue without reading the previous chunk again.

The browser lowercases the query and builds its prefix table once. For a query of length `m`, this takes `O(m)` time. Matching takes `O(n)` time across `n` path characters and text bytes.

For each file, the search records the first matching line and caps the contribution of repeated hits to the score. It keeps scanning after finding 64 results because a later file can outrank an earlier one.

References:

- KMP/prefix-function: https://cp-algorithms.com/string/prefix-function.html
- KMP worst-case: https://www.geeksforgeeks.org/dsa/kmp-algorithm-for-pattern-searching/
- BMH worst-case comparison: https://www.boost.org/doc/libs/latest/libs/algorithm/doc/html/the_boost_algorithm_library/Searching/BoyerMooreHorspool.html
- fx-CG add-in text rendering inspiration: https://github.com/Konsl/utilities-fxcg50

## Limits

- Search depth is capped to avoid runaway traversal.
- Result list is capped at 64 ranked results.
- Opened text is cached up to 16 KB for viewing.
- Very long text files can be opened only up to the viewer buffer, but all-file search scans the full file contents in chunks.
- The viewer stores up to 768 displayed lines after wrapping.
