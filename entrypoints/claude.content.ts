import { claudeAdapter } from '../src/adapters/claude';
import { registerWebAIBridge } from '../src/adapters/runBridgeContentScript';

export default defineContentScript({
  matches: ['https://claude.ai/*'],
  runAt: 'document_idle',
  main() {
    registerWebAIBridge(claudeAdapter);
  },
});
