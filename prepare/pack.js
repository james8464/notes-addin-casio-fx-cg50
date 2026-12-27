// This file runs unchanged on GitHub Pages, from disk and in the Node tests.
const NotePack = (() => {
  const fileBytes = 16383
  const rowsPerFile = 600
  const pageSize = 8
  const width = 32
  const substitutions = new Map(
    Object.entries({
      "\u00a0": " ",
      "\t": " ",
      "±": "+/-",
      "×": "x",
      "÷": "/",
      "−": "-",
      "‘": "'",
      "’": "'",
      "“": '"',
      "”": '"',
      "–": "-",
      "\u2014": "-",
      "•": "- ",
      "…": "...",
      "→": "->",
      "←": "<-",
      "⇒": "=>",
      "≠": "!=",
      "≤": "<=",
      "≥": ">=",
      ℕ: "N",
      ℚ: "Q",
      ℝ: "R",
      ℤ: "Z",
      "²": "^2",
      "³": "^3",
      "√": "sqrt",
      π: "pi",
    }),
  )
  function convert(input) {
    const changes = new Map()
    const problems = []
    let text = ""
    let line = 1
    for (const ch of input
      .replace(/^\uFEFF/, "")
      .replace(/\r\n?/g, "\n")
      .normalize("NFC")) {
      if (ch === "\n") line++
      if (/^[ -~\n]$/.test(ch)) {
        text += ch
        continue
      }
      const replacement =
        substitutions.get(ch) ?? ch.normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      if (/^[ -~]+$/.test(replacement)) {
        changes.set(ch, replacement)
        text += replacement
      } else {
        problems.push({ ch, line })
        text += "?"
      }
    }
    return { text, changes, problems }
  }

  // Approximate the variable-width PrintMini font. Keep indented code intact
  // and split ordinary text for the preview only. The file keeps the source lines.
  function wrap(raw) {
    if (/^(?: {4}|ghci>|>>>|\$ )/i.test(raw)) return [raw]
    let line = raw.trimStart()
    const rows = []
    while (line.length > width) {
      const space = line.lastIndexOf(" ", width)
      const cut = space > 0 ? space : width
      rows.push(line.slice(0, cut))
      line = line.slice(cut).trimStart()
    }
    rows.push(line)
    return rows
  }

  function split(text, name) {
    if (
      !/^[a-z0-9][a-z0-9_-]{0,23}$/i.test(name) ||
      /^(con|prn|aux|nul|com\d|lpt\d)$/i.test(name)
    ) {
      throw new Error(
        "Start the name with a letter or digit. Use up to 24 letters, digits, underscores or hyphens. Avoid reserved drive names.",
      )
    }
    if (!text.trim()) return []
    if (/[^ -~\n]/.test(text)) throw new Error("Convert to plain calculator text first.")
    const files = []
    const lines = text.split("\n")
    let start = 0
    while (start < lines.length) {
      let end = start,
        bytes = 0,
        rows = 0,
        boundary = start
      while (end < lines.length) {
        const line = lines[end]
        if (line.length > fileBytes)
          throw new Error("Line " + (end + 1) + " is too long. Add a line break.")
        const size = bytes + (end === start ? 0 : 1) + line.length
        const count = rows + wrap(line).length
        if (size > fileBytes || count > rowsPerFile) break
        if (
          (rows >= rowsPerFile * 0.7 || bytes >= fileBytes * 0.7) &&
          /^(?:#{1,4} |$)/.test(line)
        ) {
          boundary = line ? end : end + 1
        }
        rows = count
        bytes = size
        end++
      }
      if (end === start)
        throw new Error("Add a line break on line " + (start + 1) + " so it fits in the viewer.")
      if (end < lines.length && boundary > start) end = boundary
      const part = lines.slice(start, end)
      files.push({ text: part.join("\n"), rows: part.flatMap(wrap), first: start + 1, last: end })
      if (files.length > 80)
        throw new Error("More than 80 files. Split the source between folders.")
      start = end
    }
    return files.map((file, index) => ({
      ...file,
      name: name + (files.length > 1 ? "_" + String(index + 1).padStart(2, "0") : "") + ".txt",
    }))
  }

  // Store the small text files uncompressed so the download works offline.
  // ZIP offsets are measured in bytes. File paths and contents are ASCII.
  function checksum(data) {
    let crc = 0xffffffff
    for (const byte of data) {
      crc ^= byte
      for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0)
    }
    return (crc ^ 0xffffffff) >>> 0
  }
  function zip(files) {
    const encoder = new TextEncoder()
    const local = []
    const directory = []
    let offset = 0,
      size = 0
    for (const file of files) {
      if (!/^[a-z0-9_-]+\.txt$/i.test(file.name)) throw new Error("Invalid file name.")
      const name = encoder.encode("NOTES/" + file.name)
      const bytes = encoder.encode(file.text)
      const header = new Uint8Array(30)
      const h = new DataView(header.buffer)
      h.setUint32(0, 0x04034b50, true)
      h.setUint16(4, 20, true)
      h.setUint16(12, 33, true) // 1 January 1980, the first valid DOS date
      h.setUint32(14, checksum(bytes), true)
      h.setUint32(18, bytes.length, true)
      h.setUint32(22, bytes.length, true)
      h.setUint16(26, name.length, true)
      local.push(header, name, bytes)
      const entry = new Uint8Array(46)
      const view = new DataView(entry.buffer)
      view.setUint32(0, 0x02014b50, true)
      view.setUint16(4, 20, true)
      entry.set(header.subarray(4), 6)
      view.setUint32(42, offset, true)
      directory.push(entry, name)
      offset += header.length + name.length + bytes.length
      size += entry.length + name.length
    }
    const footer = new DataView(new ArrayBuffer(22))
    footer.setUint32(0, 0x06054b50, true)
    footer.setUint16(8, files.length, true)
    footer.setUint16(10, files.length, true)
    footer.setUint32(12, size, true)
    footer.setUint32(16, offset, true)
    return new Blob([...local, ...directory, footer], { type: "application/zip" })
  }
  return { convert, wrap, split, zip, pageSize, fileBytes, rowsPerFile }
})()

if (typeof module !== "undefined") module.exports = NotePack
