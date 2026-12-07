export const CHAT_TOGGLE_ICON_CLASS = 'i-ph:sidebar-simple-duotone text-lg';

export function getChatToggleState(showWorkbench: boolean, showChat: boolean) {
  return {
    disabled: !showWorkbench && showChat,
    iconClass: CHAT_TOGGLE_ICON_CLASS,
    title: 'Toggle chat panel',
  };
}
