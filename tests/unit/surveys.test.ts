import { describe, expect, it } from "vitest";
import { safePath } from "@/lib/safe-path";
import { csvCell, csvFilename, csvHeader, csvRow } from "@/lib/surveys/csv";
import { changeType, createQuestion, formatAnswer, scaleValues, validateAnswer } from "@/lib/surveys/questions";
import { getPublishIssues, themeSchema } from "@/lib/surveys/schema";

describe("safePath", () => {
  it.each(["https://evil.test", "//evil.test", "/\\evil.test", "/\t/evil.test", "javascript:alert(1)", null, ""])(
    "falls back for %j", (value) => expect(safePath(value)).toBe("/dashboard"));
  it("keeps same-site paths", () => expect(safePath("/surveys/1?tab=a")).toBe("/surveys/1?tab=a"));
});

describe("csv", () => {
  it("escapes quotes, commas and newlines", () => expect(csvCell('a "b",\nc')).toBe('"a ""b"",\nc"'));
  it.each(["=1+1", "+cmd", "-cmd", "@SUM(A1)"])("defuses formula %s", (v) => expect(csvCell(v)).toBe(`'${v}`));
  it("leaves negative numbers alone", () => expect(csvCell("-5.2")).toBe("-5.2"));
  it("writes option labels, not ids", () => {
    const question = createQuestion("multiple_choice", {
      title: "Colors", config: { options: [{ id: "r", label: "Red" }, { id: "b", label: "Blue, dark" }] },
    });
    const row = { id: "1", submitted_at: "2026-01-02T03:04:05+00:00", duration_seconds: null, answers: { [question.id]: ["r", "b"] } };
    expect(csvHeader([question])).toBe("Response ID,Submitted at (UTC),Duration (seconds),Colors\r\n");
    expect(csvRow([question], row)).toBe('1,2026-01-02T03:04:05.000Z,,"Red; Blue, dark"\r\n');
  });
  it("makes safe filenames", () => {
    expect(csvFilename("Café: Q1/Q2")).toBe("cafe-q1q2-responses.csv");
    expect(csvFilename("調査")).toBe("survey-responses.csv");
  });
});

describe("answers", () => {
  it("requires required questions only", () => {
    expect(validateAnswer(createQuestion("short_text"), "")).toBeNull();
    expect(validateAnswer(createQuestion("short_text", { required: true }), "  ")).toMatch(/needs an answer/);
    expect(validateAnswer(createQuestion("yes_no", { required: true }), false)).toBeNull();
    expect(validateAnswer(createQuestion("number", { required: true }), 0)).toBeNull();
  });
  it("checks format and range", () => {
    expect(validateAnswer(createQuestion("email"), "nope")).toMatch(/email/);
    expect(validateAnswer(createQuestion("number", { config: { min: 1 } }), 0)).toMatch(/1 or more/);
    expect(validateAnswer(createQuestion("rating"), 6)).toMatch(/scale/);
  });
  it("lists scale steps", () => {
    expect(scaleValues(createQuestion("rating"))).toEqual([1, 2, 3, 4, 5]);
    expect(scaleValues(createQuestion("linear_scale"))).toHaveLength(11);
  });
  it("marks answers whose option was removed", () =>
    expect(formatAnswer(createQuestion("dropdown"), "gone")).toBe("(removed option)"));
});

describe("editing", () => {
  it("keeps options between choice types and drops them otherwise", () => {
    const question = createQuestion("single_choice");
    expect(changeType(question, "dropdown").config).toBe(question.config);
    expect(changeType(question, "rating").config).toEqual({ max: 5 });
  });
  it("lists what blocks publishing", () => {
    expect(getPublishIssues({ title: "", questions: [] })).toHaveLength(2);
    const bad = createQuestion("single_choice", { title: "Pick", config: { options: [{ id: "1", label: "A" }, { id: "2", label: "A" }] } });
    expect(getPublishIssues({ title: "T", questions: [bad] })[0].message).toMatch(/different/);
    expect(getPublishIssues({ title: "T", questions: [createQuestion("yes_no", { title: "Ok?" })] })).toEqual([]);
  });
  it("falls back to defaults for a broken theme", () =>
    expect(themeSchema.parse({ accent: "url(x)" })).toEqual({ accent: "#2743d9", background: "plain", font: "sans" }));
});
