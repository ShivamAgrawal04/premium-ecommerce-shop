"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Search,
  Menu,
  Sun,
  Moon,
  UserRound,
  Heart,
  Shield,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { SearchDialog } from "@/components/shared/search-dialog";
import { WhatsAppIcon } from "@/components/shared/whatsapp-icon";
import { navigation } from "@/config/navigation";
import { whatsappGeneralInquiry } from "@/lib/whatsapp";
import { cn } from "@/lib/utils";
import { useSession } from "@/components/providers/session-provider";
import { toggleThemeWithSpread } from "@/lib/theme-transition";
import { isAdminUser } from "@/lib/roles";

function useTheme() {
  const [theme, setThemeState] = React.useState<"light" | "dark">("light");
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    // Clear any leftover theme-wipe artifacts from older builds
    document.documentElement.classList.remove("theme-spreading");
    document.querySelector("[data-theme-spread]")?.remove();

    const stored = localStorage.getItem("theme") as "light" | "dark" | null;
    const detected =
      stored ??
      (window.matchMedia("(prefers-color-scheme: dark)").matches
        ? "dark"
        : "light");
    React.startTransition(() => {
      setThemeState(detected);
      setMounted(true);
    });
    document.documentElement.classList.toggle("dark", detected === "dark");
  }, []);

  const toggle = React.useCallback(
    (event?: React.MouseEvent) => {
      setThemeState((prev) =>
        toggleThemeWithSpread(
          prev,
          event
            ? { clientX: event.clientX, clientY: event.clientY }
            : null,
        ),
      );
    },
    [],
  );

  return { theme, toggle, mounted };
}

function iconBtnClass(overHero: boolean) {
  return cn(
    "h-9 w-9 shrink-0 sm:h-10 sm:w-10",
    overHero && "text-white hover:bg-white/10 hover:text-white",
  );
}

function isNavActive(pathname: string, href: string) {
  if (pathname === href || pathname.startsWith(`${href}/`)) {
    return true;
  }
  // Product pages belong to the Shop section
  if (href === "/shop" && pathname.startsWith("/products/")) {
    return true;
  }
  return false;
}

