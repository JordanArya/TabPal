import { handlePanelPortConnection } from '../src/background/panelSessionHandler';
import { registerSidePanelBehavior } from '../src/background/sidePanelSetup';

export default defineBackground(() => {
  registerSidePanelBehavior();
  chrome.runtime.onConnect.addListener(handlePanelPortConnection);
});
