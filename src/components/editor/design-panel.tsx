"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import type { SurveySettings, SurveyTheme } from "@/lib/surveys/schema";
import { ACCENTS } from "@/lib/surveys/theme";

function Segments<T extends string>({ legend, name, value, options, onChange }: {
  legend: string; name: string; value: T; options: { value: T; label: string; style?: React.CSSProperties }[]; onChange: (value: T) => void;
}) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-medium">{legend}</legend>
      <div className="grid grid-cols-3 gap-1 rounded-lg bg-muted p-1">
        {options.map((option) => (
          <label key={option.value} style={option.style} className="cursor-pointer rounded-md py-1.5 text-center text-sm text-muted-foreground has-checked:bg-card has-checked:text-foreground has-checked:shadow-sm has-focus-visible:ring-3 has-focus-visible:ring-ring/50">
            <input type="radio" name={name} className="sr-only" checked={value === option.value} onChange={() => onChange(option.value)} />{option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

type Props = {
  theme: SurveyTheme; settings: SurveySettings;
  onTheme: (change: Partial<SurveyTheme>) => void; onSettings: (change: Partial<SurveySettings>) => void;
};

export function DesignPanel({ theme, settings, onTheme, onSettings }: Props) {
  const toggle = (key: "showProgress" | "showNumbers", label: string) => (
    <div className="flex items-center justify-between">
      <Label htmlFor={`setting-${key}`}>{label}</Label>
      <Switch id={`setting-${key}`} checked={settings[key]} onCheckedChange={(value) => onSettings({ [key]: value })} />
    </div>
  );
  return (
    <aside aria-label="Design and messages" className="grid gap-6 rounded-xl border bg-card p-5 lg:sticky lg:top-20 lg:max-h-[calc(100dvh-6rem)] lg:overflow-y-auto">
      <h2 className="text-lg font-semibold">Design</h2>
      <fieldset>
        <legend className="mb-2 text-sm font-medium">Accent color</legend>
        <div className="flex flex-wrap items-center gap-2.5">
          {ACCENTS.map(({ name, value }) => (
            <button key={value} type="button" aria-label={name} aria-pressed={theme.accent === value} onClick={() => onTheme({ accent: value })}
              className="size-7 rounded-full ring-offset-2 outline-none focus-visible:ring-3 focus-visible:ring-ring aria-pressed:ring-2 aria-pressed:ring-foreground" style={{ background: value }} />
          ))}
          <input type="color" aria-label="Custom color" title="Custom color" value={theme.accent} onChange={(event) => onTheme({ accent: event.target.value })}
            className="h-7 w-9 cursor-pointer rounded border border-input bg-card p-0.5" />
        </div>
      </fieldset>
      <Segments legend="Background" name="background" value={theme.background} onChange={(background) => onTheme({ background })}
        options={[{ value: "plain", label: "Plain" }, { value: "tint", label: "Tinted" }, { value: "bold", label: "Bold" }]} />
      <Segments legend="Typeface" name="font" value={theme.font} onChange={(font) => onTheme({ font })}
        options={[{ value: "sans", label: "Sans" }, { value: "serif", label: "Serif", style: { fontFamily: "Georgia, serif" } }, { value: "mono", label: "Mono", style: { fontFamily: "var(--font-mono)" } }]} />
      {toggle("showProgress", "Progress bar")}
      {toggle("showNumbers", "Question numbers")}

      <h2 className="border-t pt-5 text-lg font-semibold">Messages</h2>
      <div className="grid gap-1.5">
        <Label htmlFor="submit-label">Submit button</Label>
        <Input id="submit-label" value={settings.submitLabel} maxLength={40} placeholder="Submit" onChange={(event) => onSettings({ submitLabel: event.target.value })} />
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="thanks-title">Thank-you heading</Label>
        <Input id="thanks-title" value={settings.thankYouTitle} maxLength={120} placeholder="Thank you!" onChange={(event) => onSettings({ thankYouTitle: event.target.value })} />
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="thanks-message">Thank-you message</Label>
        <Textarea id="thanks-message" rows={3} value={settings.thankYouMessage} maxLength={1000} onChange={(event) => onSettings({ thankYouMessage: event.target.value })} />
      </div>
    </aside>
  );
}