export function Header() {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const [scrolled, setScrolled] = React.useState(false);
  const [menuState, setMenuState] = React.useState({
    open: false,
    pathname: pathname,
  });
  const open = menuState.open && menuState.pathname === pathname;
  const setOpen = React.useCallback(
    (value: boolean) => {
      setMenuState({ open: value, pathname });
    },
    [pathname],
  );
  const [searchOpen, setSearchOpen] = React.useState(false);
  const { theme, toggle, mounted } = useTheme();
  const overHero = isHome && !scrolled;
  const { user, wishlistSlugs, ready } = useSession();
  const isAdmin = ready && isAdminUser(user);
  const wishlistCount = wishlistSlugs.size;

  React.useEffect(() => {
    if (!isHome) {
      setScrolled(true);
      return;
    }

    let ticking = false;
    let last = window.scrollY > 40;
    setScrolled(last);

    const handleScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const next = window.scrollY > 40;
        if (next !== last) {
          last = next;
          setScrolled(next);
        }
        ticking = false;
      });
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [isHome]);

  React.useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const closeMenu = () => setOpen(false);

  return (
    <header
      className={cn(
        "z-50 w-full max-w-[100vw] transition-[background-color,box-shadow] duration-300 [transform:translateZ(0)]",
        isHome ? "fixed left-0 right-0 top-0" : "sticky top-0",
        overHero
          ? "border-b-0 bg-gradient-to-b from-black/35 via-black/10 to-transparent shadow-none"
          : "border-b border-border/40 bg-background/92 backdrop-blur-xl",
      )}
    >
      <div className="px-3 pt-[env(safe-area-inset-top,0px)] sm:px-5 md:px-6 xl:px-16 2xl:px-32">
        <div className="flex h-14 items-center justify-between gap-2 sm:h-16 md:h-[4.25rem] xl:h-[4.5rem]">
          {/* Left: menu + brand */}
          <div className="z-10 flex min-w-0 flex-1 items-center gap-1 sm:gap-2">
            <Sheet open={open} onOpenChange={setOpen}>
              <SheetTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className={cn("xl:hidden", iconBtnClass(overHero))}
                  aria-label="Open menu"
                >
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent
                side="left"
                className="sheet-panel-left w-[min(100vw-2rem,320px)] overflow-y-auto"
              >
                <SheetHeader>
                  <SheetTitle className="text-left font-display text-xl tracking-wider">
                    Menu
                  </SheetTitle>
                </SheetHeader>

                <nav className="mt-6 flex flex-col">
                  {navigation.main.map((item, i) => {
                    const active = isNavActive(pathname, item.href);
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={closeMenu}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "flex items-center border-b border-border/40 py-3.5 text-sm uppercase tracking-[0.18em] transition-colors",
                          active
                            ? "border-l-2 border-l-brand bg-brand/8 pl-3 font-semibold text-brand"
                            : "pl-3.5 text-foreground/70 hover:text-foreground",
                        )}
                      >
                        <span
                          className={cn(
                            "mr-3 font-mono text-xs",
                            active ? "text-brand" : "text-muted-foreground",
                          )}
                        >
                          {String(i + 1).padStart(2, "0")}
                        </span>
                        {item.label}
                      </Link>
                    );
                  })}
                </nav>

                <div className="mt-6 space-y-2 border-t border-border/40 pt-6">
                  <Button asChild variant="outline" className="w-full justify-start gap-3">
                    <Link href="/account" onClick={closeMenu}>
                      <UserRound className="h-4 w-4" />
                      My account
                    </Link>
                  </Button>
                  <Button asChild variant="outline" className="w-full justify-start gap-3">
                    <Link href="/account?tab=wishlist" onClick={closeMenu}>
                      <Heart className="h-4 w-4" />
                      Wishlist
                      {wishlistCount > 0 && (
                        <span className="ml-auto rounded-full bg-brand px-2 py-0.5 text-[10px] text-brand-foreground">
                          {wishlistCount > 9 ? "9+" : wishlistCount}
                        </span>
                      )}
                    </Link>
                  </Button>
                  {isAdmin && (
                    <Button asChild variant="outline" className="w-full justify-start gap-3">
                      <Link href="/admin" onClick={closeMenu}>
                        <Shield className="h-4 w-4" />
                        Admin panel
                      </Link>
                    </Button>
                  )}
                  {mounted && (
                    <Button
                      type="button"
                      variant="outline"
                      className="w-full justify-start gap-3"
                      onClick={toggle}
                    >
                      {theme === "dark" ? (
                        <Sun className="h-4 w-4" />
                      ) : (
                        <Moon className="h-4 w-4" />
                      )}
                      {theme === "dark" ? "Light mode" : "Dark mode"}
                    </Button>
                  )}
                </div>

                <div className="mt-6 space-y-3">
                  <Button asChild variant="brand" className="w-full">
                    <a
                      href={whatsappGeneralInquiry()}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <WhatsAppIcon className="h-4 w-4" />
                      WhatsApp Us
                    </a>
                  </Button>
                  <Button asChild variant="outline" className="w-full">
                    <Link href="/book-appointment" onClick={closeMenu}>
                      Book appointment
                    </Link>
                  </Button>
                </div>
              </SheetContent>
            </Sheet>

            <Link
              href="/"
              className="flex min-w-0 items-center gap-2 text-left sm:gap-2.5"
            >
              <span
                className={cn(
                  "truncate font-display text-[1.05rem] uppercase leading-none tracking-[0.12em] sm:text-xl sm:tracking-[0.16em] md:text-[1.65rem] md:tracking-[0.14em] xl:text-2xl",
                  overHero ? "text-white" : "text-foreground",
                )}
              >
                The Gentleman
              </span>
              <span
                className={cn(
                  "hidden h-5 w-px sm:block",
                  overHero ? "bg-white/35" : "bg-border",
                )}
              />
              <span
                className={cn(
                  "hidden text-[10px] uppercase tracking-[0.28em] sm:inline md:text-xs",
                  overHero ? "text-white/70" : "text-muted-foreground",
                )}
              >
                Store
              </span>
            </Link>
          </div>

          {/* Desktop nav — extra-wide screens only so tablets keep the sheet */}
          <nav className="hidden flex-1 items-center justify-center gap-5 2xl:gap-8 xl:flex">
            {navigation.main.map((item) => {
              const active = isNavActive(pathname, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "relative whitespace-nowrap pb-1 text-[11px] uppercase tracking-[0.2em] transition-colors duration-200",
                    overHero
                      ? active
                        ? "font-semibold text-white"
                        : "text-white/70 hover:text-white"
                      : active
                        ? "font-semibold text-brand"
                        : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {item.label}
                  {active && (
                    <span
                      aria-hidden
                      className={cn(
                        "absolute inset-x-0 -bottom-0.5 h-0.5 rounded-full",
                        overHero ? "bg-[#C4A35A]" : "bg-brand",
                      )}
                    />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Right actions */}
          <div className="z-10 flex shrink-0 items-center gap-0 sm:gap-0.5 md:gap-1">
            {mounted && (
              <Button
                variant="ghost"
                size="icon"
                onClick={toggle}
                className={cn("hidden md:inline-flex", iconBtnClass(overHero))}
                aria-label={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
              >
                {theme === "dark" ? (
                  <Sun className="h-[18px] w-[18px]" />
                ) : (
                  <Moon className="h-[18px] w-[18px]" />
                )}
              </Button>
            )}
            <Button
              variant="ghost"
              size="icon"
              aria-label="Search products"
              onClick={() => setSearchOpen(true)}
              className={iconBtnClass(overHero)}
            >
              <Search className="h-[18px] w-[18px]" />
            </Button>
            <SearchDialog open={searchOpen} onOpenChange={setSearchOpen} />
            {wishlistCount > 0 && (
              <Button
                variant="ghost"
                size="icon"
                asChild
                className={cn(
                  "relative hidden lg:inline-flex",
                  iconBtnClass(overHero),
                )}
              >
                <Link
                  href="/account?tab=wishlist"
                  aria-label={`Wishlist (${wishlistCount} items)`}
                >
                  <Heart className="h-[18px] w-[18px]" />
                  <span className="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-brand text-[10px] font-medium text-brand-foreground">
                    {wishlistCount > 9 ? "9+" : wishlistCount}
                  </span>
                </Link>
              </Button>
            )}
            {isAdmin && (
              <Button
                variant="ghost"
                size="icon"
                asChild
                className={cn("hidden lg:inline-flex", iconBtnClass(overHero))}
              >
                <Link href="/admin" aria-label="Admin panel">
                  <Shield className="h-[18px] w-[18px]" />
                </Link>
              </Button>
            )}
            <Button
              variant="ghost"
              size="icon"
              asChild
              className={cn("hidden md:inline-flex", iconBtnClass(overHero))}
            >
              <Link href="/account" aria-label="My account">
                <UserRound className="h-[18px] w-[18px]" />
              </Link>
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className={cn(
                "hidden md:inline-flex",
                overHero
                  ? "text-[#4ADE80] hover:bg-white/10"
                  : "text-[#25D366]",
              )}
              asChild
            >
              <a
                href={whatsappGeneralInquiry()}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="WhatsApp"
              >
                <WhatsAppIcon className="h-[18px] w-[18px]" />
              </a>
            </Button>
          </div>
        </div>
      </div>
    </header>
  );
}
