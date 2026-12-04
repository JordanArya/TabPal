import { geminiAdapter } from '../src/adapters/gemini';
import { registerWebAIBridge } from '../src/adapters/runBridgeContentScript';

export default defineContentScript({
  matches: ['https://gemini.google.com/*'],
  runAt: 'document_idle',
  main() {
    registerWebAIBridge(geminiAdapter);
  },
});
