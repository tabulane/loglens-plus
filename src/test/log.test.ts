import { strict as assert } from "node:assert";
import { test } from "node:test";
import {
  collapseRepeats,
  detectLevel,
  filterLogLines,
  parseTimestamp,
  summarizeLog,
} from "../log";

test("detects canonical levels", () => {
  assert.equal(detectLevel("[2026-01-01T00:00:00] INFO starting"), "INFO");
  assert.equal(detectLevel("WARN: disk almost full"), "WARN");
  assert.equal(detectLevel("WARNING slow"), "WARN");
  assert.equal(detectLevel("error: boom"), "ERROR");
  assert.equal(detectLevel("CRITICAL failure"), "FATAL");
  assert.equal(detectLevel("plain continuation line"), undefined);
});

test("parses ISO and syslog timestamps", () => {
  const iso = parseTimestamp("2026-12-27T10:15:30.123 INFO x");
  assert.ok(iso);
  assert.equal(iso?.getHours(), 10);
  const syslog = parseTimestamp("Dec 27 10:15:30 host app: started", new Date(2026, 0, 1));
  assert.ok(syslog);
  assert.equal(syslog?.getMonth(), 11);
  assert.equal(syslog?.getDate(), 27);
  assert.equal(parseTimestamp("no timestamp here"), undefined);
});

test("filters by minimum level but keeps unlevelled continuation lines", () => {
  const text = [
    "INFO boot",
    "DEBUG noisy detail",
    "ERROR failed",
    "  at stack frame without level",
    "WARN slow",
  ].join("\n");
  const filtered = filterLogLines(text, { minLevel: "WARN" });
  assert.deepEqual(filtered, ["ERROR failed", "  at stack frame without level", "WARN slow"]);
});

test("filters by substring and by regex", () => {
  const text = "INFO user=ada login\nINFO user=bob logout\nERROR user=ada timeout";
  assert.deepEqual(filterLogLines(text, { query: "ada" }), [
    "INFO user=ada login",
    "ERROR user=ada timeout",
  ]);
  assert.deepEqual(filterLogLines(text, { query: "user=\\w+ login", useRegex: true }), [
    "INFO user=ada login",
  ]);
});

test("summarizes counts and time range", () => {
  const text = [
    "2026-12-27T10:00:00 INFO start",
    "2026-12-27T10:01:00 ERROR boom",
    "plain",
    "2026-12-27T10:02:00 ERROR again",
  ].join("\n");
  const summary = summarizeLog(text);
  assert.equal(summary.totalLines, 4);
  assert.equal(summary.byLevel.INFO, 1);
  assert.equal(summary.byLevel.ERROR, 2);
  assert.equal(summary.plainLines, 1);
  assert.equal(summary.firstTimestamp?.getMinutes(), 0);
  assert.equal(summary.lastTimestamp?.getMinutes(), 2);
});

test("collapses consecutive repeats with counts", () => {
  const out = collapseRepeats("a\na\na\nb\nc\nc");
  assert.deepEqual(out, ["a  (×3)", "b", "c  (×2)"]);
});
