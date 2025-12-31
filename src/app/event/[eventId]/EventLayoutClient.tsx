"use client";

import { ReactNode, useMemo } from "react";
import { useSearchParams } from "next/navigation";
import { EventProvider } from "../../../store/eventStore";
import { decodeSharedEvent } from "../../../utils/shareEvent";

export default function EventLayoutClient({
  children,
  eventId,
}: {
  children: ReactNode;
  eventId: string;
}) {
  const searchParams = useSearchParams();
  const encoded = searchParams.get("data");

  const initialEvent = useMemo(() => {
    if (!encoded) return null;
    const decoded = decodeSharedEvent(encoded, eventId);
    if (!decoded) return null;
    return decoded;
  }, [encoded, eventId]);

  return (
    <EventProvider eventId={eventId} initialEvent={initialEvent}>
      {children}
    </EventProvider>
  );
}
