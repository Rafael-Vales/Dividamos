"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { Input } from "../components/ui/Input";
import { useEvent } from "../store/eventStore";

export default function Home() {
  const router = useRouter();
  const { event, setEventName } = useEvent();
  const [name, setName] = useState(event.name || "");

  const isDisabled = useMemo(() => !name.trim(), [name]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setEventName(name.trim());
    router.push("/participants");
  };

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-10">
      <Card className="w-full max-w-md bg-gradient-to-b from-white to-[var(--surface)]">
        <form onSubmit={handleSubmit} className="flex flex-col gap-8 p-8">
          <div className="flex flex-col items-center gap-3 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--primary)]/10 text-[var(--primary)] shadow-inner">
              <span className="text-2xl font-semibold">↗</span>
            </div>
            <div>
              <h1 className="text-2xl font-semibold text-[var(--foreground)]">
                Dividamos
              </h1>
              <p className="text-sm text-[var(--muted)]">
                Split bills, not friendships.
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-3">
            <Input
              label="Event name"
              placeholder="e.g. Trip to Cabo"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <Button type="submit" fullWidth disabled={isDisabled}>
            Create event ↗
          </Button>

          <div className="flex items-center justify-center gap-2 text-xs text-[var(--muted)]">
            <a className="hover:text-[var(--foreground)]" href="#">
              Login
            </a>
            <span>•</span>
            <a className="hover:text-[var(--foreground)]" href="#">
              Terms
            </a>
          </div>
        </form>
      </Card>
    </main>
  );
}
