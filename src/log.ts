export type LogLevel = "TRACE" | "DEBUG" | "INFO" | "WARN" | "ERROR" | "FATAL";

export const LEVEL_RANK: Record<LogLevel, number> = {
  TRACE: 10,
  DEBUG: 20,
  INFO: 30,
  WARN: 40,
  ERROR: 50,
  FATAL: 60,
};

const LEVEL_PATTERN = /\b(TRACE|DEBUG|INFORMATION|INFO|WARNING|WARN|ERROR|ERR|FATAL|CRITICAL)\b/i;

export function detectLevel(line: string): LogLevel | undefined {
  const m = LEVEL_PATTERN.exec(line);
  if (!m) return undefined;
  switch (m[1].toUpperCase()) {
    case "TRACE":
      return "TRACE";
    case "DEBUG":
      return "DEBUG";
    case "INFO":
    case "INFORMATION":
      return "INFO";
    case "WARN":
    case "WARNING":
      return "WARN";
    case "ERROR":
    case "ERR":
      return "ERROR";
    case "FATAL":
    case "CRITICAL":
      return "FATAL";
  }
  return undefined;
}

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

export function parseTimestamp(line: string, now: Date = new Date()): Date | undefined {
  const iso = /(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2}):(\d{2})(?:\.\d+)?(Z|[+-]\d{2}:?\d{2})?/.exec(line);
  if (iso) {
    const [, y, mo, d, h, mi, s, tz] = iso;
    if (tz) {
      const parsed = new Date(`${y}-${mo}-${d}T${h}:${mi}:${s}${tz === "Z" ? "Z" : tz.replace(/([+-]\d{2})(\d{2})$/, "$1:$2")}`);
      if (!Number.isNaN(parsed.getTime())) return parsed;
    }
    const local = new Date(Number(y), Number(mo) - 1, Number(d), Number(h), Number(mi), Number(s));
    return Number.isNaN(local.getTime()) ? undefined : local;
  }
  const syslog = /\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+(\d{1,2})\s+(\d{2}):(\d{2}):(\d{2})\b/i.exec(line);
  if (syslog) {
    const month = MONTHS.indexOf(syslog[1].toLowerCase());
    const d = new Date(now.getFullYear(), month, Number(syslog[2]), Number(syslog[3]), Number(syslog[4]), Number(syslog[5]));
    return Number.isNaN(d.getTime()) ? undefined : d;
  }
  return undefined;
}

export interface FilterOptions {
  /** Minimum level; lines without a detectable level always pass. */
  minLevel?: LogLevel;
  /** Case-insensitive substring, or regex when useRegex is true. */
  query?: string;
  useRegex?: boolean;
}

export function filterLogLines(text: string, opts: FilterOptions = {}): string[] {
  let regex: RegExp | undefined;
  if (opts.query && opts.useRegex) {
    regex = new RegExp(opts.query, "i");
  }
  const minRank = opts.minLevel ? LEVEL_RANK[opts.minLevel] : undefined;
  const query = opts.query && !opts.useRegex ? opts.query.toLowerCase() : undefined;

  return text
    .split(/\r?\n/)
    .filter((line) => {
      if (minRank !== undefined) {
        const level = detectLevel(line);
        if (level && LEVEL_RANK[level] < minRank) return false;
      }
      if (regex && !regex.test(line)) return false;
      if (query && !line.toLowerCase().includes(query)) return false;
      return true;
    });
}

export interface LogSummary {
  totalLines: number;
  byLevel: Record<LogLevel, number>;
  plainLines: number;
  firstTimestamp?: Date;
  lastTimestamp?: Date;
}

export function summarizeLog(text: string): LogSummary {
  const byLevel: Record<LogLevel, number> = { TRACE: 0, DEBUG: 0, INFO: 0, WARN: 0, ERROR: 0, FATAL: 0 };
  let totalLines = 0;
  let plainLines = 0;
  let firstTimestamp: Date | undefined;
  let lastTimestamp: Date | undefined;
  for (const line of text.split(/\r?\n/)) {
    if (line === "") continue;
    totalLines++;
    const level = detectLevel(line);
    if (level) byLevel[level]++;
    else plainLines++;
    const ts = parseTimestamp(line);
    if (ts) {
      if (!firstTimestamp || ts < firstTimestamp) firstTimestamp = ts;
      if (!lastTimestamp || ts > lastTimestamp) lastTimestamp = ts;
    }
  }
  return { totalLines, byLevel, plainLines, firstTimestamp, lastTimestamp };
}

export function formatSummary(summary: LogSummary): string {
  const lines = [
    `Total lines: ${summary.totalLines}`,
    `Plain (no level detected): ${summary.plainLines}`,
    ``,
    `Levels:`,
    ...(["TRACE", "DEBUG", "INFO", "WARN", "ERROR", "FATAL"] as const).map(
      (level) => `  ${level}: ${summary.byLevel[level]}`
    ),
  ];
  if (summary.firstTimestamp) lines.push(``, `First timestamp: ${summary.firstTimestamp.toISOString()}`);
  if (summary.lastTimestamp) lines.push(`Last timestamp:  ${summary.lastTimestamp.toISOString()}`);
  return lines.join("\n") + "\n";
}

export function collapseRepeats(text: string): string[] {
  const out: string[] = [];
  const lines = text.split(/\r?\n/);
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    let j = i + 1;
    while (j < lines.length && lines[j] === line) j++;
    const count = j - i;
    out.push(count > 1 ? `${line}  (×${count})` : line);
    i = j;
  }
  return out;
}
