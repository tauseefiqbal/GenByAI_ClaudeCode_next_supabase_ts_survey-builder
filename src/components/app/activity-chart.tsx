"use client";

import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import type { Activity } from "@/lib/surveys/data";

const day = new Intl.DateTimeFormat("en", { month: "short", day: "numeric", timeZone: "UTC" });
const format = (value: unknown) => day.format(new Date(`${value}T00:00:00Z`));

/** Responses per day for the last 30 days (UTC days), with the same data as a table. */
export function ActivityChart({ data }: { data: Activity }) {
  const total = data.reduce((sum, entry) => sum + entry.count, 0);
  if (total === 0) return <p className="py-10 text-center text-muted-foreground">No responses in the last 30 days.</p>;
  return (
    <>
      <ChartContainer config={{ count: { label: "Responses", color: "var(--chart-1)" } }} className="aspect-auto h-52 w-full"
        role="img" aria-label={`${total} responses in the last 30 days`}>
        <BarChart data={data} margin={{ left: 0, right: 4, top: 8 }}>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="date" tickFormatter={format} tickLine={false} axisLine={false} minTickGap={28} tickMargin={8} />
          <YAxis allowDecimals={false} tickLine={false} axisLine={false} width={32} />
          <ChartTooltip content={<ChartTooltipContent labelFormatter={(value) => format(value)} />} />
          <Bar dataKey="count" fill="var(--color-count)" radius={[4, 4, 0, 0]} maxBarSize={20} />
        </BarChart>
      </ChartContainer>
      <details className="mt-3 text-sm">
        <summary className="cursor-pointer text-muted-foreground">View as table</summary>
        <table className="mt-2 w-full max-w-xs">
          <thead><tr className="text-left"><th className="py-1 font-medium">Day (UTC)</th><th className="py-1 text-right font-medium">Responses</th></tr></thead>
          <tbody>{data.filter((entry) => entry.count).map((entry) => (
            <tr key={entry.date} className="border-t"><td className="py-1">{format(entry.date)}</td><td className="py-1 text-right tabular-nums">{entry.count}</td></tr>
          ))}</tbody>
        </table>
      </details>
    </>
  );
}
