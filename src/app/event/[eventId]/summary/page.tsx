"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Avatar } from "../../../../components/ui/Avatar";
import { Button } from "../../../../components/ui/Button";
import { Card } from "../../../../components/ui/Card";
import { calculateBalances, settleDebts } from "../../../../domain";
import { supabaseClient } from "../../../../lib/supabaseClient";
import { useEvent } from "../../../../store/eventStore";
import { formatCurrency } from "../../../../utils/formatCurrency";

export default function SummaryPage() {
  const router = useRouter();
  const { eventId } = useParams<{ eventId: string }>();
  const { event, loading } = useEvent();
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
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

  useEffect(() => {
    const client = supabaseClient;
    if (!client) return;
    let isMounted = true;

    client.auth.getSession().then(({ data }) => {
      if (!isMounted) return;
      setAccessToken(data.session?.access_token ?? null);
    });

    const { data } = client.auth.onAuthStateChange((_event, session) => {
      setAccessToken(session?.access_token ?? null);
    });

    return () => {
      isMounted = false;
      data.subscription.unsubscribe();
    };
  }, []);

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

  const handleShare = () => {
    const detailLines = balances
      .map((balance) => {
        const name = participantsById[balance.participantId] ?? "Desconocido";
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
              const from = participantsById[t.from] ?? "Alguien";
              const to = participantsById[t.to] ?? "Alguien";
              return `${from} → ${to}: ${formatCurrency(t.amount)}`;
            })
            .join("\n")
        : "Todos están saldados 🎉";

    const message = `Dividamos — ${event.name || "Evento"}\n\nResumen por persona\n\n${detailLines}\n\n⸻\n\nPagos finales\n${transactionsLines}`;
    const link = `https://wa.me/?text=${encodeURIComponent(message)}`;
    window.open(link, "_blank");
  };

  const handleDelete = async () => {
    if (!accessToken) {
      router.push("/auth");
      return;
    }
    const ok = window.confirm(
      "Eliminar este evento? Esta accion no se puede deshacer."
    );
    if (!ok) return;
    setDeleteError(null);
    setDeleting(true);
    try {
      const res = await fetch(`/api/events/${eventId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (!res.ok) {
        const message = await res.text();
        throw new Error(message || "No se pudo eliminar el evento.");
      }
      router.push("/");
    } catch (error) {
      console.error("Failed to delete event", error);
      setDeleteError("No se pudo eliminar el evento.");
    } finally {
      setDeleting(false);
    }
  };

  if (!event.expenses.length) {
    return (
      <main className="mx-auto flex min-h-screen w-full max-w-xl flex-col items-center justify-center px-4 py-8 text-center">
        <Card>
          <div className="flex flex-col gap-4 p-8">
            <h1 className="text-xl font-semibold text-[var(--foreground)]">
              Nada para saldar todavia
            </h1>
            <p className="text-sm text-[var(--muted)]">
              Agrega gastos para ver el resumen y saldar.
            </p>
            <Button onClick={() => router.push(`/event/${eventId}/expenses`)}>
              Agregar gastos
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
            {event.name || "Evento"}
          </p>
          <h1 className="text-2xl font-semibold text-[var(--foreground)]">
            Resumen
          </h1>
        </div>
      </div>

      <Card>
        <div className="flex flex-col gap-4 p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-[var(--foreground)]">
              Resumen general
            </h2>
            <span className="rounded-full bg-[var(--primary)]/10 px-3 py-1 text-xs font-semibold text-[var(--primary)]">
              {event.expenses.length} gastos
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
                participantsById[balance.participantId] ?? "Alguien";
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
                        Pago: {formatCurrency(balance.paid)} • Gasto:{" "}
                        {formatCurrency(balance.share)}
                      </span>
                    </div>
                  </div>
                  <div className={`text-sm font-semibold ${netColor}`}>
                    {balance.net === 0
                      ? "Saldado"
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
            Resultado final
          </h2>
          <div className="flex flex-col gap-3">
            {transactions.length === 0 ? (
              <div className="rounded-[var(--radius)] border border-dashed border-[var(--border)] bg-white px-4 py-6 text-center text-sm text-[var(--muted)]">
                Todos estan saldados 🎉
              </div>
            ) : (
              transactions.map((transaction) => {
                const fromName = participantsById[transaction.from] ?? "Alguien";
                const toName = participantsById[transaction.to] ?? "Alguien";
                return (
                  <div
                    key={`${transaction.from}-${transaction.to}-${transaction.amount}`}
                    className="flex items-center gap-4 rounded-[var(--radius)] border border-[var(--border)] bg-white px-4 py-3 shadow-sm"
                  >
                    <div className="flex items-center gap-3">
                      <Avatar name={fromName} size={40} />
                      <span className="text-lg text-[var(--muted)]">→</span>
                      <Avatar name={toName} size={40} />
                    </div>
                    <p className="text-sm text-[var(--muted)]">
                      <span className="font-semibold text-[var(--foreground)]">
                        {fromName}
                      </span>{" "}
                      debe{" "}
                      <span className="font-semibold text-[var(--primary-strong)]">
                        {formatCurrency(transaction.amount)}
                      </span>{" "}
                      a{" "}
                      <span className="font-semibold text-[var(--foreground)]">
                        {toName}
                      </span>
                    </p>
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
          Volver a gastos
        </Button>
        <Button fullWidth onClick={handleShare}>Enviar por WhatsApp</Button>
      </div>

      <div className="flex flex-col gap-3">
        <Button variant="secondary" fullWidth onClick={() => router.push("/")}>
          Volver al inicio
        </Button>
        <Button
          fullWidth
          onClick={handleDelete}
          disabled={deleting}
        >
          {deleting ? "Eliminando..." : "Eliminar evento"}
        </Button>
        {deleteError && (
          <p className="text-center text-sm text-[var(--danger)]">{deleteError}</p>
        )}
      </div>
    </main>
  );
}
