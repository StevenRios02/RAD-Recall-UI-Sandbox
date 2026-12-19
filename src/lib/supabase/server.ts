import "server-only";
import { connection } from "next/server";
import { readDesignState } from "@/lib/mock/design-state";
import { createMockClient } from "./mock-client";

/**
 * DESIGN PACKAGE ONLY: returns a synthetic in-memory client.
 * The original helper created a cookie-backed Supabase server client; that
 * live integration is intentionally absent from this package.
 */
export async function createReadOnlyClient() {
  await connection();
  return createMockClient(await readDesignState());
}
