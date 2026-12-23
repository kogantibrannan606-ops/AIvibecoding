import type { QueryClient } from "@tanstack/react-query";
import type { ComponentType } from "react";
import type { ActionDefinition } from "./index";
import type { z } from "zod";
export declare const spaceQueryClient: QueryClient;
export declare const SafeAreaTopScrim: ComponentType<{ backgroundColor?: string }>;
export type ActionClient<T extends Record<string, ActionDefinition>> = {
  [K in keyof T]: (args: z.infer<T[K]["request"]>) => Promise<z.infer<T[K]["response"]>>;
};
export declare function createActionClient<T extends Record<string, ActionDefinition>>(): ActionClient<T>;
export type ApiRequest<T, K extends keyof T> =
  T[K] extends (args: infer A) => unknown ? A : never;
export type ApiResponse<T, K extends keyof T> =
  T[K] extends (...args: never[]) => Promise<infer R> ? R : never;
