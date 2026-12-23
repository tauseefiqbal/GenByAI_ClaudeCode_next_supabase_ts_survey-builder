import { randomUUID } from "node:crypto";
import type { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";
import { asUser, createDatabase } from "../support/db";

let db: PGlite;
const alice = randomUUID();
const bob = randomUUID();
let surveyId: string;
let slug: string;
const q = {
  name: randomUUID(), color: randomUUID(), tags: randomUUID(), rating: randomUUID(), age: randomUUID(), ok: randomUUID(),
};
const options = [{ id: "r", label: "Red" }, { id: "b", label: "Blue" }];
const questions = [
  { id: q.name, type: "short_text", title: "Name", required: true, config: {} },
  { id: q.color, type: "single_choice", title: "Color", config: { options } },
  { id: q.tags, type: "multiple_choice", title: "Tags", config: { options } },
  { id: q.rating, type: "rating", title: "Rating", config: { max: 5 } },
  { id: q.age, type: "number", title: "Age", config: { min: 1, max: 120 } },
  { id: q.ok, type: "yes_no", title: "OK?", config: {} },
];

const save = (user: string, id: string, version: number, list: unknown[]) =>
  asUser(db, user, async (tx) => (await tx.query<{ v: number }>(
    "select public.save_survey($1, $2, 'My survey', '', '{}', '{}', $3::jsonb) as v", [id, version, JSON.stringify(list)],
  )).rows[0].v);
const newSurvey = (user: string) =>
  asUser(db, user, async (tx) => (await tx.query<{ id: string; slug: string }>(
    "insert into public.surveys (title) values ('New') returning id, slug")).rows[0]);
const submit = (answers: unknown, id = randomUUID(), to = slug) =>
  asUser(db, null, (tx) => tx.query("select public.submit_response($1, $2, $3::jsonb, 42)", [to, id, JSON.stringify(answers)]));
const setStatus = (user: string, id: string, status: string) =>
  asUser(db, user, async (tx) => (await tx.query("update public.surveys set status = $2 where id = $1", [id, status])).affectedRows);
const count = (user: string | null, table: string) =>
  asUser(db, user, async (tx) => (await tx.query<{ n: number }>(`select count(*)::int as n from public.${table}`)).rows[0].n);

beforeAll(async () => {
  db = await createDatabase();
  await db.query(
    `insert into auth.users (id, email, raw_user_meta_data) values ($1, 'a@example.com', '{"full_name":"Alice"}'), ($2, 'b@example.com', '{}')`,
    [alice, bob]);
  ({ id: surveyId, slug } = await newSurvey(alice));
  await save(alice, surveyId, 1, questions);
});

describe("ownership", () => {
  it("creates a profile for each new user, visible only to them", async () => {
    const rows = await asUser(db, alice, async (tx) => (await tx.query("select full_name from public.profiles")).rows);
    expect(rows).toEqual([{ full_name: "Alice" }]);
  });

  it("hides surveys and questions from other users", async () => {
    for (const table of ["surveys", "questions", "survey_overview"]) {
      expect(await count(alice, table)).toBeGreaterThan(0);
      expect(await count(bob, table)).toBe(0);
    }
  });

  it("stops other users saving, publishing, duplicating or deleting", async () => {
    await expect(save(bob, surveyId, 2, [])).rejects.toThrow("Survey not found");
    expect(await setStatus(bob, surveyId, "published")).toBe(0);
    await expect(asUser(db, bob, (tx) => tx.query("select public.duplicate_survey($1)", [surveyId]))).rejects.toThrow("not found");
    const deleted = await asUser(db, bob, (tx) => tx.query("delete from public.surveys where id = $1", [surveyId]));
    expect(deleted.affectedRows).toBe(0);
  });

  it("stops a user giving a survey to, or creating one for, someone else", async () => {
    await expect(asUser(db, alice, (tx) => tx.query("update public.surveys set user_id = $1", [bob]))).rejects.toThrow("permission denied");
    await expect(asUser(db, alice, (tx) => tx.query("insert into public.surveys (user_id) values ($1)", [bob]))).rejects.toThrow("permission denied");
  });

  it("stops a user taking over another survey's question", async () => {
    const own = await newSurvey(bob);
    await expect(save(bob, own.id, 1, [questions[0]])).rejects.toThrow();
    expect(await count(alice, "questions")).toBe(questions.length);
  });

  it("gives anonymous visitors no table access", async () => {
    for (const table of ["profiles", "surveys", "questions", "responses", "answers", "survey_overview", "response_details"]) {
      await expect(count(null, table)).rejects.toThrow("permission denied");
    }
    await expect(asUser(db, null, (tx) => tx.query("select public.dashboard_stats()"))).rejects.toThrow("permission denied");
  });
});

describe("saving", () => {
  it("rejects a save based on an outdated version", async () => {
    await expect(save(alice, surveyId, 1, questions)).rejects.toThrow("changed elsewhere");
  });
  it("will not publish an empty survey", async () => {
    const { id } = await newSurvey(alice);
    await expect(setStatus(alice, id, "published")).rejects.toThrow("at least one question");
  });
  it("duplicates a survey as a draft with its own questions and link", async () => {
    const copy = await asUser(db, alice, async (tx) => {
      const id = (await tx.query<{ id: string }>("select public.duplicate_survey($1) as id", [surveyId])).rows[0].id;
      return (await tx.query<Record<string, unknown>>("select * from public.survey_overview where id = $1", [id])).rows[0];
    });
    expect(copy).toMatchObject({ title: "My survey (copy)", status: "draft", question_count: questions.length });
    expect(copy.slug).not.toBe(slug);
  });
});

describe("public access and responses", () => {
  const getPublic = () => asUser(db, null, async (tx) =>
    (await tx.query<{ s: { questions: unknown[] } | null }>("select public.get_public_survey($1) as s", [slug])).rows[0].s);
  const good = { [q.name]: "Ann", [q.color]: "r", [q.tags]: ["r", "b"], [q.rating]: 4, [q.age]: 30, [q.ok]: true };

  it("keeps drafts private, and closed", async () => {
    expect(await getPublic()).toBeNull();
    await expect(submit(good)).rejects.toThrow("not accepting responses");
  });

  it("serves a published survey without exposing its owner", async () => {
    await setStatus(alice, surveyId, "published");
    const survey = await getPublic();
    expect(survey?.questions).toHaveLength(questions.length);
    expect(JSON.stringify(survey)).not.toContain(alice);
  });

  it("accepts an anonymous response once, even when retried", async () => {
    const id = randomUUID();
    await submit(good, id);
    await submit(good, id);
    expect(await count(alice, "responses")).toBe(1);
    expect(await count(alice, "answers")).toBe(6);
  });

  it.each([
    ["missing required answer", { [q.color]: "r" }],
    ["blank required answer", { [q.name]: "   " }],
    ["unknown option", { [q.name]: "x", [q.color]: "nope" }],
    ["option not a string", { [q.name]: "x", [q.color]: 5 }],
    ["repeated choice", { [q.name]: "x", [q.tags]: ["r", "r"] }],
    ["unknown choice", { [q.name]: "x", [q.tags]: ["r", "z"] }],
    ["rating out of range", { [q.name]: "x", [q.rating]: 6 }],
    ["fractional rating", { [q.name]: "x", [q.rating]: 2.5 }],
    ["number below minimum", { [q.name]: "x", [q.age]: 0 }],
    ["text for yes/no", { [q.name]: "x", [q.ok]: "yes" }],
    ["text too long", { [q.name]: "x".repeat(501) }],
    ["not an object", []],
  ])("rejects %s and stores nothing", async (_name, answers) => {
    const before = await count(alice, "responses");
    await expect(submit(answers)).rejects.toThrow();
    expect(await count(alice, "responses")).toBe(before);
  });

  it("ignores answers to questions outside the survey", async () => {
    await submit({ [q.name]: "Ben", [q.rating]: 2, [randomUUID()]: "stray" });
    expect(await count(alice, "answers")).toBe(8);
  });

  it("shows responses to the owner only", async () => {
    for (const table of ["responses", "answers", "response_details"]) expect(await count(bob, table)).toBe(0);
    const removed = await asUser(db, bob, (tx) => tx.query("delete from public.responses"));
    expect(removed.affectedRows).toBe(0);
    await expect(asUser(db, alice, (tx) => tx.query("insert into public.responses (survey_id) values ($1)", [surveyId]))).rejects.toThrow("permission denied");
  });

  it("aggregates analytics for the owner and nobody else", async () => {
    const read = (user: string) => asUser(db, user, async (tx) =>
      (await tx.query<{ a: { total: number; median_seconds: number; activity: { count: number }[]; questions: Record<string, { answered: number; counts: unknown; average: number; recent: string[] }> } }>(
        "select public.survey_analytics($1) as a", [surveyId])).rows[0].a);
    const mine = await read(alice);
    expect(mine.total).toBe(2);
    expect(mine.median_seconds).toBe(42);
    expect(mine.activity).toHaveLength(30);
    expect(mine.activity.at(-1)?.count).toBe(2);
    expect(mine.questions[q.rating]).toMatchObject({ answered: 2, average: 3, counts: { 2: 1, 4: 1 } });
    expect(mine.questions[q.tags].counts).toEqual({ r: 1, b: 1 });
    expect(mine.questions[q.ok].counts).toEqual({ true: 1 });
    expect(mine.questions[q.name].recent.toSorted()).toEqual(["Ann", "Ben"]);
    expect(await read(bob)).toMatchObject({ total: 0, questions: {} });
  });

  it("reports dashboard totals per user", async () => {
    const read = (user: string) => asUser(db, user, async (tx) =>
      (await tx.query<{ s: unknown }>("select public.dashboard_stats() as s")).rows[0].s);
    expect(await read(alice)).toMatchObject({ total: 3, published: 1, draft: 2, responses: 2 });
    expect(await read(bob)).toMatchObject({ total: 1, responses: 0 });
  });

  it("closes the link again when unpublished, keeping responses", async () => {
    await setStatus(alice, surveyId, "draft");
    expect(await getPublic()).toBeNull();
    expect(await count(alice, "responses")).toBe(2);
  });

  it("removes everything belonging to a deleted survey", async () => {
    await asUser(db, alice, (tx) => tx.query("delete from public.surveys where id = $1", [surveyId]));
    expect(await count(alice, "responses")).toBe(0);
    expect(await count(alice, "answers")).toBe(0);
  });
});
