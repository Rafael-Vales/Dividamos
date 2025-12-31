import { redirect } from "next/navigation";

type PageProps = {
  params: Promise<{ eventId: string }>;
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

export default async function EventPage({ params, searchParams }: PageProps) {
  const { eventId } = await params;
  const sp = searchParams ? await searchParams : {};

  const qs = new URLSearchParams();
  Object.entries(sp).forEach(([key, value]) => {
    if (Array.isArray(value)) {
      value.forEach((v) => qs.append(key, v));
    } else if (value !== undefined) {
      qs.set(key, value);
    }
  });

  const query = qs.toString();
  redirect(
    query ? `/event/${eventId}/participants?${query}` : `/event/${eventId}/participants`,
  );
}
