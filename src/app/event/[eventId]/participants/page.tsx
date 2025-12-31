"use client";

import { useRouter, useParams, useSearchParams } from "next/navigation";
import { FormEvent, useMemo, useState } from "react";
import { Avatar } from "../../../../components/ui/Avatar";
import { Button } from "../../../../components/ui/Button";
import { Card } from "../../../../components/ui/Card";
import { Input } from "../../../../components/ui/Input";
import { createParticipant } from "../../../../domain/models/Participant";
import { useEvent } from "../../../../store/eventStore";
import { encodeSharedEvent } from "../../../../utils/shareEvent";

export default function ParticipantsPage() {
  const router = useRouter();
  const { eventId } = useParams<{ eventId: string }>();
  const searchParams = useSearchParams();
  const { event, addParticipant, removeParticipant } = useEvent();
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);

  const disableContinue = useMemo(
    () => event.participants.length === 0,
    [event.participants.length],
  );

  const isFromShareLink = useMemo(() => searchParams.get("data") !== null, [searchParams]);

  const handleCopyLink = async () => {
    const encoded = encodeURIComponent(encodeSharedEvent(event));
    const shareLink = `${window.location.origin}/event/${eventId}?data=${encoded}`;
    try {
      await navigator.clipboard.writeText(shareLink);
      alert("Link copied! Share it so others can join and add expenses.");
    } catch (copyError) {
      console.error("Failed to copy link", copyError);
      alert("Copy failed. Please copy this link manually:\n" + shareLink);
    }
  };

  const handleAdd = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError("Please enter a name.");
      return;
    }
    const exists = event.participants.some(
      (p) => p.name.trim().toLowerCase() === trimmed.toLowerCase(),
    );
    if (exists) {
      setError("That participant is already in the list.");
      return;
    }
    addParticipant(createParticipant(trimmed));
    setName("");
    setError(null);
  };

  const handleRemove = (id: string, participantName: string) => {
    const ok = window.confirm(`Remove ${participantName} from this event?`);
    if (!ok) return;
    removeParticipant(id);
  };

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
            {event.name || "New event"}
          </p>
          <h1 className="text-2xl font-semibold text-[var(--foreground)]">
            Participants
          </h1>
        </div>
      </div>

      <Card>
        <div className="flex flex-col gap-4 p-6">
          <p className="text-sm text-[var(--muted)]">
            Add everyone involved in this event
          </p>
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
                      Added manually
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  className="text-sm text-[var(--danger)] underline-offset-4 hover:underline"
                  onClick={() => handleRemove(participant.id, participant.name)}
                  aria-label={`Remove ${participant.name}`}
                >
                  Remove
                </button>
              </div>
            ))}
            {event.participants.length === 0 && (
              <div className="rounded-[var(--radius)] border border-dashed border-[var(--border)] bg-white px-4 py-6 text-center text-sm text-[var(--muted)]">
                No participants yet. Add at least one to continue.
              </div>
            )}
          </div>
          <form onSubmit={handleAdd} className="flex flex-col gap-3">
            <Input
              placeholder="Add a name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              actionSlot={
                <button
                  type="submit"
                  className="rounded-full bg-[var(--primary)] px-3 py-2 text-xs font-semibold text-white"
                >
                  Add
                </button>
              }
            />
            {error && <p className="text-sm text-[var(--danger)]">{error}</p>}
          </form>
        </div>
      </Card>

      <div className="mt-auto flex flex-col gap-3">
        <Button variant="secondary" fullWidth onClick={handleCopyLink}>
          Copy shareable link
        </Button>
        <Button
          fullWidth
          onClick={() => router.push(`/event/${eventId}/expenses`)}
          disabled={disableContinue}
        >
          Continue
        </Button>
        {isFromShareLink && (
          <p className="mt-2 text-center text-xs text-[var(--muted)]">
            You opened a shared event. Add your name or pick yourself from the list, then continue.
          </p>
        )}
      </div>
    </main>
  );
}
