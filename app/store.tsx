"use client";
import { createContext, useContext } from "react";
import { type Row, type Kind, tree } from "@/lib/model";
import {
  LayoutDashboard,
  BookOpen,
  Route,
  Network,
  ListChecks,
  CalendarDays,
  Library,
  FlaskConical,
  NotebookPen,
  History,
  ClipboardCheck,
  Layers,
  FolderKanban,
  Award,
  MessagesSquare,
  BriefcaseBusiness,
  ChartNoAxesColumn,
  ChartSpline,
  Activity,
  CalendarRange,
  Target,
  Settings2,
  Database,
  LifeBuoy,
  ShieldCheck,
  Globe,
  Terminal,
  Code,
  KeyRound,
  Scan,
  AppWindow,
  Workflow,
  Smartphone,
  MonitorCheck,
  Fingerprint,
  Siren,
  Search,
  Bug,
  Cloud,
  Container,
  Lock,
  Shield,
  Scale,
  Wifi,
  BrainCircuit,
  GraduationCap,
  Pencil,
  Trash2,
} from "lucide-react";
export const nav = [
  [
    "Workspace",
    "Overview",
    "My Learning",
    "Cybersecurity Roadmap",
    "Knowledge Tree",
    "Today's Tasks",
    "Study Planner",
  ],
  [
    "Learning Management",
    "Learning Resources",
    "Practical Labs",
    "Notes & Knowledge Base",
    "Revision Centre",
    "Assessments",
    "Flashcards",
  ],
  [
    "Career Development",
    "Projects & Portfolio",
    "Certifications",
    "Interview Preparation",
    "Job Applications",
    "Skills Matrix",
  ],
  [
    "Insights",
    "Progress Analytics",
    "Study Activity",
    "Learning Calendar",
    "Goals & Milestones",
  ],
  ["System", "Settings", "Data Management", "Help"],
];
export const pages = nav.flatMap((s) => s.slice(1));
export const icons = [
  LayoutDashboard,
  BookOpen,
  Route,
  Network,
  ListChecks,
  CalendarDays,
  Library,
  FlaskConical,
  NotebookPen,
  History,
  ClipboardCheck,
  Layers,
  FolderKanban,
  Award,
  MessagesSquare,
  BriefcaseBusiness,
  ChartNoAxesColumn,
  ChartSpline,
  Activity,
  CalendarRange,
  Target,
  Settings2,
  Database,
  LifeBuoy,
];
export const domainIcons = [
  ShieldCheck,
  Globe,
  Terminal,
  Code,
  KeyRound,
  Scan,
  AppWindow,
  Workflow,
  Smartphone,
  MonitorCheck,
  Fingerprint,
  Siren,
  Search,
  Bug,
  Cloud,
  Container,
  Lock,
  Shield,
  Scale,
  Wifi,
  BrainCircuit,
  GraduationCap,
];
export const modules: Record<number, Kind> = {
  4: "Task",
  5: "Plan",
  6: "Resource",
  7: "Lab",
  8: "Note",
  9: "Revision",
  10: "Question",
  11: "Flashcard",
  12: "Project",
  13: "Certification",
  14: "Interview",
  15: "Job",
  16: "Skill",
  18: "Session",
  19: "Task",
  20: "Goal",
};
export type Store = {
  ask: import("./action-dialog").Ask;
  rows: Row[];
  all: Row[];
  p: Row;
  t: ReturnType<typeof tree>;
  day: string;
  plan?: Row;
  timer?: Row;
  page: number;
  local: boolean;
  browser: boolean;
  go: (i: number) => void;
  open: (r: Row | null, tab?: string) => void;
  create: (k: Kind, attrs?: Record<string, string>) => void;
  save: (rs: Row[], replace?: boolean) => Promise<boolean>;
  patch: (r: Row, props: Record<string, string>) => Promise<boolean>;
  remove: (rs: Row[], key?: "deleted" | "archived") => void;
  modal: (v: string) => void;
  notify: (v: string) => void;
  start: (r?: Row) => void;
  complete: (r: Row) => void;
};
export const Context = createContext<Store>(null!);
export const useStore = () => useContext(Context);
export function RecordActions({
  row,
  compact = false,
  onEdit,
}: {
  row: Row;
  compact?: boolean;
  onEdit?: () => void;
}) {
  const { open, remove } = useStore();
  const label =
    row.kind === "Event" ? "activity entry for " + row.title : row.title;
  return (
    <span className={"record-actions" + (compact ? " compact-actions" : "")}>
      <button
        type="button"
        className="edit-record"
        aria-label={"Edit " + label}
        title={"Edit " + label}
        onClick={onEdit || (() => open(row))}
      >
        <Pencil size={15} />
        <span>Edit</span>
      </button>
      {row.kind !== "Profile" && (
        <button
          type="button"
          className="delete-record"
          aria-label={"Delete " + label}
          title={"Delete " + label}
          onClick={() => remove([row])}
        >
          <Trash2 size={15} />
          <span>Delete</span>
        </button>
      )}
    </span>
  );
}
export function Bar({ value }: { value: number }) {
  return (
    <div className="bar">
      <i style={{ width: value + "%" }} />
    </div>
  );
}
export function Empty({ children }: { children: React.ReactNode }) {
  return <div className="empty">{children}</div>;
}
export function Mark({ title, q }: { title: string; q: string }) {
  const i = q ? title.toLowerCase().indexOf(q.toLowerCase()) : -1;
  return i < 0 ? (
    <>{title}</>
  ) : (
    <>
      {title.slice(0, i)}
      <mark>{title.slice(i, i + q.length)}</mark>
      {title.slice(i + q.length)}
    </>
  );
}
export function DomainIcon({ row }: { row?: Row }) {
  const Icon = domainIcons[+(row?.number || 1) - 1] || ShieldCheck;
  return (
    <span className="tile">
      <Icon size={19} />
    </span>
  );
}
export function Dialog({
  children,
  close,
  wide = false,
}: {
  children: React.ReactNode;
  close: () => void;
  wide?: boolean;
}) {
  return (
    <dialog
      className={wide ? "wide" : ""}
      aria-label="Workspace dialog"
      ref={(d) => {
        if (d && !d.open) d.showModal();
      }}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div className="dialog">{children}</div>
    </dialog>
  );
}
