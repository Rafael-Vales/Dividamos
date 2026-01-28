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
	canEdit: boolean;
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
	const [event, setEvent] = useState<Event>(() =>
		createEventModel("", eventId)
	);
	const [loading, setLoading] = useState(true);
	const [realtimeReady, setRealtimeReady] = useState(false);
	const [accessToken, setAccessToken] = useState<string | null>(null);
	const isFetching = useRef(false);
	const pendingRefresh = useRef(false);
	const actionLocks = useRef({
		setEventName: false,
		addParticipant: false,
		addExpense: false,
		removeParticipant: new Set<string>(),
		removeExpense: new Set<string>(),
	});
	const canEdit = Boolean(accessToken);

	const refreshEvent = useCallback(async () => {
		if (isFetching.current) {
			pendingRefresh.current = true;
			return;
		}
		isFetching.current = true;
		try {
			const res = await fetch(`/api/events/${eventId}`, {
				cache: "no-store",
				headers: accessToken
					? { Authorization: `Bearer ${accessToken}` }
					: undefined,
			});
			if (!res.ok) {
				const message = await res.text();
				throw new Error(message || "Request failed");
			}
			const data = (await res.json()) as Event;
			setEvent(data);
		} catch (error) {
			console.error("Failed to refresh event", error);
		} finally {
			isFetching.current = false;
			setLoading(false);
			if (pendingRefresh.current) {
				pendingRefresh.current = false;
				void refreshEvent();
			}
		}
	}, [accessToken, eventId]);

	useEffect(() => {
		refreshEvent();
	}, [refreshEvent]);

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

	useEffect(() => {
		if (!accessToken) return;
		fetch(`/api/events/${eventId}/join`, {
			method: "POST",
			headers: { Authorization: `Bearer ${accessToken}` },
		})
			.then(() => refreshEvent())
			.catch((error) => {
				console.error("Failed to join event", error);
			});
	}, [accessToken, eventId, refreshEvent]);

	useEffect(() => {
		const handleVisibility = () => {
			if (document.visibilityState === "visible") {
				refreshEvent();
			}
		};

		document.addEventListener("visibilitychange", handleVisibility);
		return () => {
			document.removeEventListener("visibilitychange", handleVisibility);
		};
	}, [refreshEvent]);

	useEffect(() => {
		const client = supabaseClient;
		if (!client || !accessToken) {
			setRealtimeReady(false);
			return;
		}
		const channel = client
			.channel(`event-${eventId}`)
			.on(
				"postgres_changes",
				{
					event: "*",
					schema: "public",
					table: "Event",
					filter: `id=eq.${eventId}`,
				},
				() => {
					refreshEvent();
				}
			)
			.on(
				"postgres_changes",
				{
					event: "*",
					schema: "public",
					table: "Participant",
					filter: `eventId=eq.${eventId}`,
				},
				() => {
					refreshEvent();
				}
			)
			.on(
				"postgres_changes",
				{
					event: "*",
					schema: "public",
					table: "Expense",
					filter: `eventId=eq.${eventId}`,
				},
				() => {
					refreshEvent();
				}
			)
			.on(
				"postgres_changes",
				{ event: "*", schema: "public", table: "ExpenseShare" },
				() => {
					refreshEvent();
				}
			)
			.subscribe((status) => {
				if (status === "SUBSCRIBED") {
					setRealtimeReady(true);
					return;
				}
				setRealtimeReady(false);
				console.warn("Realtime status", status);
			});

		return () => {
			setRealtimeReady(false);
			client.removeChannel(channel);
		};
	}, [eventId, refreshEvent]);

	useEffect(() => {
		if (realtimeReady) return;
		const interval = setInterval(() => {
			refreshEvent();
		}, 10000);

		return () => clearInterval(interval);
	}, [realtimeReady, refreshEvent]);
	const setEventName = useCallback(
		async (name: string) => {
			setEvent((prev) => ({ ...prev, name }));
			try {
				if (!accessToken) return;
				if (actionLocks.current.setEventName) return;
				actionLocks.current.setEventName = true;
				await fetchJson("/api/events", {
					method: "POST",
					headers: {
						"Content-Type": "application/json",
						Authorization: `Bearer ${accessToken}`,
					},
					body: JSON.stringify({ id: eventId, name }),
				});
			} catch (error) {
				console.error("Failed to persist event name", error);
			} finally {
				actionLocks.current.setEventName = false;
			}
		},
		[accessToken, eventId]
	);

	const addParticipant = useCallback(
		async (participant: Participant) => {
			try {
				if (!accessToken) return;
				if (actionLocks.current.addParticipant) return;
				actionLocks.current.addParticipant = true;
				await fetchJson(`/api/events/${eventId}/participants`, {
					method: "POST",
					headers: {
						"Content-Type": "application/json",
						Authorization: `Bearer ${accessToken}`,
					},
					body: JSON.stringify({ name: participant.name }),
				});
				await refreshEvent();
			} catch (error) {
				console.error("Failed to add participant", error);
			} finally {
				actionLocks.current.addParticipant = false;
			}
		},
		[accessToken, eventId, refreshEvent]
	);

	const updateParticipant = useCallback(async (id: string, name: string) => {
		// Not implemented in API yet; fallback to optimistic local update.
		setEvent((prev) => ({
			...prev,
			participants: prev.participants.map((p) =>
				p.id === id ? { ...p, name } : p
			),
		}));
	}, []);

	const removeParticipant = useCallback(
		async (id: string) => {
			try {
				if (!accessToken) return;
				if (actionLocks.current.removeParticipant.has(id)) return;
				actionLocks.current.removeParticipant.add(id);
				await fetchJson(`/api/events/${eventId}/participants/${id}`, {
					method: "DELETE",
					headers: {
						Authorization: `Bearer ${accessToken}`,
					},
				});
				await refreshEvent();
			} catch (error) {
				console.error("Failed to remove participant", error);
			} finally {
				actionLocks.current.removeParticipant.delete(id);
			}
		},
		[accessToken, eventId, refreshEvent]
	);

	const addExpense = useCallback(
		async (expense: Expense) => {
			try {
				if (!accessToken) return;
				if (actionLocks.current.addExpense) return;
				actionLocks.current.addExpense = true;
				await fetchJson(`/api/events/${eventId}/expenses`, {
					method: "POST",
					headers: {
						"Content-Type": "application/json",
						Authorization: `Bearer ${accessToken}`,
					},
					body: JSON.stringify({
						name: expense.name,
						amount: expense.amount,
						paidBy: expense.paidBy,
						sharedBy: expense.sharedBy,
					}),
				});
				await refreshEvent();
			} catch (error) {
				console.error("Failed to add expense", error);
			} finally {
				actionLocks.current.addExpense = false;
			}
		},
		[accessToken, eventId, refreshEvent]
	);

	const updateExpense = useCallback(async () => {
		console.warn("updateExpense is not implemented yet");
	}, []);

	const removeExpense = useCallback(
		async (id: string) => {
			try {
				if (!accessToken) return;
				if (actionLocks.current.removeExpense.has(id)) return;
				actionLocks.current.removeExpense.add(id);
				await fetchJson(`/api/events/${eventId}/expenses/${id}`, {
					method: "DELETE",
					headers: {
						Authorization: `Bearer ${accessToken}`,
					},
				});
				await refreshEvent();
			} catch (error) {
				console.error("Failed to remove expense", error);
			} finally {
				actionLocks.current.removeExpense.delete(id);
			}
		},
		[accessToken, eventId, refreshEvent]
	);

	const resetEvent = useCallback(() => {
		setEvent(createEventModel("", eventId));
	}, [eventId]);

	const value = useMemo<EventContextValue>(
		() => ({
			event,
			loading,
			canEdit,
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
			canEdit,
			event,
			loading,
			removeExpense,
			removeParticipant,
			resetEvent,
			setEventName,
			updateExpense,
			updateParticipant,
		]
	);

	return (
		<EventContext.Provider value={value}>{children}</EventContext.Provider>
	);
}

export function useEvent() {
	const ctx = useContext(EventContext);
	if (!ctx) {
		throw new Error("useEvent must be used within EventProvider");
	}
	return ctx;
}
