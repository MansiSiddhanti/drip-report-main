import { Suspense, useState } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { Sidebar, SidebarNav, NAV_ITEMS } from "@/components/Sidebar";
import { UserMenu } from "@/components/UserMenu";
import { AlertsBell } from "@/components/AlertsBell";
import { PageLoader } from "@/components/common/States";
import { useAuth } from "@/hooks/useAuth";
import { useRealtimeSync } from "@/hooks/useRealtimeSync";
import { useFarmAutomation } from "@/hooks/useIrrigationDecision";

/** Background services that must run exactly once per signed-in session. */
const FarmServices = () => {
  useRealtimeSync();
  useFarmAutomation();
  return null;
};

export const AppLayout = () => {
  const { user, loading } = useAuth();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  if (loading) return <PageLoader label="Signing you in…" />;
  if (!user) return <Navigate to="/auth" replace state={{ from: location.pathname }} />;

  const current = NAV_ITEMS.find((n) => ("end" in n ? location.pathname === n.to : location.pathname.startsWith(n.to)));

  return (
    <div className="min-h-screen bg-background">
      <FarmServices />
      <Sidebar />

      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="w-72 border-0 p-0 [&>button]:text-white">
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <SidebarNav onNavigate={() => setMobileOpen(false)} />
        </SheetContent>
      </Sheet>

      <div className="lg:pl-64">
        <header
          data-app-header
          className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b bg-background/85 px-4 backdrop-blur supports-[backdrop-filter]:bg-background/70 sm:px-6"
        >
          <Button
            variant="ghost"
            size="icon"
            className="-ml-2 lg:hidden"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation"
          >
            <Menu className="h-5 w-5" />
          </Button>
          <p className="truncate text-sm font-medium text-muted-foreground">{current?.label ?? "FarmBuddy"}</p>
          <div className="ml-auto flex items-center gap-1">
            <AlertsBell />
            <UserMenu />
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1400px] px-4 pb-12 pt-6 sm:px-6 lg:px-8">
          <Suspense fallback={<PageLoader />}>
            <Outlet />
          </Suspense>
        </main>
      </div>
    </div>
  );
};
