import type { Dictionary } from "@/i18n/dictionaries";

type MessagePaths<T, Prefix extends string = ""> = {
  [K in keyof T & string]: T[K] extends string
    ? `${Prefix}${K}`
    : MessagePaths<T[K], `${Prefix}${K}.`>;
}[keyof T & string];

export type MessageKey = MessagePaths<Dictionary>;

export function translate(dictionary: Dictionary, key: MessageKey): string {
  const value = key
    .split(".")
    .reduce<unknown>(
      (node, segment) =>
        node && typeof node === "object"
          ? (node as Record<string, unknown>)[segment]
          : undefined,
      dictionary,
    );

  if (typeof value !== "string") {
    throw new Error(`Missing translation for key "${key}"`);
  }

  return value;
}
