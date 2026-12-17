import { handleRequest, type SimRequest } from "./protocol";

self.onmessage = (e: MessageEvent<SimRequest>) => {
  (self as unknown as { postMessage: (m: unknown) => void }).postMessage(handleRequest(e.data));
};
