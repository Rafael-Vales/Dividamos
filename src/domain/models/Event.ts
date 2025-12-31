import { Event } from "../types";

export function createEvent(name: string, id?: string): Event {
  return {
    id: id ?? crypto.randomUUID(),
    name: name.trim(),
    participants: [],
    expenses: [],
  };
}
