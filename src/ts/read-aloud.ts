import { moduleId } from "./constants";

const regionId = `${moduleId}-live`;

/** How long a line stays in the region: screen readers have read it by then, and the region doesn't grow. */
const readTime = 10_000;

/**
 * Adds the region that screen readers read the module's notifications from: Foundry's own have no live region (Foundry
 * 14.371 notifications.mjs:80-84). It must be on the page before anything is written to it.
 */
export function addLiveRegion(): void {
  const region = document.createElement("div");
  region.id = regionId;
  region.setAttribute("aria-live", "polite");
  document.body.append(region);
}

/** Shows a notification, as `ui.notifications` does, and has screen readers read it. */
export function notify(
  level: "info" | "warn" | "error",
  message: string,
  options?: foundry.applications.ui.Notifications.NotifyOptions,
): void {
  readAloud(ui.notifications[level](message, options));
}

function readAloud({ message }: { message: string }): void {
  const line = document.createElement("p");
  line.textContent = message;
  document.getElementById(regionId)?.append(line);
  setTimeout(() => line.remove(), readTime);
}
