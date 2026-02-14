import * as fs from "node:fs";
import * as path from "node:path";
import * as readline from "node:readline";

type Row = {
  word: string;
  score: number; // Lg10WF
};

const ROOT = process.cwd();
const INPUT_SUBTLEX = path.join(ROOT, "data_raw", "SUBTLEXus74286wordstextversion.txt");
const INPUT_STOP = path.join(ROOT, "data_raw", "EN-Stopwords.txt");
const OUT_DIR = path.join(ROOT, "public", "wordlists");

// Настройки (подкрути под себя)
const MIN_LEN = 3;                 // минимум длины слова
const MAX_TOTAL_WORDS = 30000;     // обрезаем хвост, чтобы hard не был "словарём боли"
const SPLIT_MODE: "quantiles" | "sizes" = "quantiles";

// Если SPLIT_MODE = "sizes", то сколько слов в каждом режиме:
const SIZES = { easy: 3000, medium: 6000, hard: 9000 };

// Имена выходных файлов
const OUT_FILES = {
  easy: "en_content_easy.json",
  medium: "en_content_medium.json",
  hard: "en_content_hard.json",
};

function ensureDir(dir: string) {
  fs.mkdirSync(dir, { recursive: true });
}

function readStopwords(filePath: string): Set<string> {
  const text = fs.readFileSync(filePath, "utf-8");
  const set = new Set<string>();

  for (const line of text.split(/\r?\n/)) {
    const w = line.trim().toLowerCase();
    if (!w) continue;
    // stop.txt иногда содержит комментарии; если есть '#', можно отрезать
    const cleaned = w.split("#")[0].trim();
    if (cleaned) set.add(cleaned);
  }
  return set;
}

function isCleanWord(w: string): boolean {
  // Только a-z. Апострофы/дефисы добавишь отдельным режимом позже.
  return /^[a-z]+$/.test(w);
}

async function readSubtlexRows(
  filePath: string,
  stopwords: Set<string>
): Promise<Row[]> {
  const rows: Row[] = [];

  const stream = fs.createReadStream(filePath, { encoding: "utf-8" });
  const rl = readline.createInterface({ input: stream, crlfDelay: Infinity });

  let header: string[] | null = null;
  let colWord = -1;
  let colLg10 = -1;

  for await (const line of rl) {
    const trimmed = line.trim();
    if (!trimmed) continue;

    // Заголовок
    if (!header) {
      header = trimmed.split("\t").map((s) => s.trim());
      colWord = header.indexOf("Word");
      colLg10 = header.indexOf("Lg10WF");

      if (colWord === -1 || colLg10 === -1) {
        throw new Error(
          `Не нашёл нужные колонки. Есть: ${header.join(", ")}`
        );
      }
      continue;
    }

    const parts = trimmed.split("\t");
    const rawWord = (parts[colWord] ?? "").trim();
    const rawLg10 = (parts[colLg10] ?? "").trim();

    if (!rawWord || !rawLg10) continue;

    const word = rawWord.toLowerCase();

    // Фильтры
    if (word.length < MIN_LEN) continue;
    if (!isCleanWord(word)) continue;
    if (stopwords.has(word)) continue;

    const score = Number(rawLg10);
    if (!Number.isFinite(score)) continue;

    rows.push({ word, score });
  }

  return rows;
}

function splitQuantiles(sorted: Row[]) {
  const n = sorted.length;
  const a = Math.floor(n / 3);
  const b = Math.floor((2 * n) / 3);

  return {
    easy: sorted.slice(0, a),
    medium: sorted.slice(a, b),
    hard: sorted.slice(b),
  };
}

function splitSizes(sorted: Row[]) {
  const { easy, medium, hard } = SIZES;
  const total = easy + medium + hard;

  const trimmed = sorted.slice(0, Math.min(total, sorted.length));

  return {
    easy: trimmed.slice(0, easy),
    medium: trimmed.slice(easy, easy + medium),
    hard: trimmed.slice(easy + medium, easy + medium + hard),
  };
}

function toWordArray(rows: Row[]): string[] {
  // Дедуп (на всякий случай)
  const seen = new Set<string>();
  const out: string[] = [];
  for (const r of rows) {
    if (seen.has(r.word)) continue;
    seen.add(r.word);
    out.push(r.word);
  }
  return out;
}

function writeJson(filePath: string, data: unknown) {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), "utf-8");
}

function preview(label: string, words: string[]) {
  const sample = words.slice(0, 15).join(", ");
  console.log(`${label}: ${words.length} words`);
  console.log(`  sample: ${sample}`);
}

async function main() {
  // sanity checks
  if (!fs.existsSync(INPUT_SUBTLEX)) {
    throw new Error(`Не найден файл SUBTLEX: ${INPUT_SUBTLEX}`);
  }
  if (!fs.existsSync(INPUT_STOP)) {
    throw new Error(`Не найден файл stopwords: ${INPUT_STOP}`);
  }

  ensureDir(OUT_DIR);

  const stop = readStopwords(INPUT_STOP);
  console.log(`Stopwords loaded: ${stop.size}`);

  const rows = await readSubtlexRows(INPUT_SUBTLEX, stop);
  console.log(`Rows after filters: ${rows.length}`);

  // сортировка по убыванию частоты (Lg10WF)
  rows.sort((a, b) => b.score - a.score);

  // обрезаем общий хвост (чтобы hard не уходил в редкую дичь)
  const clipped = rows.slice(0, Math.min(MAX_TOTAL_WORDS, rows.length));
  console.log(`Rows after tail cut: ${clipped.length} (MAX_TOTAL_WORDS=${MAX_TOTAL_WORDS})`);

  const split =
    SPLIT_MODE === "sizes" ? splitSizes(clipped) : splitQuantiles(clipped);

  const easyWords = toWordArray(split.easy);
  const medWords = toWordArray(split.medium);
  const hardWords = toWordArray(split.hard);

  // пишем JSON (просто массив слов)
  writeJson(path.join(OUT_DIR, OUT_FILES.easy), easyWords);
  writeJson(path.join(OUT_DIR, OUT_FILES.medium), medWords);
  writeJson(path.join(OUT_DIR, OUT_FILES.hard), hardWords);

  console.log("\nDone. Output:");
  preview("easy", easyWords);
  preview("medium", medWords);
  preview("hard", hardWords);

  console.log(`\nFiles written to: ${OUT_DIR}`);
  console.log(`- ${OUT_FILES.easy}`);
  console.log(`- ${OUT_FILES.medium}`);
  console.log(`- ${OUT_FILES.hard}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
