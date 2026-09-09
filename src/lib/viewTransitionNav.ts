import type { useRouter } from "next/navigation";

type AppRouter = ReturnType<typeof useRouter>;

/**
 * Wraps a client-side route push in the native View Transitions API.
 *
 * The tricky part isn't the API — it's knowing when the new route has
 * actually mounted. The common "double requestAnimationFrame" recipe
 * deadlocks here: Chrome appears to withhold frame production while a
 * transition's update callback is pending, so an rAF scheduled inside
 * that callback never fires, and the browser aborts with "DOM update
 * timed out" a few seconds later. A MutationObserver sidesteps this —
 * it resolves as a microtask the instant React actually commits the
 * new page, independent of the rendering/compositor pipeline.
 */
export function navigateWithViewTransition(router: AppRouter, href: string) {
  if (typeof document === "undefined" || !document.startViewTransition) {
    router.push(href);
    return;
  }

  document.startViewTransition(
    () =>
      new Promise<void>((resolve) => {
        const settle = () => {
          observer.disconnect();
          clearTimeout(safetyNet);
          resolve();
        };
        const observer = new MutationObserver(settle);
        observer.observe(document.body, { childList: true, subtree: true });
        // Safety net in case the target route renders identical DOM.
        const safetyNet = setTimeout(settle, 1000);
        router.push(href);
      })
  );
}
