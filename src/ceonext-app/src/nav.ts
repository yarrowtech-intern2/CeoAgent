import {
  Home,
  MessageCircle,
  Users,
  ListChecks,
  Handshake,
  BookOpen,
  FolderOpen,
  Globe,
  Calendar,
  Brain,
  FileText,
  Folder,
  PlugZap,
  Wrench,
  ChartColumn,
  Settings,
  type AnimatedIconType,
} from "./components/AnimatedIcons";

export type ViewKey =
  | "home"
  | "chat"
  | "agents"
  | "tasks"
  | "crm"
  | "playbook"
  | "portfolio"
  | "scheduler"
  | "knowledge"
  | "documents"
  | "files"
  | "accounts"
  | "tools"
  | "analytics"
  | "settings";

export interface NavItem {
  key: ViewKey;
  label: string;
  icon: AnimatedIconType;
  href?: string;
}

export const NAV_ITEMS: NavItem[] = [
  { key: "home", label: "Home", icon: Home },
  { key: "chat", label: "Chat", icon: MessageCircle },
  { key: "agents", label: "Agents", icon: Users },
  { key: "tasks", label: "Tasks", icon: ListChecks },
  { key: "crm", label: "CRM", icon: Handshake },
  { key: "playbook", label: "Playbook", icon: BookOpen },
  { key: "portfolio", label: "Portfolio", icon: FolderOpen },
  // Website building redirects to a fixed address (see /api/website-builder);
  // it's intentionally not a ViewKey (no in-app view) â€” opens in a new tab.
  { key: "home", label: "Make sites", icon: Globe, href: "/api/website-builder" },
  { key: "scheduler", label: "Calendar", icon: Calendar },
  { key: "knowledge", label: "Database", icon: Brain },
  { key: "documents", label: "Documents", icon: FileText },
  { key: "files", label: "Files", icon: Folder },
  { key: "accounts", label: "Accounts", icon: PlugZap },
  { key: "tools", label: "Tools", icon: Wrench },
  { key: "analytics", label: "Analytics", icon: ChartColumn },
  { key: "settings", label: "Settings", icon: Settings },
];

