// WebLLM runs here, off the main thread, so stepping through the lecture stays
// smooth while the model reads a prompt.
import { WebWorkerMLCEngineHandler } from "@mlc-ai/web-llm";

const handler = new WebWorkerMLCEngineHandler();
self.onmessage = (message: MessageEvent) => handler.onmessage(message);
