const get = (id) => document.getElementById(id)
const source = get("source")
const nameField = get("name")
const part = get("part")
const example = [
  "# Binary search",
  "Start with a sorted list.",
  "",
  "## Find 11",
  "2  3  7  9  11  14  20",
  "- Start at the middle (9).",
  "- 11 > 9 so look to the right.",
  "- Check 14, then 11.",
  "",
  "## In pseudocode",
  "    low ← 1",
  "    high ← LENGTH(items)",
  "    WHILE low ≤ high",
  "        mid ← (low + high) DIV 2",
  "        IF items[mid] = target THEN",
  "            RETURN mid",
  "        ELSE IF items[mid] < target THEN",
  "            low ← mid + 1",
  "        ELSE",
  "            high ← mid - 1",
  "        ENDIF",
  "    ENDWHILE",
  "    RETURN -1",
].join("\n")
let files = [],
  page = 0,
  blocked = false
function show() {
  const file = files[part.selectedIndex]
  const pages = file ? Math.ceil(file.rows.length / NotePack.pageSize) : 0
  get("prev").disabled = page <= 0
  get("next").disabled = page + 1 >= pages
  get("single").disabled = get("all").disabled = blocked || !file
  get("title").textContent = file?.name || "NOTES"
  get("counter").textContent = pages ? "Page " + (page + 1) + " / " + pages : ""
  get("exact").textContent = file?.text ?? ""
  get("stats").textContent = file
    ? "Source lines " +
      file.first +
      " to " +
      file.last +
      " · " +
      file.text.length.toLocaleString("en-GB") +
      " bytes · about " +
      file.rows.length +
      " display lines"
    : "Add some text for a preview."
  const screen = get("preview")
  screen.replaceChildren()
  screen.scrollLeft = 0
  if (!file) return
  for (const text of file.rows.slice(page * NotePack.pageSize, (page + 1) * NotePack.pageSize)) {
    const row = document.createElement("div")
    if (/^#{1,4} /.test(text)) row.className = "heading"
    row.textContent = text.replace(/^#{1,4} /, "")
    screen.append(row)
  }
}
function update() {
  const { text, changes, problems } = NotePack.convert(source.value)
  get("error").textContent = ""
  get("conversion").textContent = changes.size
    ? "Replacements include " +
      [...changes]
        .slice(0, 12)
        .map(([a, b]) => (a === "\t" ? "tab" : a) + " to " + (b === " " ? "space" : b))
        .join(", ") +
      "."
    : ""
  blocked = problems.length > 0
  if (blocked) {
    const { ch, line } = problems[0]
    get("error").textContent =
      "Check line " +
      line +
      ". Replace " +
      JSON.stringify(ch) +
      " before downloading. The preview uses ? for unsupported characters (" +
      problems.length +
      ")."
  }
  files = []
  try {
    files = NotePack.split(text, nameField.value)
  } catch (error) {
    get("error").textContent = error.message
  }
  part.replaceChildren(
    ...files.map(
      (file, i) => new Option(file.name + " (" + (i + 1) + " of " + files.length + ")", i),
    ),
  )
  part.disabled = !files.length
  page = 0
  show()
}
function load(text, name) {
  if (text.length > source.maxLength) {
    get("error").textContent = "Choose a shorter file, up to 250,000 characters."
    return
  }
  if (
    source.value &&
    source.value !== example &&
    !confirm("Replace the current text? Download a copy first if you need it.")
  )
    return
  source.value = text
  nameField.value = name
  update()
}
get("sample").onclick = () => load(example, "search")
get("open").onclick = () => get("file").click()
get("file").onchange = async (event) => {
  const file = event.target.files[0]
  event.target.value = ""
  if (!file) return
  try {
    if (file.size > 1000000) throw new Error()
    const text = new TextDecoder("utf-8", { fatal: true }).decode(await file.arrayBuffer())
    const name = file.name
      .replace(/\.[^.]+$/, "")
      .replace(/[^a-z0-9_-]/gi, "_")
      .replace(/^[-_]+/, "")
      .slice(0, 24)
    load(text, name || "notes")
  } catch {
    get("error").textContent = "Choose a UTF-8 text file up to 1 MB and 250,000 characters."
  }
}
source.oninput = nameField.oninput = update
part.onchange = () => {
  page = 0
  show()
}
get("prev").onclick = () => {
  page--
  show()
}
get("next").onclick = () => {
  page++
  show()
}
function save(blob, name) {
  const link = document.createElement("a")
  link.href = URL.createObjectURL(blob)
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 2000)
}
get("single").onclick = () => {
  const file = files[part.selectedIndex]
  save(new Blob([file.text], { type: "text/plain" }), file.name)
}
get("all").onclick = () => save(NotePack.zip(files), "NOTES.zip")
if (source.value) update()
else load(example, "search")
