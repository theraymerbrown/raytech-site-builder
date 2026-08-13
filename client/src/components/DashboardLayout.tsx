import { useAuth } from "@/_core/hooks/useAuth";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Sidebar, SidebarContent, SidebarFooter, SidebarHeader, SidebarInset, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { startLogin } from "@/const";
import { useIsMobile } from "@/hooks/useMobile";
import { FolderKanban, LayoutDashboard, LogOut, Plus, PanelLeft } from "lucide-react";
import { useLocation } from "wouter";
import { DashboardLayoutSkeleton } from "./DashboardLayoutSkeleton";

const menuItems = [
  { icon: LayoutDashboard, label: "Overview", path: "/" },
  { icon: FolderKanban, label: "Pipeline", path: "/pipeline" },
];

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { loading, user } = useAuth();
  if (loading) return <DashboardLayoutSkeleton />;
  if (!user) {
    return (
      <main className="grid-paper flex min-h-screen items-center justify-center p-6">
        <section className="w-full max-w-md border border-border bg-card p-9 text-center shadow-[8px_8px_0_0_oklch(0.22_0.014_35)]">
          <p className="font-mono-detail text-[10px] uppercase tracking-[0.28em] text-muted-foreground">Raytech Services</p>
          <h1 className="font-editorial mt-5 text-5xl leading-none">Production, in focus.</h1>
          <p className="mt-5 text-sm leading-6 text-muted-foreground">Sign in to view the production workspace assigned to you.</p>
          <Button onClick={() => startLogin()} className="mt-8 w-full rounded-none bg-primary uppercase tracking-[0.18em]" size="lg">Sign in</Button>
        </section>
      </main>
    );
  }
  return <DashboardLayoutContent>{children}</DashboardLayoutContent>;
}

function DashboardLayoutContent({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const [location, setLocation] = useLocation();
  const isMobile = useIsMobile();
  const isOwner = user?.role === "admin";
  const activeMenuItem = menuItems.find(item => item.path === location) ?? menuItems[0];
  const pageTitle = location === "/projects/new"
    ? "New Project"
    : location.endsWith("/edit")
      ? "Edit Project"
      : location.startsWith("/projects/")
        ? "Project Workspace"
        : activeMenuItem.label;

  return (
    <SidebarProvider>
      <Sidebar collapsible="icon" className="border-r border-sidebar-border">
        <SidebarHeader className="h-24 border-b border-sidebar-border p-0">
          <div className="flex h-full items-center gap-3 px-5 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-2">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center border border-foreground font-editorial text-2xl leading-none">R</span>
            <div className="min-w-0 group-data-[collapsible=icon]:hidden">
              <p className="font-mono-detail text-[9px] uppercase tracking-[0.25em] text-muted-foreground">Raytech</p>
              <p className="font-editorial text-xl leading-none">Production</p>
            </div>
          </div>
        </SidebarHeader>
        <SidebarContent className="px-3 py-6">
          <p className="mb-3 px-3 font-mono-detail text-[9px] uppercase tracking-[0.2em] text-muted-foreground group-data-[collapsible=icon]:hidden">Workspace</p>
          <SidebarMenu>
            {menuItems.map(item => (
              <SidebarMenuItem key={item.path}>
                <SidebarMenuButton isActive={location === item.path} onClick={() => setLocation(item.path)} tooltip={item.label} className="h-10 rounded-none font-medium">
                  <item.icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
          {isOwner && (
            <Button onClick={() => setLocation("/projects/new")} className="mt-8 w-full rounded-none bg-primary px-3 text-[11px] uppercase tracking-[0.16em] group-data-[collapsible=icon]:w-10 group-data-[collapsible=icon]:px-0" size="sm">
              <Plus className="h-4 w-4" /><span className="group-data-[collapsible=icon]:hidden">New project</span>
            </Button>
          )}
        </SidebarContent>
        <SidebarFooter className="border-t border-sidebar-border p-3">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="flex w-full items-center gap-3 p-2 text-left outline-none transition-colors hover:bg-sidebar-accent focus-visible:ring-2 focus-visible:ring-ring group-data-[collapsible=icon]:justify-center">
                <Avatar className="h-8 w-8 rounded-none border border-border"><AvatarFallback className="rounded-none bg-accent text-xs font-semibold">{user?.name?.slice(0, 1).toUpperCase() || "R"}</AvatarFallback></Avatar>
                <div className="min-w-0 group-data-[collapsible=icon]:hidden"><p className="truncate text-xs font-semibold">{user?.name || "Raytech user"}</p><p className="mt-0.5 font-mono-detail text-[9px] uppercase tracking-[0.12em] text-muted-foreground">{isOwner ? "Owner" : "Technician"}</p></div>
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="rounded-none">
              <DropdownMenuItem onClick={logout} className="cursor-pointer rounded-none text-destructive focus:text-destructive"><LogOut className="mr-2 h-4 w-4" />Sign out</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </SidebarFooter>
      </Sidebar>
      <SidebarInset className="min-w-0 bg-background">
        <header className="flex h-16 items-center justify-between border-b border-border px-5 sm:h-20 sm:px-9">
          <div className="flex items-center gap-3"><SidebarTrigger className="rounded-none md:hidden" /><div><p className="font-mono-detail text-[9px] uppercase tracking-[0.22em] text-muted-foreground">{isMobile ? "Raytech" : "Raytech Services / Client Production"}</p><p className="font-editorial text-2xl leading-none sm:text-3xl">{pageTitle}</p></div></div>
          <div className="hidden items-center gap-2 sm:flex"><span className="h-1.5 w-1.5 bg-emerald-700 status-dot" /><span className="font-mono-detail text-[9px] uppercase tracking-[0.18em] text-muted-foreground">Workspace live</span></div>
        </header>
        <main className="min-h-[calc(100vh-4rem)] p-5 sm:min-h-[calc(100vh-5rem)] sm:p-9">{children}</main>
      </SidebarInset>
    </SidebarProvider>
  );
}
