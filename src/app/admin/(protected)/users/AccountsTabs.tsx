"use client";

import { useState, type ReactNode } from "react";
import { FilterTabs } from "@/features/operations/components/shared";

type Tab = "pagamentos" | "acesso";

export function AccountsTabs({
  initial,
  payments,
  access,
}: {
  initial: Tab;
  payments: ReactNode;
  access: ReactNode;
}) {
  const [tab, setTab] = useState<Tab>(initial);
  return (
    <div className="space-y-4">
      <FilterTabs<Tab>
        label="Área"
        value={tab}
        onChange={setTab}
        options={[
          { value: "pagamentos", label: "Pagamentos dos inscritos" },
          { value: "acesso", label: "Acesso ao painel" },
        ]}
      />
      {tab === "pagamentos" ? payments : access}
    </div>
  );
}
