"use client";

import {
  ReactNode,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Event, Expense, Participant } from "../domain";
import { createEvent as createEventModel } from "../domain/models/Event";
import { supabaseClient } from "../lib/supabaseClient";

type EventContextValue = {
  event: Event;
  loading: boolean;
  setEventName: (name: string) => Promise<void>;
  addParticipant: (participant: Participant) => Promise<void>;
  updateParticipant: (id: string, name: string) => Promise<void>;
  removeParticipant: (id: string) => Promise<void>;
  addExpense: (expense: Expense) => Promise<void>;
  updateExpense: (expense: Expense) => Promise<void>;
  removeExpense: (id: string) => Promise<void>;
  resetEvent: () => void;
};

const EventContext = createContext<EventContextValue | undefined>(undefined);

async function fetchJson<T>(input: RequestInfo | URL, init?: RequestInit) {
  const res = await fetch(input, init);
  if (!res.ok) {
    const message = await res.text();
    throw new Error(message || "Request failed");
  }
  return (await res.json()) as T;
}

export function EventProvider({
  children,
  eventId,
}: {
  children: ReactNode;
  eventId: string;
}) {
  const [event, setEvent] = useState<Event>(() => createEventModel("", eventId));
  const [loading, setLoading] = useState(true);
  const isFetching = useRef(false);

  const refreshEvent = useCallback(async () => {
    if (isFetching.current) return;
    isFetching.current = true;
    try {
      const data = await fetchJson<Event>(`/api/events/${eventId}`, {
        cache: "no-store",
      });
      setEvent(data);
    } catch (error) {
      console.error("Failed to refresh event", error);
    } finally {
      isFetching.current = false;
      setLoading(false);
    }
  }, [eventId]);

  useEffect(() => {
    refreshEvent();
  }, [refreshEvent]);

  useEffect(() => {
    if (!supabaseClient) return;
    const channel = supabaseClient
      .channel(`event-${eventId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "Event", filter: `id=eq.${eventId}` },
        () => {
          refreshEvent();
        },
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "Participant", filter: `eventId=eq.${eventId}` },
        () => {
          refreshEvent();
        },
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "Expense", filter: `eventId=eq.${eventId}` },
        () => {
          refreshEvent();
        },
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "ExpenseShare" },
        () => {
          refreshEvent();
        },
      )
      .subscribe((status) => {
        if (status !== "SUBSCRIBED") {
          console.warn("Realtime status", status);
        }
      });

    return () => {
      supabaseClient.removeChannel(channel);
    };
  }, [eventId, refreshEvent]);

  const setEventName = useCallback(
    async (name: string) => {
      setEvent((prev) => ({ ...prev, name }));
      try {
        await fetch("/api/events", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: eventId, name }),
        });
      } catch (error) {
        console.error("Failed to persist event name", error);
      }
    },
    [eventId],
  );

  const addParticipant = useCallback(
    async (participant: Participant) => {
      await fetch("/api/events/" + eventId + "/participants", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: participant.name }),
      });
      await refreshEvent();
    },
    [eventId, refreshEvent],
  );

  const updateParticipant = useCallback(
    async (id: string, name: string) => {
      // Not implemented in API yet; fallback to optimistic local update.
      setEvent((prev) => ({
        ...prev,
        participants: prev.participants.map((p) => (p.id === id ? { ...p, name } : p)),
      }));
    },
    [],
  );

  const removeParticipant = useCallback(
    async (id: string) => {
      await fetch(`/api/events/${eventId}/participants/${id}`, { method: "DELETE" });
      await refreshEvent();
    },
    [eventId, refreshEvent],
  );

  const addExpense = useCallback(
    async (expense: Expense) => {
      await fetch(`/api/events/${eventId}/expenses`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: expense.name,
          amount: expense.amount,
          paidBy: expense.paidBy,
          sharedBy: expense.sharedBy,
        }),
      });
      await refreshEvent();
    },
    [eventId, refreshEvent],
  );

  const updateExpense = useCallback(async () => {
    console.warn("updateExpense is not implemented yet");
  }, []);

  const removeExpense = useCallback(
    async (id: string) => {
      await fetch(`/api/events/${eventId}/expenses/${id}`, { method: "DELETE" });
      await refreshEvent();
    },
    [eventId, refreshEvent],
  );

  const resetEvent = useCallback(() => {
    setEvent(createEventModel("", eventId));
  }, [eventId]);

  const value = useMemo<EventContextValue>(
    () => ({
      event,
      loading,
      setEventName,
      addParticipant,
      updateParticipant,
      removeParticipant,
      addExpense,
      updateExpense,
      removeExpense,
      resetEvent,
    }),
    [
      addExpense,
      addParticipant,
      event,
      loading,
      removeExpense,
      removeParticipant,
      resetEvent,
      setEventName,
      updateExpense,
      updateParticipant,
    ],
  );

  return <EventContext.Provider value={value}>{children}</EventContext.Provider>;
}

export function useEvent() {
  const ctx = useContext(EventContext);
  if (!ctx) {
    throw new Error("useEvent must be used within EventProvider");
  }
  return ctx;
}
