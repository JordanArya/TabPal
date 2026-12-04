import { chatgptAdapter } from '../src/adapters/chatgpt';
import { registerWebAIBridge } from '../src/adapters/runBridgeContentScript';

export default defineContentScript({
  matches: ['https://chatgpt.com/*'],
  runAt: 'document_idle',
  main() {
    registerWebAIBridge(chatgptAdapter);
  },
});
