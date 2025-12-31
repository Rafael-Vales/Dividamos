import { Event } from "../domain";

function sanitizeSharedEvent(data: unknown, eventId: string): Event | null {
  if (!data || typeof data !== "object") return null;
  const maybe = data as Partial<Event>;
  const id = maybe.id || eventId;
  if (!id || !maybe.name) return null;
  return {
    id,
    name: maybe.name,
    participants: Array.isArray(maybe.participants) ? maybe.participants : [],
    expenses: Array.isArray(maybe.expenses) ? maybe.expenses : [],
  };
}

function decodeBase64(data: string): string {
  if (typeof window === "undefined") {
    return Buffer.from(data, "base64").toString("utf-8");
  }
  return decodeURIComponent(escape(window.atob(data)));
}

function encodeBase64(data: string): string {
  if (typeof window === "undefined") {
    return Buffer.from(data, "utf-8").toString("base64");
  }
  return window.btoa(unescape(encodeURIComponent(data)));
}

export function encodeSharedEvent(event: Event): string {
  const json = JSON.stringify(event);
  return encodeBase64(json);
}

export function decodeSharedEvent(encoded: string, eventId: string): Event | null {
  try {
    const json = decodeBase64(encoded);
    const parsed = JSON.parse(json);
    return sanitizeSharedEvent(parsed, eventId);
  } catch (error) {
    console.error("Failed to decode shared event", error);
    return null;
  }
}
