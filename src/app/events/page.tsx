"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { supabaseClient } from "../../lib/supabaseClient";

type EventSummary = {
  eventId: string;
  name: string;
  createdAt: string;
  role: string;
};

export default function EventsPage() {
  const router = useRouter();
  const [events, setEvents] = useState<EventSummary[]>([]);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const isEmpty = useMemo(() => !loading && events.length === 0, [loading, events]);

  useEffect(() => {
    const client = supabaseClient;
    if (!client) {
      setError("Faltan credenciales de Supabase.");
      setLoading(false);
      return;
    }
    let isMounted = true;

    client.auth.getSession().then(({ data }) => {
      if (!isMounted) return;
      const token = data.session?.access_token ?? null;
      if (!token) {
        router.replace("/auth");
        return;
      }
      setAccessToken(token);
    });

    const { data } = client.auth.onAuthStateChange((_event, session) => {
      const token = session?.access_token ?? null;
      setAccessToken(token);
      if (!token) {
        router.replace("/auth");
      }
    });

    return () => {
      isMounted = false;
      data.subscription.unsubscribe();
    };
  }, [router]);

  useEffect(() => {
    if (!accessToken) return;
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch("/api/events/me", {
          headers: { Authorization: `Bearer ${accessToken}` },
        });
        if (!res.ok) {
          throw new Error("No se pudieron cargar los eventos.");
        }
        const data = (await res.json()) as EventSummary[];
        setEvents(data);
      } catch (loadError) {
        console.error("Failed to load events", loadError);
        setError("No se pudieron cargar los eventos.");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [accessToken]);

  const handleDelete = async (eventId: string) => {
    if (!accessToken) return;
    const ok = window.confirm("Eliminar este evento?");
    if (!ok) return;
    try {
      const res = await fetch(`/api/events/${eventId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (!res.ok) {
        throw new Error("No se pudo eliminar el evento.");
      }
      setEvents((prev) => prev.filter((eventItem) => eventItem.eventId !== eventId));
    } catch (deleteError) {
      console.error("Failed to delete event", deleteError);
      setError("No se pudo eliminar el evento.");
    }
  };

  const handleSignOut = async () => {
    const client = supabaseClient;
    if (!client) return;
    await client.auth.signOut();
  };

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-3xl flex-col gap-6 px-4 py-8">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm uppercase tracking-[0.08em] text-[var(--muted)]">
            Cuenta
          </p>
          <h1 className="text-2xl font-semibold text-[var(--foreground)]">
            Mis eventos
          </h1>
        </div>
        <Button variant="secondary" onClick={handleSignOut}>
          Cerrar sesion
        </Button>
      </div>

      {error && (
        <Card>
          <div className="p-4 text-sm text-[var(--danger)]">{error}</div>
        </Card>
      )}

      <Card>
        <div className="flex flex-col gap-4 p-6">
          {loading && (
            <p className="text-sm text-[var(--muted)]">Cargando eventos...</p>
          )}
          {isEmpty && (
            <p className="text-sm text-[var(--muted)]">
              Todavia no participas en ningun evento.
            </p>
          )}
          {events.map((eventItem) => (
            <div
              key={eventItem.eventId}
              className="flex flex-col gap-3 rounded-[var(--radius)] border border-[var(--border)] bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <p className="text-base font-semibold text-[var(--foreground)]">
                  {eventItem.name}
                </p>
                <p className="text-xs text-[var(--muted)]">
                  {eventItem.role === "owner" ? "Propietario" : "Miembro"}
                </p>
              </div>
              <div className="flex flex-col gap-2 sm:flex-row">
                <Button
                  variant="secondary"
                  onClick={() => router.push(`/event/${eventItem.eventId}/participants`)}
                >
                  Abrir
                </Button>
                {eventItem.role === "owner" && (
                  <Button
                    variant="danger"
                    onClick={() => handleDelete(eventItem.eventId)}
                  >
                    Eliminar
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      </Card>

      <div className="mt-auto">
        <Button fullWidth onClick={() => router.push("/")}>
          Crear nuevo evento
        </Button>
      </div>
    </main>
  );
}
