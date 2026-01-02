// prisma.config.ts
import "dotenv/config";
import { defineConfig } from "prisma/config";

const datasourceUrl = process.env.DATABASE_URL;
const shadowDatabaseUrl = process.env.DIRECT_URL || undefined;

export default defineConfig({
  schema: "prisma/schema.prisma",

  migrations: {
    path: "prisma/migrations",
  },

  datasource: {
    url: datasourceUrl,
    shadowDatabaseUrl,
  },
});
