"use client";

import {
  ReactNode,
  createContext,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
} from "react";
import { Event, Expense, Participant } from "../domain";
import { createEvent } from "../domain/models/Event";

const STORAGE_VERSION = 1;

type EventState = {
  event: Event;
};

type EventAction =
  | { type: "SET_EVENT"; event: Event }
  | { type: "SET_EVENT_NAME"; name: string }
  | { type: "ADD_PARTICIPANT"; participant: Participant }
  | { type: "UPDATE_PARTICIPANT"; id: string; name: string }
  | { type: "REMOVE_PARTICIPANT"; id: string }
  | { type: "ADD_EXPENSE"; expense: Expense }
  | { type: "UPDATE_EXPENSE"; expense: Expense }
  | { type: "REMOVE_EXPENSE"; id: string }
  | { type: "RESET_EVENT" };

function sanitizeEvent(data: unknown, eventId: string): Event | null {
  if (!data || typeof data !== "object") return null;
  const maybe = data as Partial<Event> & { version?: number };
  const id = eventId || maybe.id;
  if (!id || !maybe.name) return null;
  return {
    id,
    name: maybe.name,
    participants: Array.isArray(maybe.participants) ? maybe.participants : [],
    expenses: Array.isArray(maybe.expenses) ? maybe.expenses : [],
  };
}

function eventReducer(state: EventState, action: EventAction): EventState {
  switch (action.type) {
    case "SET_EVENT":
      return { ...state, event: action.event };
    case "SET_EVENT_NAME":
      return { ...state, event: { ...state.event, name: action.name } };
    case "ADD_PARTICIPANT":
      return {
        ...state,
        event: {
          ...state.event,
          participants: [...state.event.participants, action.participant],
        },
      };
    case "UPDATE_PARTICIPANT":
      return {
        ...state,
        event: {
          ...state.event,
          participants: state.event.participants.map((p) =>
            p.id === action.id ? { ...p, name: action.name } : p,
          ),
        },
      };
    case "REMOVE_PARTICIPANT": {
      const participants = state.event.participants.filter(
        (p) => p.id !== action.id,
      );
      const expenses = state.event.expenses
        .map((expense) => {
          if (expense.paidBy === action.id) return null;
          const sharedBy = expense.sharedBy.filter((id) => id !== action.id);
          if (!sharedBy.length) return null;
          return { ...expense, sharedBy };
        })
        .filter(Boolean) as Expense[];

      return {
        ...state,
        event: {
          ...state.event,
          participants,
          expenses,
        },
      };
    }
    case "ADD_EXPENSE":
      return {
        ...state,
        event: { ...state.event, expenses: [...state.event.expenses, action.expense] },
      };
    case "UPDATE_EXPENSE":
      return {
        ...state,
        event: {
          ...state.event,
          expenses: state.event.expenses.map((expense) =>
            expense.id === action.expense.id ? action.expense : expense,
          ),
        },
      };
    case "REMOVE_EXPENSE":
      return {
        ...state,
        event: {
          ...state.event,
          expenses: state.event.expenses.filter((expense) => expense.id !== action.id),
        },
      };
    case "RESET_EVENT":
      return { ...state, event: createEvent("", state.event.id) };
    default:
      return state;
  }
}

type EventContextValue = {
  event: Event;
  setEventName: (name: string) => void;
  addParticipant: (participant: Participant) => void;
  updateParticipant: (id: string, name: string) => void;
  removeParticipant: (id: string) => void;
  addExpense: (expense: Expense) => void;
  updateExpense: (expense: Expense) => void;
  removeExpense: (id: string) => void;
  resetEvent: () => void;
};

const EventContext = createContext<EventContextValue | undefined>(undefined);

export function EventProvider({
  children,
  eventId,
  initialEvent,
}: {
  children: ReactNode;
  eventId: string;
  initialEvent?: Event | null;
}) {
  const storageKey = `dividamos:event:${eventId}`;
  const [state, dispatch] = useReducer(
    eventReducer,
    {
      event: initialEvent ?? createEvent("", eventId),
    },
    (base) => base,
  );
  const hasHydrated = useRef(false);

  useEffect(() => {
    if (initialEvent) {
      // Already provided via link; skip localStorage hydrate.
      hasHydrated.current = true;
      return;
    }
    if (typeof window === "undefined") return;
    try {
      const stored = localStorage.getItem(storageKey);
      if (stored) {
        const parsed = JSON.parse(stored) as { event: Event; version?: number };
        const safeEvent = sanitizeEvent(parsed.event, eventId);
        if (safeEvent) {
          dispatch({ type: "SET_EVENT", event: safeEvent });
        }
      }
    } catch (error) {
      console.error("Failed to hydrate event from storage", error);
    } finally {
      hasHydrated.current = true;
    }
  }, [eventId, initialEvent, storageKey]);

  useEffect(() => {
    if (typeof window === "undefined" || !hasHydrated.current) return;
    try {
      localStorage.setItem(
        storageKey,
        JSON.stringify({ version: STORAGE_VERSION, event: state.event }),
      );
    } catch (error) {
      console.error("Failed to persist event", error);
    }
  }, [state.event, storageKey]);

  const value = useMemo<EventContextValue>(
    () => ({
      event: state.event,
      setEventName: (name: string) =>
        dispatch({ type: "SET_EVENT_NAME", name }),
      addParticipant: (participant: Participant) =>
        dispatch({ type: "ADD_PARTICIPANT", participant }),
      updateParticipant: (id: string, name: string) =>
        dispatch({ type: "UPDATE_PARTICIPANT", id, name }),
      removeParticipant: (id: string) =>
        dispatch({ type: "REMOVE_PARTICIPANT", id }),
      addExpense: (expense: Expense) =>
        dispatch({ type: "ADD_EXPENSE", expense }),
      updateExpense: (expense: Expense) =>
        dispatch({ type: "UPDATE_EXPENSE", expense }),
      removeExpense: (id: string) =>
        dispatch({ type: "REMOVE_EXPENSE", id }),
      resetEvent: () => dispatch({ type: "RESET_EVENT" }),
    }),
    [state.event],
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
