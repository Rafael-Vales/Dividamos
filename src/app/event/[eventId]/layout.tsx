import { ReactNode } from "react";
import EventLayoutClient from "./EventLayoutClient";

type LayoutProps = {
  children: ReactNode;
  params: Promise<{ eventId: string }>;
};

export default async function EventLayout({ children, params }: LayoutProps) {
  const { eventId } = await params;
  return <EventLayoutClient eventId={eventId}>{children}</EventLayoutClient>;
}
