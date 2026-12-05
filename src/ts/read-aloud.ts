import { moduleId } from "./constants";

const regionId = `${moduleId}-live`;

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

/** Has screen readers read a notification, as `ui.notifications` returns it. */
export function readAloud({ message }: { message: string }): void {
  const line = document.createElement("p");
  line.textContent = message;
  document.getElementById(regionId)?.append(line);
  // Read by then, so the region doesn't grow.
  setTimeout(() => line.remove(), 10_000);
}
