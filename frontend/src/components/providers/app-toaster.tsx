"use client";

import * as React from "react";
import { Toaster } from "sonner";

function useDocumentTheme() {
  const [theme, setTheme] = React.useState<"light" | "dark">("light");

  React.useEffect(() => {
    const readTheme = () => {
      setTheme(
        document.documentElement.classList.contains("dark") ? "dark" : "light",
      );
    };

    readTheme();

    const observer = new MutationObserver(readTheme);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    return () => observer.disconnect();
  }, []);

  return theme;
}

export function AppToaster() {
  const theme = useDocumentTheme();
  const isDev = process.env.NODE_ENV === "development";

  return (
    <Toaster
      theme={theme}
      position="top-right"
      richColors
      closeButton
      expand={isDev}
      visibleToasts={isDev ? 5 : 3}
      duration={isDev ? 6000 : 4000}
      gap={10}
      offset={{ top: "calc(1rem + env(safe-area-inset-top, 0px))" }}
      toastOptions={{
        classNames: {
          toast:
            "font-sans !border-border !bg-background !text-foreground !shadow-medium",
          title: "text-sm font-medium",
          description: "text-xs text-muted-foreground",
          actionButton: "!bg-brand !text-brand-foreground",
          cancelButton: "!bg-secondary !text-secondary-foreground",
          closeButton:
            "!border-border !bg-background !text-muted-foreground hover:!text-foreground",
        },
      }}
    />
  );
}
