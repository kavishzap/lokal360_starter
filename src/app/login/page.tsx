"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, type PointerEvent as ReactPointerEvent } from "react";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import { LanguageSwitch } from "@/components/layout/language-switch";
import { ThemeSwitch } from "@/components/layout/theme-switch";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { useTranslate } from "@/i18n/use-translate";
import { DEMO_CREDENTIALS, STAFF_PASSWORD } from "@/lib/constants";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { useAuthStore } from "@/store/auth-store";

const schema = z.object({
  email: z.string().email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
  rememberMe: z.boolean(),
});

type Values = z.infer<typeof schema>;

export default function LoginPage() {
  const router = useRouter();
  const login = useAuthStore((state) => state.login);
  const session = useAuthStore((state) => state.session);
  const hydrated = useAuthStore((state) => state.hydrated);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { t } = useTranslate();

  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      email: isSupabaseConfigured() ? "" : DEMO_CREDENTIALS.email,
      password: "",
      rememberMe: true,
    },
  });

  useEffect(() => {
    if (hydrated && session) router.replace(session.role === "Staff" ? "/dashboard/me" : "/dashboard");
  }, [hydrated, session, router]);

  const trackPointer = (event: ReactPointerEvent<HTMLElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    event.currentTarget.style.setProperty("--mx", `${x}px`);
    event.currentTarget.style.setProperty("--my", `${y}px`);
    event.currentTarget.style.setProperty("--nx", ((x / rect.width - 0.5) * 2).toFixed(4));
    event.currentTarget.style.setProperty("--ny", ((y / rect.height - 0.5) * 2).toFixed(4));
  };

  const resetPointer = (event: ReactPointerEvent<HTMLElement>) => {
    event.currentTarget.style.setProperty("--mx", "42%");
    event.currentTarget.style.setProperty("--my", "28%");
    event.currentTarget.style.setProperty("--nx", "0");
    event.currentTarget.style.setProperty("--ny", "0");
  };

  const onSubmit = async (values: Values) => {
    const result = await login(values.email, values.password, values.rememberMe);
    if (result) {
      setError(result);
      return;
    }
    router.push(useAuthStore.getState().session?.role === "Staff" ? "/dashboard/me" : "/dashboard");
  };

  return (
    <div className="grid min-h-screen lg:h-screen lg:grid-cols-2 lg:overflow-hidden">
      <div
        className="login-stage keep-contrast relative hidden overflow-y-auto bg-[#0F172A] text-white lg:flex"
        onPointerMove={trackPointer}
        onPointerLeave={resetPointer}
      >
        <style>{`
          .login-stage {
            --mx: 42%;
            --my: 28%;
            --nx: 0;
            --ny: 0;
          }
          .login-spot {
            background: radial-gradient(440px circle at var(--mx) var(--my), rgba(59, 130, 246, 0.5), transparent 62%);
          }
          .login-grid {
            background-image:
              linear-gradient(rgba(255, 255, 255, 0.06) 1px, transparent 1px),
              linear-gradient(90deg, rgba(255, 255, 255, 0.06) 1px, transparent 1px);
            background-size: 46px 46px;
            mask-image: radial-gradient(340px circle at var(--mx) var(--my), #000 0%, transparent 74%);
            -webkit-mask-image: radial-gradient(340px circle at var(--mx) var(--my), #000 0%, transparent 74%);
          }
          .login-shift {
            transform: translate3d(calc(var(--nx) * var(--d) * 1px), calc(var(--ny) * var(--d) * 1px), 0);
            transition: transform 320ms cubic-bezier(0.22, 1, 0.36, 1);
          }
          @media (prefers-reduced-motion: reduce) {
            .login-shift { transform: none; transition: none; }
          }
          .login-dots {
            background-color: var(--stage);
            background-image: radial-gradient(var(--stage-dot) 1.15px, transparent 1.15px);
            background-size: 22px 22px;
          }
        `}</style>
        <div className="login-spot pointer-events-none absolute inset-0" />
        <div className="login-grid pointer-events-none absolute inset-0" />
        <div className="login-shift pointer-events-none absolute -top-10 -left-16 size-64 rounded-full bg-blue-500/25 blur-3xl" style={{ "--d": 34 } as React.CSSProperties} />
        <div className="login-shift pointer-events-none absolute right-[-4rem] bottom-8 size-72 rounded-full bg-indigo-400/20 blur-3xl" style={{ "--d": -26 } as React.CSSProperties} />
        <div className="relative z-10 flex min-h-full w-full flex-col justify-between gap-10 p-10 xl:p-16">
          <div className="flex items-center justify-between gap-3">
            <img
              src="/Lokal360%20POS%20Terminal%20Logo.png"
              alt="Lokal 360"
              className="h-9 w-auto brightness-0 invert"
            />
            <LanguageSwitch tone="dark" />
          </div>
          <div className="login-shift max-w-xl" style={{ "--d": 10 } as React.CSSProperties}>
            <p className="inline-flex w-fit items-center rounded-2xl bg-blue-500 px-5 py-3 text-[2.25rem] font-semibold leading-none tracking-[-0.03em] text-white shadow-[0_16px_48px_rgba(37,99,235,0.55)] xl:text-5xl">
              {t("Starter Pack")}
            </p>
          </div>
          <div className="login-shift max-w-xl" style={{ "--d": -12 } as React.CSSProperties}>
            <p className="flex items-center gap-3 text-[11px] font-semibold tracking-[0.32em] text-blue-200 uppercase">
              <span className="h-px w-8 bg-blue-400" />
              {t("Management platform")}
            </p>
            <h1 className="mt-5 max-w-[12em] text-[2.65rem] font-semibold leading-[1.08] tracking-[-0.03em] text-balance text-white xl:text-5xl xl:leading-[1.05]">
              {t("Do the work here. Connect it to anything.")}
            </h1>
            <p className="mt-6 max-w-sm text-[15px] leading-7 text-pretty text-slate-300">
              {t(
                "Lokal 360 is a management app for the whole operation. Add what you need, and plug in the tools you already run."
              )}
            </p>
          </div>
          <p className="text-xs text-slate-500">
            {isSupabaseConfigured()
              ? t("One place to manage. Ready to connect.")
              : t("Demo authentication only. No production backend.")}
          </p>
        </div>
      </div>

      <div className="login-dots flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <img
            src="/Lokal360%20POS%20Terminal%20Logo.png"
            alt="Lokal360"
            className="mb-6 h-20 w-auto max-w-full"
          />
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="text-2xl font-semibold tracking-tight">{t("Sign in")}</h2>
            <div className="flex items-center gap-2">
              <ThemeSwitch />
              <LanguageSwitch />
            </div>
          </div>
          <p className="mt-1 text-sm text-slate-500">
            {isSupabaseConfigured()
              ? "Sign in with the owner account for this restaurant."
              : t("Use the demo administrator account to explore the prototype.")}
          </p>

          <form className="mt-6 space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
            <div className="space-y-1.5">
              <label className="text-sm font-medium">{t("Email address")}</label>
              <Input type="email" autoComplete="email" {...form.register("email")} />
              {form.formState.errors.email ? (
                <p className="text-xs text-red-600">{form.formState.errors.email.message}</p>
              ) : null}
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium">{t("Password")}</label>
              <div className="relative">
                <Input
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  className="pr-10"
                  {...form.register("password")}
                />
                <button
                  type="button"
                  className="absolute top-1/2 right-2 -translate-y-1/2 text-slate-400"
                  onClick={() => setShowPassword((value) => !value)}
                >
                  {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
              {form.formState.errors.password ? (
                <p className="text-xs text-red-600">{form.formState.errors.password.message}</p>
              ) : null}
            </div>
            <label className="flex items-center gap-2 text-sm">
              <Controller
                control={form.control}
                name="rememberMe"
                render={({ field }) => (
                  <Checkbox
                    checked={field.value}
                    onCheckedChange={(checked) => field.onChange(Boolean(checked))}
                  />
                )}
              />
              {t("Remember me")}
            </label>
            {error ? (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                {error}
              </div>
            ) : null}
            <Button type="submit" className="h-10 w-full" disabled={form.formState.isSubmitting}>
              {form.formState.isSubmitting ? t("Signing in…") : t("Login")}
            </Button>
          </form>

          {isSupabaseConfigured() ? null : (
            <div className="mt-6 rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-600">
              <p className="font-medium text-slate-800">{t("Demo credentials")}</p>
              <p>Email: {DEMO_CREDENTIALS.email}</p>
              <p>Password: {DEMO_CREDENTIALS.password}</p>
              <p className="mt-2 font-medium text-slate-800">{t("Staff")}</p>
              <p>Email: meera.ramdoyal@b42.mu</p>
              <p>Password: {STAFF_PASSWORD}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
