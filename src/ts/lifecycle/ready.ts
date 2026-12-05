import { moduleId } from "../constants";
import { notifyWaiting } from "../roll-request/notifications";

export function onReady(): void {
  console.log(`${moduleId} | Ready`);
  notifyWaiting();
}
