"use client";

import { useRouter, useParams } from "next/navigation";
import { FormEvent, useMemo, useState } from "react";
import { Avatar } from "../../../../components/ui/Avatar";
import { Button } from "../../../../components/ui/Button";
import { Card } from "../../../../components/ui/Card";
import { Input } from "../../../../components/ui/Input";
import { createParticipant } from "../../../../domain/models/Participant";
import { supabaseClient } from "../../../../lib/supabaseClient";
import { useEvent } from "../../../../store/eventStore";

export default function ParticipantsPage() {
  const router = useRouter();
  const { eventId } = useParams<{ eventId: string }>();
  const [email, setEmail] = useState("");
  const [inviteStatus, setInviteStatus] = useState("");
  const [inviting, setInviting] = useState(false);
  const { event, loading, addParticipant, removeParticipant, canEdit, isOwner } = useEvent();
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const disableContinue = useMemo(
    () => loading || event.participants.length === 0,
    [loading, event.participants.length],
  );


  const handleCopyLink = async () => {
    const shareLink = `${window.location.origin}/event/${eventId}`;
    try {
      await navigator.clipboard.writeText(shareLink);
      alert("Link copiado. Compartilo para que otros consulten la juntada.");
    } catch (copyError) {
      console.error("Failed to copy link", copyError);
      alert("No se pudo copiar. Copia este link manualmente:\n" + shareLink);
    }
  };

  const invite = async (e: FormEvent) => {
    e.preventDefault();
    if (inviting) return;
    setInviting(true);
    try {
      const session = await supabaseClient?.auth.getSession();
      const token = session?.data.session?.access_token;
      if (!token) throw new Error("Ingresá nuevamente para invitar.");
      const res = await fetch(`/api/events/${eventId}/editors`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      if (!res.ok) {
        const result = await res.json().catch(() => null);
        throw new Error(result?.error || "No se pudo guardar el permiso.");
      }
      setInviteStatus("Permiso guardado. Compartile el enlace de la juntada.");
      setEmail("");
    } catch (error) {
      setInviteStatus(error instanceof Error ? error.message : "Volvé a intentar.");
    } finally {
      setInviting(false);
    }
  };

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault();
    if (!canEdit) {
      setError("Inicia sesion para agregar participantes.");
      return;
    }
    if (submitting) return;
    const trimmed = name.trim();
    if (!trimmed) {
      setError("Ingresa un nombre.");
      return;
    }
    const exists = event.participants.some(
      (p) => p.name.trim().toLowerCase() === trimmed.toLowerCase(),
    );
    if (exists) {
      setError("Ese participante ya esta en la lista.");
      return;
    }
    setSubmitting(true);
    await addParticipant(createParticipant(trimmed));
    setSubmitting(false);
    setName("");
    setError(null);
  };

  const handleRemove = (id: string, participantName: string) => {
    if (!canEdit) {
      setError("Inicia sesion para quitar participantes.");
      return;
    }
    const ok = window.confirm(`Quitar a ${participantName} de este evento?`);
    if (!ok) return;
    removeParticipant(id);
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
              Cargando los participantes mas recientes.
            </p>
          </div>
        </Card>
      </main>
    );
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-xl flex-col gap-6 px-4 py-8">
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
            {event.name || "Nuevo evento"}
          </p>
          <h1 className="text-2xl font-semibold text-[var(--foreground)]">
            Participantes
          </h1>
        </div>
      </div>

      <Card>
        <div className="flex flex-col gap-4 p-6">
          {!canEdit && (
            <div className="rounded-[var(--radius)] border border-dashed border-[var(--border)] bg-white px-4 py-3 text-sm text-[var(--muted)]">
              Estás en modo consulta. Para editar, pedile acceso al organizador.
            </div>
          )}
          {canEdit && (
            <p className="text-sm text-[var(--muted)]">
              Agrega a todos los participantes del evento
            </p>
          )}
          <div className="flex flex-col gap-3">
            {event.participants.map((participant) => (
              <div
                key={participant.id}
                className="flex items-center justify-between rounded-[var(--radius)] border border-[var(--border)] bg-[var(--card)] px-3 py-2"
              >
                <div className="flex items-center gap-3">
                  <Avatar name={participant.name} />
                  <div className="flex flex-col">
                    <span className="text-base font-semibold text-[var(--foreground)]">
                      {participant.name}
                    </span>
                    <span className="text-xs text-[var(--muted)]">
                      Agregado manualmente
                    </span>
                  </div>
                </div>
                {canEdit && (
                  <button
                    type="button"
                    className="text-sm text-[var(--danger)] underline-offset-4 hover:underline"
                    onClick={() => handleRemove(participant.id, participant.name)}
                    aria-label={`Quitar ${participant.name}`}
                    disabled={!canEdit}
                  >
                    Quitar
                  </button>
                )}
              </div>
            ))}
            {event.participants.length === 0 && (
              <div className="rounded-[var(--radius)] border border-dashed border-[var(--border)] bg-white px-4 py-6 text-center text-sm text-[var(--muted)]">
                Todavía no hay participantes.
              </div>
            )}
          </div>
          {canEdit && (
            <form onSubmit={handleAdd} className="flex flex-col gap-3">
              <Input
                placeholder="Agregar nombre"
                value={name}
                onChange={(e) => setName(e.target.value)}
                actionSlot={
                  <button
                    type="submit"
                    className="rounded-full bg-[var(--primary)] px-3 py-2 text-xs font-semibold text-white"
                    disabled={!canEdit || submitting}
                  >
                    {submitting ? "Agregando..." : "Agregar"}
                  </button>
                }
              />
              {error && <p className="text-sm text-[var(--danger)]">{error}</p>}
            </form>
          )}
        </div>
      </Card>

      <div className="mt-auto flex flex-col gap-3">
        <Button variant="secondary" fullWidth onClick={handleCopyLink}>
          Copiar enlace de consulta
        </Button>
        <Button
          fullWidth
          onClick={() => router.push(`/event/${eventId}/expenses`)}
          disabled={disableContinue}
        >
          Continuar
        </Button>
        {isOwner && (
          <form onSubmit={invite} className="flex flex-col gap-3">
            <label htmlFor="editor-email">Dar permiso para editar</label>
            <input id="editor-email" type="email" required value={email}
              placeholder="Correo de su cuenta de Dividamos"
              onChange={(e) => { setEmail(e.target.value); setInviteStatus(""); }}
              className="rounded-lg border bg-white px-3 py-2 text-base" />
            <Button type="submit" variant="secondary" disabled={inviting}>
              {inviting ? "Guardando…" : "Autorizar edición"}
            </Button>
            <p role="status" className="text-sm">{inviteStatus}</p>
          </form>
        )}
      </div>
    </main>
  );
}
