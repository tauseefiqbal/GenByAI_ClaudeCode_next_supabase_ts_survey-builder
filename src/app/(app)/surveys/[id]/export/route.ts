import type { NextRequest } from "next/server";
import { csvFilename, csvHeader, csvRow } from "@/lib/surveys/csv";
import { responseReader, getSurvey } from "@/lib/surveys/data";

const BATCH = 500;

/** Streams every response as CSV, one batch at a time, so large surveys don't fill memory. */
export async function GET(_request: NextRequest, { params }: RouteContext<"/surveys/[id]/export">) {
  const survey = await getSurvey((await params).id);
  const encoder = new TextEncoder();
  // Oldest first, so responses arriving during the export are added at the end.
  let offset = 0;
  const read = await responseReader(survey.id, { oldestFirst: true });
  let next = await read(0, BATCH);

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      // The byte order mark makes Excel read the file as UTF-8.
      controller.enqueue(encoder.encode("\uFEFF" + csvHeader(survey.questions)));
    },
    async pull(controller) {
      if (!next.rows.length) return controller.close();
      controller.enqueue(encoder.encode(next.rows.map((row) => csvRow(survey.questions, row)).join("")));
      offset += next.rows.length;
      next = await read(offset, BATCH);
    },
  });
  return new Response(stream, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${csvFilename(survey.title)}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
