const assert = require("node:assert/strict")
const { test } = require("node:test")
const { readFileSync } = require("node:fs")
const { join } = require("node:path")
const { spawnSync } = require("node:child_process")
const { split, convert, wrap, zip, fileBytes, rowsPerFile, pageSize } = require("./pack.js")

test("the exported files fit within the limits in the calculator source", () => {
  const app = readFileSync(join(__dirname, "../source/apps/notes/notes_app.cc"), "utf8")
  function limit(name) {
    return Number(app.match(new RegExp("static const int " + name + " = ([0-9]+);"))[1])
  }
  assert.equal(fileBytes, limit("FILE_BUF_SIZE") - 1)
  assert.ok(rowsPerFile < limit("MAX_VIEW_LINES"))
  assert.equal(pageSize, limit("PAGE_LINES"))
})
test("converts maths symbols and newlines, and reports anything it can't display", () => {
  const { text, changes, problems } = convert("\uFEFFcafé\t≤ π²\r\nx ← 2 × y\r😀")
  assert.equal(text, "cafe <= pi^2\nx <- 2 x y\n?")
  assert.equal(changes.get("é"), "e")
  assert.deepEqual(problems, [{ ch: "😀", line: 3 }])
  assert.equal(convert("N ∈ ℕ").problems.length, 1)
})
test("preview wraps ordinary prose but keeps code available for horizontal scrolling", () => {
  assert.deepEqual(wrap("this line just exceeds thirty two characters"), [
    "this line just exceeds thirty",
    "two characters",
  ])
  const code = "    " + "a".repeat(70)
  assert.deepEqual(wrap(code), [code])
  assert.deepEqual(wrap(""), [""])
})
test("a file of 16,383 bytes fits and larger files split between lines", () => {
  const input = "    " + "x".repeat(fileBytes - 4)
  assert.equal(split(input, "test")[0].text, input)
  assert.throws(() => split(input + "x", "test"), /Line 1/)
  const result = split(input + "\nnext line", "test")
  assert.deepEqual(
    result.map((f) => f.name),
    ["test_01.txt", "test_02.txt"],
  )
  assert.equal(result.map((f) => f.text).join("\n"), input + "\nnext line")
})
test("prefers headings near a page limit and preserves every source line", () => {
  const input = "word\n".repeat(500) + "## Next\n" + "two\n".repeat(950)
  const files = split(input, "topic")
  assert.equal(files[0].last, 500)
  assert.equal(files[1].first, 501)
  assert.equal(files.map((file) => file.text).join("\n"), input)
  assert.ok(files.every((file) => file.rows.length <= rowsPerFile && file.text.length <= fileBytes))
})
test("long notes split on either limit and retain all lines", () => {
  let state = 15
  const next = () => (state = (state * 16807) % 2147483647)
  const text = Array.from({ length: 3200 }, () =>
    ["a", "b ", "    c", "", "## Topic "][next() % 5].repeat(next() % 40),
  ).join("\n")
  const files = split(text, "lesson")
  assert.equal(files.map((file) => file.text).join("\n"), text)
  assert.ok(files.length > 2)
  for (const file of files) {
    assert.ok(file.rows.length <= rowsPerFile)
    assert.ok(file.text.length <= fileBytes)
  }
})
test("rejects unsafe file names, unsupported characters and oversized folders", () => {
  for (const name of ["../abc", "a/b", "CON", "aux", "hidden.txt", ""])
    assert.throws(() => split("text", name))
  assert.throws(() => split("🐚", "safe"))
  assert.throws(() => split("a\n".repeat(rowsPerFile * 80 + 1), "safe"), /80 files/)
  assert.throws(() => zip([{ name: "../escape.txt", text: "one" }]))
  assert.deepEqual(split(" ", "safe"), [])
})
test("a separate ZIP reader can extract the original text from the NOTES folder", async () => {
  const input = "## Example\n" + "hello\n".repeat(1250)
  const files = split(input, "lesson")
  const data = await zip(files).arrayBuffer()
  const read = spawnSync(
    "python3",
    [
      "-c",
      `
import io, sys, zipfile
with zipfile.ZipFile(io.BytesIO(sys.stdin.buffer.read())) as z:
    assert z.testzip() is None
    assert z.namelist()==['NOTES/lesson_01.txt','NOTES/lesson_02.txt','NOTES/lesson_03.txt']
    sys.stdout.buffer.write(b'\\n'.join(z.read(n) for n in z.namelist()))
`,
    ],
    { input: Buffer.from(data) },
  )
  assert.equal(read.status, 0, read.stderr.toString())
  assert.equal(read.stdout.toString(), input)
})
