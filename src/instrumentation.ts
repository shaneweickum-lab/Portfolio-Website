import type { Instrumentation } from "next";

/** Errors the server did not handle itself land in the admin's System card, as well as in the host's logs. */
export const onRequestError: Instrumentation.onRequestError = async (err, request, context) => {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { logError } = await import("@/lib/error-log");
  const message = err instanceof Error ? err.message : String(err);
  const digest = typeof err === "object" && err !== null && "digest" in err ? String((err as { digest: unknown }).digest) : undefined;
  await logError({ source: "server", message, digest, path: request.path, detail: `${request.method} ${context.routeType}` });
};
