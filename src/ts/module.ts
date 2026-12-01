/// <reference types="vite/client" />

// Do not remove this import. If you do Vite will think your styles are dead
// code and not include them in the build output.
import "../styles/style.scss";
import { onInit } from "./lifecycle/init";
import { onReady } from "./lifecycle/ready";

Hooks.once("init", onInit);
Hooks.once("ready", onReady);
