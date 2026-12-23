import type { z as zod } from "zod";
import type { BunSQLiteDatabase } from "drizzle-orm/bun-sqlite";
export * as z from "zod";
export interface Ctx {
  db<TSchema extends Record<string, unknown> = Record<string, unknown>>():
    BunSQLiteDatabase<TSchema> & {
      batch: (stmts: unknown[]) => Promise<unknown[]>;
    };
  invalidateQueries(): void;
  viewer?: { museId?: string; role?: string; isOwner?: boolean };
  blobs: unknown;
}
export interface ActionDefinition<Req extends zod.ZodType = zod.ZodType,
  Res extends zod.ZodType = zod.ZodType> {
  readonly request: Req;
  readonly response: Res;
  readonly description?: string;
  readonly handler: (ctx: Ctx, args: zod.infer<Req>) => Promise<zod.infer<Res>>;
}
export declare function defineAction<Req extends zod.ZodType, Res extends zod.ZodType>(
  spec: {
    request: Req; response: Res; description?: string;
    handler: (ctx: Ctx, args: zod.infer<Req>) => Promise<zod.infer<Res>>;
  },
): ActionDefinition<Req, Res>;
export type ActionsModule = Record<string, ActionDefinition>;
