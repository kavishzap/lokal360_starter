"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { LogOut, Settings, User, X } from "lucide-react";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { LanguageSwitch } from "@/components/layout/language-switch";
import { ThemeSwitch } from "@/components/layout/theme-switch";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useTranslate } from "@/i18n/use-translate";
import { companyInitials } from "@/lib/company";
import { APP_NAME } from "@/lib/constants";
import { iconForPath, pageMeta, workspaceTab } from "@/lib/nav";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/store/app-store";
import { useAuthStore } from "@/store/auth-store";
import { useUiStore } from "@/store/ui-store";

export const officeBarClass =
  "sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 shadow-[0_8px_24px_rgba(15,23,42,0.06)] backdrop-blur-md";

export function AppHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const session = useAuthStore((state) => state.session);
  const logout = useAuthStore((state) => state.logout);
  const company = useAppStore((state) => state.company);
  const tabs = useUiStore((state) => state.workspaceTabs);
  const ensureWorkspaceTab = useUiStore((state) => state.ensureWorkspaceTab);
  const closeWorkspaceTab = useUiStore((state) => state.closeWorkspaceTab);
  const { t } = useTranslate();
  const meta = pageMeta(pathname);
  const brand = company?.name?.trim() || APP_NAME;
  const current = workspaceTab(pathname);
  const showTabs = session?.role !== "Staff";
  const tabScroller = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!showTabs) return;
    ensureWorkspaceTab(current);
  }, [showTabs, current.key, current.href, current.title, ensureWorkspaceTab]);

  useEffect(() => {
    const scroller = tabScroller.current;
    const activeTab = scroller?.querySelector<HTMLElement>("[data-active-tab='true']");
    activeTab?.scrollIntoView({ inline: "nearest", block: "nearest" });
  }, [current.key, tabs.length]);

  function closeTab(key: string) {
    const next = closeWorkspaceTab(key);
    if (current.key === key) router.push(next);
  }

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 shadow-[var(--card-shadow)] backdrop-blur-md">
      <div className="flex h-14 items-end gap-3 px-3 lg:px-4">
        <div className="flex min-w-0 shrink-0 items-center gap-4 self-center">
          {session?.role === "Staff" ? (
            <span className="truncate text-sm font-semibold text-slate-900">{t(meta.title)}</span>
          ) : (
            <Link href="/dashboard" className="flex shrink-0 items-center gap-2.5">
              <span className="flex size-9 items-center justify-center overflow-hidden rounded-xl bg-blue-600 text-[11px] font-semibold text-white">
                {company?.logo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={company.logo} alt="" className="size-full object-cover" />
                ) : (
                  companyInitials(brand)
                )}
              </span>
              <span className="hidden max-w-[11rem] truncate text-sm font-semibold text-slate-900 sm:block xl:max-w-[16rem]">
                {brand}
              </span>
            </Link>
          )}
          {!showTabs && meta.crumbs.length > 1 ? (
            <Breadcrumb className="hidden min-w-0 md:block">
              <BreadcrumbList className="flex-nowrap text-xs">
                {meta.crumbs.map((crumb, index) => (
                  <span key={`${crumb.label}-${index}`} className="contents">
                    <BreadcrumbItem>
                      {crumb.href ? (
                        <BreadcrumbLink render={<Link href={crumb.href} />}>
                          {t(crumb.label)}
                        </BreadcrumbLink>
                      ) : (
                        <BreadcrumbPage className="truncate font-medium text-slate-700">
                          {t(crumb.label)}
                        </BreadcrumbPage>
                      )}
                    </BreadcrumbItem>
                    {index < meta.crumbs.length - 1 ? <BreadcrumbSeparator /> : null}
                  </span>
                ))}
              </BreadcrumbList>
            </Breadcrumb>
          ) : null}
        </div>

        {showTabs ? (
          <div
            ref={tabScroller}
            className="flex min-w-0 flex-1 items-end gap-1 overflow-x-auto overscroll-x-contain [scrollbar-width:thin] [scrollbar-color:rgba(100,116,139,0.45)_transparent] [&::-webkit-scrollbar]:h-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-slate-300"
          >
            {tabs.map((tab) => {
              const active = tab.key === current.key;
              const Icon = iconForPath(tab.key);
              return (
                <div
                  key={tab.key}
                  data-active-tab={active ? "true" : undefined}
                  className={cn(
                    "group flex h-9 max-w-[200px] min-w-[8.5rem] shrink-0 items-center rounded-t-xl px-2.5 text-sm",
                    active
                      ? "relative z-10 bg-[var(--tab-active)] text-slate-900 after:absolute after:inset-x-0 after:-bottom-px after:h-px after:bg-[var(--tab-active)]"
                      : "mb-1 bg-[var(--tab)] text-slate-600 hover:bg-[var(--tab-hover)]"
                  )}
                >
                  <button
                    type="button"
                    onClick={() => {
                      if (!active) router.push(tab.href);
                    }}
                    className="flex min-w-0 flex-1 items-center gap-2 text-left"
                  >
                    <Icon className="size-3.5 shrink-0 opacity-80" />
                    <span className="truncate font-medium">{t(tab.title)}</span>
                  </button>
                  {tab.key === "/dashboard" ? null : (
                    <button
                      type="button"
                      aria-label={t("Close tab")}
                      onClick={() => closeTab(tab.key)}
                      className={cn(
                        "ml-1 flex size-5 shrink-0 items-center justify-center rounded-full text-slate-500 hover:bg-slate-300/80 hover:text-slate-900",
                        active ? "opacity-100" : "opacity-0 group-hover:opacity-100"
                      )}
                    >
                      <X className="size-3" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="min-w-0 flex-1" />
        )}

        <div className="flex shrink-0 items-center gap-2 self-center">
          <ThemeSwitch />
          <LanguageSwitch />
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button variant="ghost" className="h-9 gap-2 px-2">
                  <Avatar size="sm">
                    <AvatarFallback className="bg-blue-600 text-white">
                      {session?.name
                        .split(" ")
                        .map((part) => part[0])
                        .join("") ?? "AM"}
                    </AvatarFallback>
                  </Avatar>
                  <span className="hidden text-left md:block">
                    <span className="block text-sm font-medium text-slate-900">{session?.name}</span>
                    <span className="block text-xs text-slate-500">{session?.role ? t(session.role) : ""}</span>
                  </span>
                </Button>
              }
            />
            <DropdownMenuContent align="end" className="min-w-52">
              <DropdownMenuGroup>
                <DropdownMenuLabel>{t("Account")}</DropdownMenuLabel>
                {session?.role === "Staff" ? null : (
                  <>
                    <DropdownMenuItem onClick={() => router.push("/dashboard/settings")}>
                      <User /> {t("Profile")}
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => router.push("/dashboard/settings")}>
                      <Settings /> {t("Settings")}
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                  </>
                )}
                <DropdownMenuItem
                  variant="destructive"
                  onClick={() => {
                    logout();
                    router.push("/login");
                  }}
                >
                  <LogOut /> {t("Logout")}
                </DropdownMenuItem>
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
}
