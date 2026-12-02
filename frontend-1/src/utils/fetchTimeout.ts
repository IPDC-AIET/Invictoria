/**
 * Cross-browser request timeout signal.
 *
 * `AbortSignal.timeout` is missing in some older mobile browsers and in-app
 * WebViews. Calling it directly throws a TypeError, which previously made
 * every timed request look like a network failure (for example the event
 * registration status check). Fall back to an AbortController so those clients
 * still work.
 */
export function timeoutSignal(ms: number): AbortSignal {
  if (
    typeof AbortSignal !== "undefined" &&
    typeof AbortSignal.timeout === "function"
  ) {
    return AbortSignal.timeout(ms);
  }

  const controller = new AbortController();
  window.setTimeout(() => {
    try {
      controller.abort();
    } catch {
      /* ignore */
    }
  }, ms);
  return controller.signal;
}
