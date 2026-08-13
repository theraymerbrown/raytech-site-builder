import { useAuth } from "@/_core/hooks/useAuth";
import DashboardLayout from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { trpc } from "@/lib/trpc";
import { ArrowUpRight, CalendarDays, CircleAlert, FolderPlus, Layers3, Plus, SlidersHorizontal } from "lucide-react";
import { useMemo, useState } from "react";
import { Link, useLocation } from "wouter";

function statusTone(status: string) {
  if (status === "Blocked") return "bg-red-700";
  if (status === "Complete") return "bg-emerald-700";
  if (status === "In Progress") return "bg-amber-500";
  return "bg-stone-400";
}

function ProjectCard({ project }: { project: { id: number; businessName: string; clientName: string; assigneeName: string | null; completionPercent: number; currentStage: string; currentStep: string; currentStatus: string; blockedCount: number; dueAt: Date | null } }) {
  return (
    <Link href={`/projects/${project.id}`} className="group block border border-border bg-card p-5 transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-[5px_5px_0_0_oklch(0.21_0.014_35)]">
      <div className="flex items-start justify-between gap-3"><div><p className="font-editorial text-2xl leading-none">{project.businessName}</p><p className="mt-2 font-mono-detail text-[9px] uppercase tracking-[0.16em] text-muted-foreground">{project.clientName}</p></div><ArrowUpRight className="h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" /></div>
      <div className="mt-7 border-t border-border pt-4"><div className="flex items-center justify-between text-[10px] uppercase tracking-[0.13em]"><span>{project.currentStage}</span><span className="font-mono-detail">{project.completionPercent}%</span></div><div className="mt-2 h-1 bg-muted"><div className="h-full bg-foreground transition-all" style={{ width: `${project.completionPercent}%` }} /></div></div>
      <div className="mt-4 flex items-center justify-between gap-2"><span className="truncate text-xs text-muted-foreground">{project.assigneeName || "Unassigned"}</span><span className={`flex items-center gap-1.5 border px-2 py-1 font-mono-detail text-[8px] uppercase tracking-[0.1em] ${project.currentStatus === "Blocked" ? "border-red-800 text-red-800" : project.currentStatus === "Complete" ? "border-emerald-800 text-emerald-800" : project.currentStatus === "In Progress" ? "border-amber-700 text-amber-800" : "border-stone-400 text-muted-foreground"}`}><span className={`h-1.5 w-1.5 ${statusTone(project.currentStatus)}`} />{project.currentStatus}</span></div>
    </Link>
  );
}

