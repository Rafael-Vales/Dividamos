"use client";

import { useParams, useRouter } from "next/navigation";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { Avatar } from "../../../../components/ui/Avatar";
import { Button } from "../../../../components/ui/Button";
import { Card } from "../../../../components/ui/Card";
import { Input } from "../../../../components/ui/Input";
import { SelectablePill } from "../../../../components/ui/SelectablePill";
import { createExpense } from "../../../../domain/models/Expense";
import { Expense } from "../../../../domain/types";
import { useEvent } from "../../../../store/eventStore";
import { formatCurrency } from "../../../../utils/formatCurrency";

export default function ExpensesPage() {
  const router = useRouter();
  const { eventId } = useParams<{ eventId: string }>();
  const { event, loading, addExpense, removeExpense, canEdit } = useEvent();

  const [expenseName, setExpenseName] = useState("");
  const [amount, setAmount] = useState("");
  const [paidBy, setPaidBy] = useState<string>(
    () => event.participants[0]?.id ?? "",
  );
  const [sharedBy, setSharedBy] = useState<string[]>(() =>
    event.participants.map((p) => p.id),
  );
  const [error, setError] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const participantIds = useMemo(
    () => event.participants.map((p) => p.id),
    [event.participants],
  );

  const participantsById = useMemo(
    () =>
      event.participants.reduce<Record<string, string>>((acc, p) => {
        acc[p.id] = p.name;
        return acc;
      }, {}),
    [event.participants],
  );

  const currentPaidBy = useMemo(() => {
    if (paidBy && participantIds.includes(paidBy)) return paidBy;
    return participantIds[0] ?? "";
  }, [paidBy, participantIds]);

  const currentSharedBy = useMemo(() => {
    const filtered = sharedBy.filter((id) => participantIds.includes(id));
    if (filtered.length) return filtered;
    return participantIds;
  }, [sharedBy, participantIds]);

  useEffect(() => {
    if (event.participants.length && sharedBy.length === 0) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setSharedBy(event.participants.map((p) => p.id));
    }
  }, [event.participants, sharedBy.length]);

  useEffect(() => {
    if (!loading && event.participants.length === 0) {
      router.replace(`/event/${eventId}/participants`);
    }
  }, [event.participants.length, eventId, loading, router]);

  const handleToggleShared = (id: string) => {
    setSharedBy((prev) => {
      const normalized = prev.filter((p) => participantIds.includes(p));
      const base = normalized.length ? normalized : participantIds;
      return base.includes(id)
        ? base.filter((p) => p !== id)
        : [...base, id];
    });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!canEdit) {
      setError("Inicia sesion para agregar gastos.");
      return;
    }
    if (submitting) return;
    const trimmed = expenseName.trim();
    const parsedAmount = parseFloat(amount);
    if (!trimmed) {
      setError("El nombre del gasto es obligatorio.");
      return;
    }
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      setError("El monto debe ser mayor a 0.");
      return;
    }
    if (!currentPaidBy) {
      setError("Selecciona quien pago.");
      return;
    }
    if (!currentSharedBy.length) {
      setError("Selecciona al menos un participante.");
      return;
    }

    const newExpense: Expense = createExpense({
      name: trimmed,
      amount: parsedAmount,
      paidBy: currentPaidBy,
      sharedBy: currentSharedBy,
    });

    setSubmitting(true);
    await addExpense(newExpense);
    setSubmitting(false);
    setExpenseName("");
    setAmount("");
    setSharedBy(event.participants.map((p) => p.id));
    setError(null);
  };

  const disableSummary = useMemo(
    () => event.expenses.length === 0,
    [event.expenses.length],
  );

  const toggleExpanded = (id: string) => {
    setExpandedId((prev) => (prev === id ? null : id));
  };

  const confirmRemove = (id: string, name: string) => {
    if (!canEdit) {
      setError("Inicia sesion para eliminar gastos.");
      return;
    }
    const ok = window.confirm(`Eliminar gasto "${name}"?`);
    if (!ok) return;
    removeExpense(id);
  };

  if (loading) {
    return (
      <main className="mx-auto flex min-h-screen w-full max-w-xl flex-col items-center justify-center px-4 py-8 text-center">
        <Card>
          <div className="flex flex-col gap-4 p-8">
            <h1 className="text-xl font-semibold text-[var(--foreground)]">
              Cargando evento...
            </h1>
            <p className="text-sm text-[var(--muted)]">
              Cargando participantes y gastos mas recientes.
            </p>
          </div>
        </Card>
      </main>
    );
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-3xl flex-col gap-6 px-4 py-8">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => router.back()}
          className="text-xl text-[var(--muted)]"
          aria-label="Volver"
        >
          ←
        </button>
        <div>
          <p className="text-sm uppercase tracking-[0.08em] text-[var(--muted)]">
            {event.name || "Evento"}
          </p>
          <h1 className="text-2xl font-semibold text-[var(--foreground)]">
            Gastos
          </h1>
        </div>
      </div>

      <Card>
        <div className="flex flex-col gap-6 p-6">
          {!canEdit && (
            <div className="rounded-[var(--radius)] border border-dashed border-[var(--border)] bg-white px-4 py-3 text-sm text-[var(--muted)]">
              Estas en modo solo lectura. Inicia sesion para agregar o quitar gastos.
              <button
                type="button"
                onClick={() => router.push("/auth")}
                className="ml-2 text-[var(--primary)] underline-offset-4 hover:underline"
              >
                Ingresar
              </button>
            </div>
          )}
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-[var(--muted)]">
              Agregar nuevo gasto
            </p>
            <span className="rounded-full bg-[var(--primary)]/10 px-3 py-1 text-xs font-semibold text-[var(--primary)]">
              {event.participants.length} personas
            </span>
          </div>
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Input
                label="Nombre del gasto"
                placeholder="Ej: Pizza"
                value={expenseName}
                onChange={(e) => setExpenseName(e.target.value)}
                disabled={!canEdit}
              />
              <Input
                label="Monto"
                type="number"
                min={0}
                step="0.01"
                placeholder="45.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                disabled={!canEdit}
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="flex flex-col gap-2 text-sm font-semibold text-[var(--muted)]">
                Pagado por
                <div className="flex items-center gap-3 rounded-[var(--radius)] border border-[var(--border)] bg-[var(--card)] px-4 py-3">
                  <select
                    value={currentPaidBy}
                    onChange={(e) => setPaidBy(e.target.value)}
                    disabled={!canEdit}
                    className="w-full bg-transparent text-base font-semibold text-[var(--foreground)] outline-none"
                  >
                    {event.participants.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
              </label>
              <label className="flex flex-col gap-2 text-sm font-semibold text-[var(--muted)]">
                Quienes comparten este gasto?
                <div className="flex flex-wrap gap-2">
                  {event.participants.map((participant) => (
                    <SelectablePill
                      key={participant.id}
                      selected={currentSharedBy.includes(participant.id)}
                      onClick={() => canEdit && handleToggleShared(participant.id)}
                    >
                      <span className="flex items-center gap-3 text-[var(--foreground)]">
                        <Avatar name={participant.name} size={34} />
                        {participant.name}
                      </span>
                    </SelectablePill>
                  ))}
                </div>
              </label>
            </div>

            <Button type="submit" fullWidth disabled={!canEdit || submitting}>
              {submitting ? "Guardando..." : "Guardar gasto"}
            </Button>
            {error && <p className="text-sm text-[var(--danger)]">{error}</p>}
          </form>
        </div>
      </Card>

      <div className="flex flex-col gap-3">
        <h2 className="text-sm font-semibold uppercase tracking-[0.08em] text-[var(--muted)]">
          Gastos agregados
        </h2>
        <div className="flex flex-col gap-3">
          {event.expenses.map((expense) => {
            const payer = event.participants.find((p) => p.id === expense.paidBy);
            const isExpanded = expandedId === expense.id;
            const sharedNames = expense.sharedBy
              .map((id) => participantsById[id])
              .filter(Boolean);
            return (
              <div
                key={expense.id}
                className="rounded-[var(--radius)] border border-[var(--border)] bg-white shadow-sm"
              >
                <button
                  type="button"
                  onClick={() => toggleExpanded(expense.id)}
                  className="flex w-full items-center justify-between px-4 py-3 text-left"
                  aria-expanded={isExpanded}
                >
                  <div className="flex flex-col">
                    <span className="text-base font-semibold text-[var(--foreground)]">
                      {expense.name}
                    </span>
                    <span className="text-xs text-[var(--muted)]">
                      Pagado por {payer?.name ?? "Desconocido"}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-base font-semibold text-[var(--foreground)]">
                      {formatCurrency(expense.amount)}
                    </span>
                    <span className="text-lg text-[var(--muted)]">
                      {isExpanded ? "▴" : "▾"}
                    </span>
                  </div>
                </button>
                {isExpanded && (
                  <div className="flex flex-wrap items-center gap-2 border-t border-[var(--border)] px-4 py-3">
                    {sharedNames.length ? (
                      sharedNames.map((name) => (
                        <span
                          key={name}
                          className="rounded-full bg-[var(--primary)]/10 px-3 py-1 text-xs font-semibold text-[var(--foreground)]"
                        >
                          {name}
                        </span>
                      ))
                    ) : (
                      <span className="text-xs text-[var(--muted)]">
                        No hay participantes seleccionados
                      </span>
                    )}
                    <div className="ml-auto">
                      <button
                        type="button"
                        onClick={() => confirmRemove(expense.id, expense.name)}
                        className="text-xs font-semibold text-[var(--muted)] underline-offset-4 hover:text-[var(--danger)] hover:underline"
                        aria-label={`Eliminar ${expense.name}`}
                        disabled={!canEdit}
                      >
                        Eliminar
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
          {event.expenses.length === 0 && (
            <div className="rounded-[var(--radius)] border border-dashed border-[var(--border)] bg-white px-4 py-6 text-center text-sm text-[var(--muted)]">
              Todavia no hay gastos. Agrega el primero arriba.
            </div>
          )}
        </div>
      </div>

      <div className="mt-auto">
        <Button
          fullWidth
          onClick={() => router.push(`/event/${eventId}/summary`)}
          disabled={disableSummary}
        >
          Ver resumen
        </Button>
      </div>
    </main>
  );
}
