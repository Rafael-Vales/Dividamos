import { PrismaClient } from "@/generated/prisma/client";

type SupabaseUser = {
  id: string;
  email?: string | null;
  user_metadata?: {
    full_name?: string;
    avatar_url?: string;
  };
};

export async function upsertProfileFromUser(
  prisma: PrismaClient,
  user: SupabaseUser,
) {
  const name =
    user.user_metadata?.full_name ||
    user.email ||
    "Usuario";

  return prisma.profile.upsert({
    where: { userId: user.id },
    update: {
      name,
      email: user.email ?? null,
      avatarUrl: user.user_metadata?.avatar_url ?? null,
    },
    create: {
      userId: user.id,
      name,
      email: user.email ?? null,
      avatarUrl: user.user_metadata?.avatar_url ?? null,
    },
  });
}
