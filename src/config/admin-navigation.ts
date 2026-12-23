import type { LucideIcon } from "lucide-react";
import {
  Activity,
  BookOpen,
  Calendar,
  Check,
  ClipboardCheck,
  ClipboardList,
  FileText,
  Globe,
  Inbox,
  LayoutDashboard,
  Library,
  MessageCircle,
  PenTool,
  Settings,
  Users,
  Wallet,
} from "lucide-react";
import { EAD_ENABLED } from "@/config/ead";

export interface AdminNavigationItem {
  icon: LucideIcon;
  label: string;
  path: string;
}

export interface AdminNavigationGroup {
  label:
    | "Visão geral"
    | "Gestão"
    | "Cursos e agenda"
    | "Portal EAD"
    | "Conteúdo"
    | "Sistema";
  items: AdminNavigationItem[];
}

const EAD_GROUP: AdminNavigationGroup = {
  label: "Portal EAD",
  items: [
    { icon: Check, label: "Aprovações", path: "/admin/approvals" },
    { icon: FileText, label: "Avaliações", path: "/admin/assessments" },
    {
      icon: ClipboardList,
      label: "Correções",
      path: "/admin/assessments/submissions",
    },
    {
      icon: ClipboardCheck,
      label: "Aprovação de recursos",
      path: "/admin/recursos",
    },
    { icon: Calendar, label: "Eventos Ao Vivo", path: "/admin/events" },
    { icon: Settings, label: "Utilidades", path: "/admin/utilities" },
  ],
};

export const ADMIN_NAVIGATION_GROUPS: AdminNavigationGroup[] = [
  {
    label: "Visão geral",
    items: [{ icon: LayoutDashboard, label: "Visão Geral", path: "/admin" }],
  },
  {
    label: "Gestão",
    items: [
      { icon: Inbox, label: "Inscrições", path: "/admin/inscricoes" },
      { icon: Wallet, label: "Financeiro", path: "/admin/financeiro" },
      { icon: MessageCircle, label: "WhatsApp", path: "/admin/mensagens" },
    ],
  },
  {
    label: "Cursos e agenda",
    items: [
      { icon: BookOpen, label: "Cursos", path: "/admin/courses" },
      { icon: Calendar, label: "Calendário", path: "/admin/calendar" },
    ],
  },
  ...(EAD_ENABLED ? [EAD_GROUP] : []),
  {
    label: "Conteúdo",
    items: [
      { icon: PenTool, label: "Diário Visual", path: "/admin/blog" },
      { icon: BookOpen, label: "Galeria", path: "/admin/gallery" },
      { icon: FileText, label: "Documentos", path: "/admin/public-docs" },
      { icon: Library, label: "Livros", path: "/admin/books" },
    ],
  },
  {
    label: "Sistema",
    items: [
      { icon: Users, label: "Contas de acesso", path: "/admin/users" },
      { icon: Globe, label: "Google", path: "/admin/google" },
      { icon: Activity, label: "Histórico do sistema", path: "/admin/logs" },
      { icon: Settings, label: "Configurações", path: "/admin/settings" },
    ],
  },
];

export function isAdminRouteActive(pathname: string | null, itemPath: string) {
  if (!pathname) return false;
  if (itemPath === "/admin") return pathname === itemPath;

  const matches = pathname === itemPath || pathname.startsWith(`${itemPath}/`);
  const hasMoreSpecificMatch = ADMIN_NAVIGATION_GROUPS.some((group) =>
    group.items.some(
      (item) =>
        item.path !== itemPath &&
        item.path.startsWith(`${itemPath}/`) &&
        (pathname === item.path || pathname.startsWith(`${item.path}/`)),
    ),
  );
  return matches && !hasMoreSpecificMatch;
}
