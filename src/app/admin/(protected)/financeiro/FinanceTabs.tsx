"use client";

import { useState, type ReactNode } from "react";
import { FilterTabs } from "@/features/operations/components/shared";

export type FinanceTab = "caixa" | "pagamentos" | "acesso";

export function FinanceTabs({
  initial,
  cash,
  payments,
  access,
}: {
  initial: FinanceTab;
  cash: ReactNode;
  payments: ReactNode;
  access: ReactNode;
}) {
  const [tab, setTab] = useState<FinanceTab>(initial);
  return (
    <div className="space-y-4">
      <FilterTabs<FinanceTab>
        label="Área"
        value={tab}
        onChange={setTab}
        options={[
          { value: "caixa", label: "Caixa" },
          { value: "pagamentos", label: "Pagamentos dos inscritos" },
          { value: "acesso", label: "Contas de acesso" },
        ]}
      />
      {tab === "caixa" ? cash : tab === "pagamentos" ? payments : access}
    </div>
  );
}
