"use server";

import { z } from "zod";
import type { Answers } from "@/lib/surveys/schema";
import { createPublicClient } from "@/lib/supabase/server";

const submission = z.object({
  slug: z.string().regex(/^[a-z0-9]{8,32}$/),
  responseId: z.uuid(),
  answers: z.record(z.uuid(), z.union([z.string().max(5000), z.number(), z.boolean(), z.array(z.string().max(40)).max(100)])),
  seconds: z.number().catch(0),
});

/** Checks the shape here; submit_response() in the database checks every answer against its question. */
export async function submitResponse(slug: string, responseId: string, answers: Answers, seconds: number): Promise<{ ok: true } | { error: string }> {
  const parsed = submission.safeParse({ slug, responseId, answers, seconds });
  if (!parsed.success) return { error: "Some answers couldn't be read. Check them and submit again." };
  const { error } = await createPublicClient().rpc("submit_response", {
    p_slug: parsed.data.slug, p_response_id: parsed.data.responseId, p_answers: parsed.data.answers,
    p_duration_seconds: Math.min(Math.max(Math.round(parsed.data.seconds), 0), 86_400),
  });
  if (!error) return { ok: true };
  if (error.code === "PT404") return { error: "This survey has stopped accepting responses." };
  if (error.code === "22023") return { error: "This survey was updated while you were answering. Reload the page to get the latest version." };
  console.error("Submitting a response failed", error.code, error.message);
  return { error: "Your answers weren't sent. Submit again in a moment." };
}
