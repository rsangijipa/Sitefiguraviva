import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  ImagePlus,
  Inbox,
  MessageCircle,
  Plus,
  TriangleAlert,
  Wallet,
} from "lucide-react";
import { requireAdmin } from "@/lib/auth/server";
import { CourseOfferAlerts } from "@/components/admin/courses/CourseOfferAlerts";
import { OperationsUnavailable } from "@/features/operations/components/OperationsUnavailable";
import {
  formatMoney,
  summarizeMonth,
} from "@/features/operations/domain/finance";
import { TEMPLATE_KIND_LABEL } from "@/features/operations/domain/types";
import { loadDailyOverview } from "@/features/operations/server/repository.server";
import styles from "./Dashboard.module.css";

const shortcuts = [
  {
    label: "Novo curso",
    description: "Cadastrar uma formação",
    href: "/admin/courses/new",
    icon: Plus,
    tone: "green",
  },
  {
    label: "Cursos",
    description: "Publicar e abrir inscrições",
    href: "/admin/courses",
    icon: BookOpen,
    tone: "blue",
  },
  {
    label: "Calendário",
    description: "Encontros e atividades",
    href: "/admin/calendar",
    icon: CalendarDays,
    tone: "amber",
  },
  {
    label: "Adicionar foto",
    description: "Atualizar a galeria",
    href: "/admin/gallery/new",
    icon: ImagePlus,
    tone: "violet",
  },
];

/** Visão geral enquanto o portal EAD está oculto: inscrições, dinheiro e contatos. */
export default async function LaunchDashboard() {
  await requireAdmin();
  const overview = await loadDailyOverview().catch((error: unknown) => ({
    error,
  }));

  return (
    <div className={styles.dashboard}>
      <header className={styles.heading}>
        <div>
          <p className={styles.eyebrow}>Seu espaço de gestão</p>
          <h1>Visão geral</h1>
          <p>O que precisa da sua atenção hoje.</p>
        </div>
      </header>
      {"error" in overview ? (
        <OperationsUnavailable error={overview.error} />
      ) : (
        <Overview overview={overview} />
      )}
      <CourseOfferAlerts />
      <section aria-labelledby="admin-shortcuts">
        <div className={styles.sectionHeading}>
          <h2 id="admin-shortcuts">Acesso rápido</h2>
        </div>
        <div className={styles.shortcuts}>
          {shortcuts.map((action) => (
            <Link
              key={action.href}
              href={action.href}
              className={styles.shortcut}
              data-tone={action.tone}
            >
              <span className={styles.icon}>
                <action.icon size={20} aria-hidden="true" />
              </span>
              <div>
                <strong>{action.label}</strong>
                <p>{action.description}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}

function Overview({
  overview,
}: {
  overview: Awaited<ReturnType<typeof loadDailyOverview>>;
}) {
  const { signups, charges, expenses, contacts, today } = overview;
  const summary = summarizeMonth(charges, expenses, today.slice(0, 7), today);
  const fresh = signups.filter((signup) => signup.status === "nova").length;
  const talking = signups.filter(
    (signup) => signup.status === "em_contato",
  ).length;
  const stats = [
    {
      label: "Inscrições novas",
      value: String(fresh),
      description: `${talking} em contato, aguardando confirmação`,
      icon: Inbox,
      tone: "blue",
      href: "/admin/inscricoes",
    },
    {
      label: "Mensagens para hoje",
      value: String(contacts.length),
      description: "Com o texto pronto para enviar",
      icon: MessageCircle,
      tone: "green",
      href: "/admin/mensagens",
    },
    {
      label: "Recebido no mês",
      value: formatMoney(summary.receivedCents),
      description: `Falta receber ${formatMoney(summary.toReceiveCents)} neste mês`,
      icon: Wallet,
      tone: "violet",
      href: "/admin/financeiro",
    },
    {
      label: "Pagamentos atrasados",
      value: formatMoney(summary.overdueCents),
      description:
        summary.overdueCount === 1
          ? "1 cobrança vencida"
          : `${summary.overdueCount} cobranças vencidas`,
      icon: TriangleAlert,
      tone: "amber",
      href: "/admin/financeiro",
    },
  ];
  return (
    <>
      <section className={styles.stats} aria-label="Indicadores principais">
        {stats.map((stat) => (
          <Link
            key={stat.label}
            href={stat.href}
            className={styles.stat}
            data-tone={stat.tone}
          >
            <div className={styles.statTop}>
              <span className={styles.icon}>
                <stat.icon size={21} aria-hidden="true" />
              </span>
              <ArrowRight size={17} aria-hidden="true" />
            </div>
            <p className={styles.statLabel}>{stat.label}</p>
            <strong className={styles.statValue} style={{ fontSize: 26 }}>
              {stat.value}
            </strong>
            <p className={styles.statDescription}>{stat.description}</p>
          </Link>
        ))}
      </section>
      <section className={styles.panel} aria-labelledby="admin-contacts">
        <div className={styles.sectionHeading}>
          <div>
            <h2 id="admin-contacts">Quem contatar hoje</h2>
            <p>Os primeiros da lista de mensagens.</p>
          </div>
          <Link href="/admin/mensagens">
            Abrir mensagens <ArrowRight size={15} />
          </Link>
        </div>
        {contacts.length === 0 ? (
          <p className={styles.empty}>Ninguém para contatar agora.</p>
        ) : (
          <ul className={styles.list}>
            {contacts.slice(0, 5).map((contact) => (
              <li key={contact.referenceKey}>
                <span className={styles.personIcon} data-tone="blue">
                  {contact.name.charAt(0).toUpperCase()}
                </span>
                <div>
                  <strong>{contact.name}</strong>
                  <p>{contact.reason}</p>
                </div>
                <span>{TEMPLATE_KIND_LABEL[contact.kind]}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
