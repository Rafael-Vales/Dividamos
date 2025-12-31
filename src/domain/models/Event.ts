import { Event } from "../types";

export function createEvent(name: string): Event {
  return {
    id: crypto.randomUUID(),
    name: name.trim(),
    participants: [],
    expenses: [],
  };
}
