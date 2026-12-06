import { moduleId } from "../constants";
import { notifyWaiting } from "../roll-request/notifications";
import { catchUp } from "../roll-request/recorder";

export function onReady(): void {
  console.log(`${moduleId} | Ready`);
  notifyWaiting();
  catchUp();
}
