import { ReactNode } from "react";
import EventLayoutClient from "./EventLayoutClient";

export default function EventLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: { eventId: string };
}) {
  const { eventId } = params;
  return <EventLayoutClient eventId={eventId}>{children}</EventLayoutClient>;
}
