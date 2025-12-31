import { Participant } from "../types";

export function createParticipant(name: string): Participant {
  return {
    id: crypto.randomUUID(),
    name: name.trim(),
  };
}