function DashboardContent() {
  const { user, isAuthenticated } = useAuth();
  const [, setLocation] = useLocation();
  const [assigneeFilter, setAssigneeFilter] = useState("all");
  const isOwner = user?.role === "admin";
  const dashboard = trpc.projects.dashboard.useQuery(undefined, { enabled: isAuthenticated });
  const projects = trpc.projects.list.useQuery(undefined, { enabled: isAuthenticated });
  const technicians = trpc.projects.technicians.useQuery(undefined, { enabled: isAuthenticated && isOwner });
  const visibleProjects = useMemo(() => projects.data?.filter(project => project.completionPercent < 100 && (assigneeFilter === "all" || String(project.assigneeId ?? "unassigned") === assigneeFilter)) ?? [], [projects.data, assigneeFilter]);

  if (projects.isLoading || dashboard.isLoading) return <DashboardSkeleton />;
  const stats = [
    { label: "Active projects", value: dashboard.data?.totalActiveProjects ?? 0, icon: Layers3 },
    { label: "Due this week", value: dashboard.data?.dueThisWeek ?? 0, icon: CalendarDays },
    { label: "Steps blocked", value: dashboard.data?.blockedSteps ?? 0, icon: CircleAlert },
  ];
  return (
    <section className="page-enter">
      <div className="grid gap-8 border-b border-foreground pb-8 lg:grid-cols-[1.35fr_0.65fr] lg:items-end">
        <div><p className="font-mono-detail text-[10px] uppercase tracking-[0.25em] text-muted-foreground">{isOwner ? "Owner's desk" : "Assigned production"}</p><h1 className="font-editorial mt-3 max-w-3xl text-5xl leading-[0.86] tracking-[-0.045em] sm:text-7xl">{isOwner ? <>Every project,<br /><i className="font-normal">in its place.</i></> : <>Your work,<br /><i className="font-normal">in focus.</i></>}</h1></div>
        <div className="flex flex-col gap-4 lg:items-end"><p className="max-w-xs text-sm leading-6 text-muted-foreground lg:text-right">A clear read on the Raytech workflow, from initial clarity through final handoff.</p>{isOwner && <Button onClick={() => setLocation("/projects/new")} className="w-full rounded-none bg-primary px-5 text-[11px] uppercase tracking-[0.18em] sm:w-auto"><Plus className="h-4 w-4" />Create project</Button>}</div>
      </div>
      <div className="grid border-b border-border sm:grid-cols-3">{stats.map((stat, index) => <article key={stat.label} className={`relative py-6 ${index !== 0 ? "sm:border-l sm:border-border sm:pl-7" : ""}`}><stat.icon className="absolute right-1 top-7 h-4 w-4 text-muted-foreground" /><p className="font-mono-detail text-[9px] uppercase tracking-[0.17em] text-muted-foreground">{stat.label}</p><p className="font-editorial mt-2 text-5xl leading-none">{stat.value}</p></article>)}</div>
      <div className="mt-9 flex flex-wrap items-end justify-between gap-5"><div><p className="font-mono-detail text-[10px] uppercase tracking-[0.22em] text-muted-foreground">Pipeline / active client work</p><h2 className="font-editorial mt-1 text-4xl leading-none">The current slate</h2></div>{isOwner ? <div className="w-full sm:w-56"><label className="mb-1.5 flex items-center gap-2 font-mono-detail text-[9px] uppercase tracking-[0.15em] text-muted-foreground"><SlidersHorizontal className="h-3 w-3" />Filter by technician</label><Select value={assigneeFilter} onValueChange={setAssigneeFilter}><SelectTrigger className="h-10 rounded-none border-border bg-card"><SelectValue /></SelectTrigger><SelectContent className="rounded-none"><SelectItem value="all">All assignments</SelectItem><SelectItem value="unassigned">Unassigned</SelectItem>{technicians.data?.map(tech => <SelectItem key={tech.id} value={String(tech.id)}>{tech.name || tech.email || `Technician ${tech.id}`}</SelectItem>)}</SelectContent></Select></div> : <p className="flex items-center gap-2 border border-border px-3 py-2 font-mono-detail text-[9px] uppercase tracking-[0.13em] text-muted-foreground"><SlidersHorizontal className="h-3 w-3" />Filtered to my assignments</p>}</div>
      {visibleProjects.length > 0 ? <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{visibleProjects.map(project => <ProjectCard key={project.id} project={project} />)}</div> : <EmptyState isOwner={isOwner} onCreate={() => setLocation("/projects/new")} />}
      <div className="mt-12 grid gap-4 border-t border-border pt-7 lg:grid-cols-[0.8fr_1.2fr]"><div><p className="font-mono-detail text-[9px] uppercase tracking-[0.2em] text-muted-foreground">Recently completed</p><h2 className="font-editorial mt-2 text-3xl leading-none">Closed with care.</h2></div><div>{dashboard.data?.recentlyCompleted?.length ? <div className="divide-y divide-border border-y border-border">{dashboard.data.recentlyCompleted.map(project => <Link key={project.id} href={`/projects/${project.id}`} className="flex items-center justify-between gap-5 py-3 text-sm transition-colors hover:text-muted-foreground"><span className="font-medium">{project.businessName}</span><span className="font-mono-detail text-[9px] uppercase tracking-[0.14em]">100% complete</span></Link>)}</div> : <p className="border-y border-border py-5 text-sm text-muted-foreground">Completed projects will appear here as the team closes each Raytech workflow.</p>}</div></div>
    </section>
  );
}

function EmptyState({ isOwner, onCreate }: { isOwner: boolean; onCreate: () => void }) { return <div className="mt-5 grid-paper border border-border bg-card px-6 py-14 text-center"><FolderPlus className="mx-auto h-7 w-7" /><h3 className="font-editorial mt-5 text-4xl leading-none">{isOwner ? "Start the next great project." : "No work is assigned to you yet."}</h3><p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-muted-foreground">{isOwner ? "Create a client record to open a ten-step Raytech workflow and give the team a shared production view." : "When an owner assigns a client project to you, it will appear in this pipeline."}</p>{isOwner && <Button onClick={onCreate} className="mt-6 rounded-none text-[11px] uppercase tracking-[0.17em]"><Plus className="h-4 w-4" />Create the first project</Button>}</div>; }
function DashboardSkeleton() { return <div className="space-y-7"><Skeleton className="h-48 w-full rounded-none" /><div className="grid grid-cols-3 gap-5"><Skeleton className="h-24 rounded-none" /><Skeleton className="h-24 rounded-none" /><Skeleton className="h-24 rounded-none" /></div><Skeleton className="h-64 w-full rounded-none" /></div>; }
export default function Home() { return <DashboardLayout><DashboardContent /></DashboardLayout>; }
