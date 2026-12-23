"use client";

import Link from "next/link";
import { EAD_ENABLED } from "@/config/ead";
import { usePathname } from "next/navigation";
import { ChevronRight, Home } from "lucide-react";
import React from "react";

const routeLabels: Record<string, string> = {
  portal: "Início",
  courses: "Cursos",
  course: "Meus cursos",
  lesson: "Aulas",
  gamificacao: "Conquistas",
  certificates: "Certificados",
  community: "Comunidade",
  profile: "Perfil",
  settings: "Configurações",
  support: "Suporte",
  admin: "Admin",
  users: EAD_ENABLED ? "Usuários e permissões" : "Contas de acesso",
  inscricoes: "Inscrições",
  financeiro: "Financeiro",
  mensagens: "WhatsApp",
  approvals: "Aprovações",
  blog: "Diário Visual",
  events: "Eventos ao vivo",
  google: "Google",
  logs: "Histórico",
  utilities: "Utilidades",
  recursos: "Recursos",
  analytics: "Análises",
  gamification: "Gamificação",
  "public-docs": "Documentos",
  enrollments: "Alunos e matrículas",
  applications: "Interessados e inscrições",
  assessments: "Avaliações",
  submissions: "Correções",
  calendar: "Calendário",
  books: "Livros",
  gallery: "Galeria",
  new: "Novo",
};

export default function Breadcrumbs({
  className = "",
}: {
  className?: string;
}) {
  const pathname = usePathname();

  if (!pathname || pathname === "/portal") return null;

  const pathParts = pathname.split("/").filter((p) => p !== "");

  // Create breadcrumb items
  const items = pathParts.map((part, index) => {
    const href = "/" + pathParts.slice(0, index + 1).join("/");
    const isLast = index === pathParts.length - 1;

    // Label heuristic:
    // 1. Try our dictionary
    // 2. If it is long or a UUID/Firestore ID, label it as 'Detalhes'
    // 3. Otherwise, capitalize
    let label = routeLabels[part];
    if (!label) {
      if (part.length > 15) {
        label = "Detalhes";
      } else {
        label = part.charAt(0).toUpperCase() + part.slice(1);
      }
    }

    return {
      href: href === "/portal/course" ? "/portal/courses" : href,
      label,
      isLast,
    };
  });

  return (
    <nav
      aria-label="Breadcrumb"
      className={`mb-4 hidden items-center space-x-2 text-sm md:flex ${className}`}
    >
      <Link
        href={pathname.startsWith("/admin") ? "/admin" : "/portal"}
        aria-label={
          pathname.startsWith("/admin")
            ? "Visão geral do painel"
            : "Início do portal"
        }
        className="inline-flex min-h-11 min-w-11 justify-center rounded-xl border border-stone-200 bg-white px-3 text-stone-600 hover:bg-stone-50 transition-colors items-center"
      >
        <Home size={14} className="mr-1" />
      </Link>

      {items.map((item, index) => {
        // The home icon already represents the first application segment.
        if (item.href === "/portal" || item.href === "/admin") return null;

        return (
          <React.Fragment key={item.href}>
            <ChevronRight size={14} className="text-stone-300 flex-shrink-0" />
            <Link
              href={item.href}
              className={`inline-flex min-h-11 items-center rounded-xl border border-stone-200 bg-white px-3 transition-colors truncate max-w-[150px] ${
                item.isLast
                  ? "text-stone-800 font-medium pointer-events-none"
                  : "text-stone-500 hover:text-stone-800"
              }`}
            >
              {item.label}
            </Link>
          </React.Fragment>
        );
      })}
    </nav>
  );
}
