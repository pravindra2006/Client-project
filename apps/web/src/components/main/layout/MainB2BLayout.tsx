import * as React from "react";
import { Outlet } from "react-router-dom";
import { DEFAULT_MAIN_NAV, fetchCmsShellWithRetry } from "@/api/cms";
import type { MainShellData } from "@/lib/state";
import { QuoteDrawer } from "../quote";
import { MainFooter } from "./MainFooter";
import { MainHeader } from "./MainHeader";

export function MainB2BLayout() {
  const [shell, setShell] = React.useState<MainShellData>({
    configured: false,
    identity: {},
    mainNav: DEFAULT_MAIN_NAV,
    footerNav: [],
    categories: [],
  });

  React.useEffect(() => {
    let active = true;
    fetchCmsShellWithRetry()
      .then((data) => {
        if (!active) return;
        setShell({
          ...data,
          mainNav: data.mainNav.length > 0 ? data.mainNav : DEFAULT_MAIN_NAV,
        });
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const footerLinks =
    shell.footerNav.length > 0 ? shell.footerNav : shell.mainNav;

  return (
    <div className="flex min-h-screen flex-col bg-ivory text-charcoal overflow-x-clip">
      <MainHeader
        identity={shell.identity}
        navItems={shell.mainNav}
        categories={shell.categories}
      />
      <div className="flex-1">
        <React.Suspense
          fallback={
            <div
              className="section-container min-h-screen py-12"
              aria-busy="true"
            />
          }
        >
          <Outlet context={shell} />
        </React.Suspense>
      </div>
      <MainFooter
        identity={shell.identity}
        navItems={footerLinks}
        categories={shell.categories}
      />
      <QuoteDrawer whatsappNumber={shell.identity.whatsapp} />
    </div>
  );
}
