import { icons } from '@iconify-json/ph';
import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { CHAT_TOGGLE_ICON_CLASS, getChatToggleState } from './chat-toggle';

describe('chat toggle state', () => {
  it('keeps the chat toggle available when hiding it cannot leave both panels closed', () => {
    fc.assert(
      fc.property(fc.boolean(), fc.boolean(), (showWorkbench, showChat) => {
        const state = getChatToggleState(showWorkbench, showChat);

        expect(state.disabled).toBe(!showWorkbench && showChat);
        expect(state.title).toBe('Toggle chat panel');
        expect(state.iconClass).toBe(CHAT_TOGGLE_ICON_CLASS);
      }),
    );
  });

  it('uses a chat toggle icon included in the installed Phosphor icon set', () => {
    const iconName = CHAT_TOGGLE_ICON_CLASS.match(/i-ph:([^\s]+)/)?.[1];

    expect(iconName).toBeDefined();
    expect(icons.icons[iconName!]).toBeDefined();
  });
});
