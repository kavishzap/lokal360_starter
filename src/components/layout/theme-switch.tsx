"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { useTranslate } from "@/i18n/use-translate";
import { cn } from "@/lib/utils";

const THEMES = [
  { id: "light", label: "Light", icon: Sun },
  { id: "dark", label: "Dark", icon: Moon },
  { id: "black", label: "Black", icon: null },
] as const;

export function ThemeSwitch() {
  const { theme, setTheme } = useTheme();
  const { t } = useTranslate();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setReady(true);
  }, []);

  return (
    <div
      role="group"
      aria-label={t("Appearance")}
      className="flex rounded-lg border border-slate-200 bg-slate-50 p-0.5"
    >
      {THEMES.map((item) => {
        const selected = ready && theme === item.id;
        const Icon = item.icon;
        return (
          <button
            key={item.id}
            type="button"
            aria-pressed={selected}
            title={t(item.label)}
            onClick={() => setTheme(item.id)}
            className={cn(
              "flex size-7 items-center justify-center rounded-md text-slate-500",
              selected && "bg-blue-600 text-white shadow-sm"
            )}
          >
            {Icon ? <Icon className="size-3.5" /> : <span className="size-3 rounded-full bg-current" />}
            <span className="sr-only">{t(item.label)}</span>
          </button>
        );
      })}
    </div>
  );
}
