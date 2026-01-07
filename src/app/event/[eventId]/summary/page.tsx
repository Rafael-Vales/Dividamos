"use client";

import { useParams, useRouter } from "next/navigation";
import { useMemo } from "react";
import { Avatar } from "../../../../components/ui/Avatar";
import { Button } from "../../../../components/ui/Button";
import { Card } from "../../../../components/ui/Card";
import { calculateBalances, settleDebts } from "../../../../domain";
import { useEvent } from "../../../../store/eventStore";
import { formatCurrency } from "../../../../utils/formatCurrency";

export default function SummaryPage() {
  const router = useRouter();
  const { eventId } = useParams<{ eventId: string }>();
  const { event, loading } = useEvent();
  const balances = useMemo(() => calculateBalances(event), [event]);
  const transactions = useMemo(() => settleDebts(balances), [balances]);
  const participantsById = useMemo(
    () =>
      event.participants.reduce<Record<string, string>>((acc, participant) => {
        acc[participant.id] = participant.name;
        return acc;
      }, {}),
    [event.participants],
  );

  if (loading) {
    return (
      <main className="mx-auto flex min-h-screen w-full max-w-xl flex-col items-center justify-center px-4 py-8 text-center">
        <Card>
          <div className="flex flex-col gap-4 p-8">
            <h1 className="text-xl font-semibold text-[var(--foreground)]">
              Loading event...
            </h1>
            <p className="text-sm text-[var(--muted)]">
              Pulling the latest participants and expenses.
            </p>
          </div>
        </Card>
      </main>
    );
  }

  const handleShare = () => {
    const detailLines = balances
      .map((balance) => {
        const name = participantsById[balance.participantId] ?? "Unknown";
        const paid = formatCurrency(balance.paid);
        const share = formatCurrency(balance.share);
        const net = balance.net;
        const statusLabel = net >= 0 ? "Cobra" : "Debe";
        const statusAmount = formatCurrency(Math.abs(net));
        return `${name}\nPagó: ${paid}\nGastó: ${share}\n*${statusLabel} ${statusAmount}*`;
      })
      .join("\n\n");

    const transactionsLines =
      transactions.length > 0
        ? transactions
            .map((t) => {
              const from = participantsById[t.from] ?? "Someone";
              const to = participantsById[t.to] ?? "Someone";
              return `${from} → ${to}: ${formatCurrency(t.amount)}`;
            })
            .join("\n")
        : "Todos están saldados 🎉";

    const message = `Dividamos — ${event.name || "Evento"}\n\nResumen por persona\n\n${detailLines}\n\n⸻\n\nPagos finales\n${transactionsLines}`;
    const link = `https://wa.me/?text=${encodeURIComponent(message)}`;
    window.open(link, "_blank");
  };

  if (!event.expenses.length) {
    return (
      <main className="mx-auto flex min-h-screen w-full max-w-xl flex-col items-center justify-center px-4 py-8 text-center">
        <Card>
          <div className="flex flex-col gap-4 p-8">
            <h1 className="text-xl font-semibold text-[var(--foreground)]">
              Nothing to settle yet
            </h1>
            <p className="text-sm text-[var(--muted)]">
              Add some expenses to see the summary and settlement.
            </p>
            <Button onClick={() => router.push(`/event/${eventId}/expenses`)}>
              Add expenses
            </Button>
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
            {event.name || "Event"}
          </p>
          <h1 className="text-2xl font-semibold text-[var(--foreground)]">
            Summary
          </h1>
        </div>
      </div>

      <Card>
        <div className="flex flex-col gap-4 p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-[var(--foreground)]">
              Overview
            </h2>
            <span className="rounded-full bg-[var(--primary)]/10 px-3 py-1 text-xs font-semibold text-[var(--primary)]">
              {event.expenses.length} expenses
            </span>
          </div>

          <div className="flex flex-col gap-3">
            {balances.map((balance) => {
              const netPositive = balance.net > 0;
              const netColor = netPositive
                ? "text-[var(--primary-strong)]"
                : balance.net < 0
                  ? "text-[var(--danger)]"
                  : "text-[var(--muted)]";
              const participantName =
                participantsById[balance.participantId] ?? "Someone";
              return (
                <div
                  key={balance.participantId}
                  className="flex items-center justify-between rounded-[var(--radius)] border border-[var(--border)] bg-white px-4 py-3 shadow-sm"
                >
                  <div className="flex items-center gap-3">
                    <Avatar name={participantName} />
                    <div className="flex flex-col">
                      <span className="text-base font-semibold text-[var(--foreground)]">
                        {participantName}
                      </span>
                      <span className="text-xs text-[var(--muted)]">
                        Paid: {formatCurrency(balance.paid)} • Share:{" "}
                        {formatCurrency(balance.share)}
                      </span>
                    </div>
                  </div>
                  <div className={`text-sm font-semibold ${netColor}`}>
                    {balance.net === 0
                      ? "Settled"
                      : netPositive
                        ? `+${formatCurrency(balance.net)}`
                        : formatCurrency(balance.net)}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </Card>

      <Card>
        <div className="flex flex-col gap-4 p-6">
          <h2 className="text-lg font-semibold text-[var(--foreground)]">
            Final result
          </h2>
          <div className="flex flex-col gap-3">
            {transactions.length === 0 ? (
              <div className="rounded-[var(--radius)] border border-dashed border-[var(--border)] bg-white px-4 py-6 text-center text-sm text-[var(--muted)]">
                Everyone is settled 🎉
              </div>
            ) : (
              transactions.map((transaction) => {
                const fromName = participantsById[transaction.from] ?? "Someone";
                const toName = participantsById[transaction.to] ?? "Someone";
                return (
                  <div
                    key={`${transaction.from}-${transaction.to}-${transaction.amount}`}
                    className="flex items-center justify-between rounded-[var(--radius)] border border-[var(--border)] bg-white px-4 py-3 shadow-sm"
                  >
                    <div className="flex items-center gap-3">
                      <Avatar name={fromName} />
                      <div className="flex flex-col">
                        <span className="text-sm text-[var(--muted)]">owes</span>
                        <span className="text-base font-semibold text-[var(--foreground)]">
                          {formatCurrency(transaction.amount)}
                        </span>
                      </div>
                      <span className="text-lg text-[var(--muted)]">→</span>
                      <Avatar name={toName} />
                    </div>
                    <div className="text-xs text-[var(--muted)]">
                      {fromName} to {toName}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </Card>

      <div className="mt-auto flex flex-col gap-3 sm:flex-row">
        <Button
          variant="secondary"
          fullWidth
          onClick={() => router.push(`/event/${eventId}/expenses`)}
        >
          Back to expenses
        </Button>
        <Button fullWidth onClick={handleShare}>Send via WhatsApp</Button>
      </div>
    </main>
  );
}
