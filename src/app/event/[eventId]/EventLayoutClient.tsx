"use client";

import { ReactNode } from "react";
import { EventProvider } from "../../../store/eventStore";

export default function EventLayoutClient({
  children,
  eventId,
}: {
  children: ReactNode;
  eventId: string;
}) {
  // EventProvider loads data from the backend and subscribes to realtime updates.
  return <EventProvider eventId={eventId}>{children}</EventProvider>;
}
