"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { updateCharge } from "@/app/actions/admin/operations";
import { formatMoney } from "../domain/finance";
import { PAYMENT_METHODS, type Charge } from "../domain/types";
import { Dialog, Field, SelectField, useOperation } from "./shared";

export function PayDialog({
  charge,
  today,
  onClose,
}: {
  charge: Charge;
  today: string;
  onClose: () => void;
}) {
  const { pending, run } = useOperation();
  const [paidOn, setPaidOn] = useState(today);
  const [method, setMethod] = useState<(typeof PAYMENT_METHODS)[number]>("Pix");
  return (
    <Dialog
      title="Registrar pagamento"
      description={`${charge.payerName}, ${formatMoney(charge.amountCents)}`}
      onClose={onClose}
    >
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          run(
            () => updateCharge(charge.id, { command: "pay", paidOn, method }),
            "Pagamento registrado.",
            onClose,
          );
        }}
      >
        <Field
          label="Pago em"
          type="date"
          max={today}
          value={paidOn}
          onChange={(event) => setPaidOn(event.target.value)}
          required
        />
        <SelectField
          label="Forma"
          value={method}
          onChange={(event) => setMethod(event.target.value as typeof method)}
        >
          {PAYMENT_METHODS.map((item) => (
            <option key={item}>{item}</option>
          ))}
        </SelectField>
        <Button type="submit" isLoading={pending}>
          Marcar como paga
        </Button>
      </form>
    </Dialog>
  );
}
