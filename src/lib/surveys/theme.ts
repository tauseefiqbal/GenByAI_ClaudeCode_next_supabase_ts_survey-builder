import type { CSSProperties } from "react";
import type { SurveyTheme } from "./schema";

export const ACCENTS = [
  { name: "Cobalt", value: "#2743d9" }, { name: "Pine", value: "#12725f" }, { name: "Plum", value: "#8a2c6b" },
  { name: "Brick", value: "#b3401f" }, { name: "Marigold", value: "#e0a100" }, { name: "Ink", value: "#14203a" },
];

const channel = (value: number) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);

/** Text color that stays readable on top of the accent. */
export function readableOn(hex: string): "#ffffff" | "#14203a" {
  const [r, g, b] = [1, 3, 5].map((start) => channel(parseInt(hex.slice(start, start + 2), 16) / 255));
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return 1.05 / (luminance + 0.05) >= 4.5 ? "#ffffff" : "#14203a";
}

const FONTS = { sans: "var(--font-body)", serif: "Georgia, 'Times New Roman', serif", mono: "var(--font-mono)" };

export function themeStyle(theme: SurveyTheme): CSSProperties {
  const { accent } = theme;
  const page = {
    plain: "#f3f5fa",
    tint: `color-mix(in oklab, ${accent} 14%, white)`,
    bold: accent,
  }[theme.background];
  return {
    "--primary": accent,
    "--primary-foreground": readableOn(accent),
    "--ring": accent,
    "--survey-page": page,
    "--survey-page-text": theme.background === "bold" ? readableOn(accent) : "#566079",
    ...(theme.font === "sans" ? {} : { "--font-display": FONTS[theme.font] }),
    fontFamily: FONTS[theme.font],
  } as CSSProperties;
}
