import { useStore } from '@nanostores/react';
import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { Group, Panel, Separator, type PanelImperativeHandle } from 'react-resizable-panels';
import {
  CodeMirrorEditor,
  type EditorDocument,
  type EditorSettings,
  type OnChangeCallback as OnEditorChange,
  type OnSaveCallback as OnEditorSave,
  type OnScrollCallback as OnEditorScroll,
} from '~/components/editor/codemirror/CodeMirrorEditor';
import { IconButton } from '~/components/ui/IconButton';
import { PanelHeader } from '~/components/ui/PanelHeader';
import { PanelHeaderButton } from '~/components/ui/PanelHeaderButton';
import { shortcutEventEmitter } from '~/lib/hooks';
import type { FileMap } from '~/lib/stores/files';
import { themeStore } from '~/lib/stores/theme';
import { workbenchStore } from '~/lib/stores/workbench';
import { classNames } from '~/utils/classNames';
import { WORK_DIR } from '~/utils/constants';
import { renderLogger } from '~/utils/logger';
import { isMobile } from '~/utils/mobile';
import { FileBreadcrumb } from './FileBreadcrumb';
import { FileTree } from './FileTree';
import { Terminal, type TerminalRef } from './terminal/Terminal';

interface EditorPanelProps {
  files?: FileMap;
  unsavedFiles?: Set<string>;
  editorDocument?: EditorDocument;
  selectedFile?: string | undefined;
  isStreaming?: boolean;
  onEditorChange?: OnEditorChange;
  onEditorScroll?: OnEditorScroll;
  onFileSelect?: (value?: string) => void;
  onFileSave?: OnEditorSave;
  onFileReset?: () => void;
}

const MAX_TERMINALS = 3;
const DEFAULT_TERMINAL_HEIGHT = 140;
const TERMINAL_HEIGHT_EXTRA = 35;

const editorSettings: EditorSettings = { tabSize: 2 };

export const EditorPanel = memo(
  ({
    files,
    unsavedFiles,
    editorDocument,
    selectedFile,
    isStreaming,
    onFileSelect,
    onEditorChange,
    onEditorScroll,
    onFileSave,
    onFileReset,
  }: EditorPanelProps) => {
    renderLogger.trace('EditorPanel');

    const theme = useStore(themeStore);
    const showTerminal = useStore(workbenchStore.showTerminal);

    const terminalRefs = useRef<Map<number, TerminalRef>>(new Map());
    const terminalPanelRef = useRef<PanelImperativeHandle>(null);
    const terminalToggledByShortcut = useRef(false);

    const [activeTerminal, setActiveTerminal] = useState(0);
    const [userTerminals, setUserTerminals] = useState<number[]>([]);
    const nextTerminalId = useRef(0);

    const activeFileSegments = useMemo(() => {
      if (!editorDocument) {
        return undefined;
      }

      return editorDocument.filePath.split('/');
    }, [editorDocument]);

    const activeFileUnsaved = useMemo(() => {
      return editorDocument !== undefined && unsavedFiles?.has(editorDocument.filePath);
    }, [editorDocument, unsavedFiles]);

    useEffect(() => {
      const unsubscribeFromEventEmitter = shortcutEventEmitter.on('toggleTerminal', () => {
        terminalToggledByShortcut.current = true;
      });

      const unsubscribeFromThemeStore = themeStore.subscribe(() => {
        for (const ref of terminalRefs.current.values()) {
          ref?.reloadStyles();
        }
      });

      return () => {
        unsubscribeFromEventEmitter();
        unsubscribeFromThemeStore();
      };
    }, []);

    useEffect(() => {
      const { current: terminal } = terminalPanelRef;

      if (!terminal) {
        return;
      }

      const isCollapsed = terminal.isCollapsed();

      if (!showTerminal && !isCollapsed) {
        terminal.collapse();
      } else if (showTerminal) {
        const targetHeight = getPromptBoxHeight();

        if (isCollapsed || terminal.getSize().inPixels < targetHeight) {
          terminal.resize(`${targetHeight}px`);
        }
      }

      terminalToggledByShortcut.current = false;
    }, [showTerminal]);

    const addTerminal = () => {
      if (userTerminals.length >= MAX_TERMINALS) {
        return;
      }

      const terminalId = ++nextTerminalId.current;
      setUserTerminals((terminals) => [...terminals, terminalId]);
      setActiveTerminal(terminalId);
      workbenchStore.toggleTerminal(true);
    };

    const closeTerminal = (terminalId: number) => {
      const terminal = terminalRefs.current.get(terminalId)?.getTerminal();

      if (terminal) {
        workbenchStore.detachTerminal(terminal);
      }

      terminalRefs.current.delete(terminalId);
      setUserTerminals((terminals) => terminals.filter((id) => id !== terminalId));

      if (activeTerminal === terminalId) {
        setActiveTerminal(0);
      }
    };

    return (
      <Group orientation="vertical">
        <Panel defaultSize={showTerminal ? '75%' : '100%'} minSize={20}>
          <Group orientation="horizontal">
            <Panel defaultSize={20} minSize={10} collapsible>
              <div className="flex flex-col border-r border-bolt-elements-borderColor h-full">
                <PanelHeader>
                  <div className="i-ph:tree-structure-duotone shrink-0" />
                  Files
                </PanelHeader>
                <FileTree
                  className="h-full"
                  files={files}
                  hideRoot
                  unsavedFiles={unsavedFiles}
                  rootFolder={WORK_DIR}
                  selectedFile={selectedFile}
                  onFileSelect={onFileSelect}
                />
              </div>
            </Panel>
            <Separator />
            <Panel className="flex flex-col" defaultSize={80} minSize={20}>
              <PanelHeader className="overflow-x-auto">
                {activeFileSegments?.length && (
                  <div className="flex items-center flex-1 text-sm">
                    <FileBreadcrumb pathSegments={activeFileSegments} files={files} onFileSelect={onFileSelect} />
                    {activeFileUnsaved && (
                      <div className="flex gap-1 ml-auto -mr-1.5">
                        <PanelHeaderButton onClick={onFileSave}>
                          <div className="i-ph:floppy-disk-duotone" />
                          Save
                        </PanelHeaderButton>
                        <PanelHeaderButton onClick={onFileReset}>
                          <div className="i-ph:clock-counter-clockwise-duotone" />
                          Reset
                        </PanelHeaderButton>
                      </div>
                    )}
                  </div>
                )}
              </PanelHeader>
              <div className="h-full flex-1 overflow-hidden">
                <CodeMirrorEditor
                  theme={theme}
                  editable={!isStreaming && editorDocument !== undefined}
                  settings={editorSettings}
                  doc={editorDocument}
                  autoFocusOnDocumentChange={!isMobile()}
                  onScroll={onEditorScroll}
                  onChange={onEditorChange}
                  onSave={onFileSave}
                />
              </div>
            </Panel>
          </Group>
        </Panel>
        <Separator />
        <Panel
          panelRef={terminalPanelRef}
          defaultSize={showTerminal ? `${DEFAULT_TERMINAL_HEIGHT}px` : '0px'}
          minSize="10px"
          collapsible
          onResize={(size) => {
            if (!terminalToggledByShortcut.current) {
              workbenchStore.toggleTerminal(size.asPercentage > 0);
            }
          }}
        >
          <div className="h-full">
            <div className="bg-bolt-elements-terminals-background h-full flex flex-col">
              <div className="flex items-center bg-bolt-elements-background-depth-2 border-y border-bolt-elements-borderColor gap-1.5 min-h-[34px] p-2">
                <button
                  type="button"
                  className={classNames(
                    'flex items-center text-sm cursor-pointer gap-1.5 px-3 py-2 h-full whitespace-nowrap rounded-full',
                    {
                      'bg-bolt-elements-terminals-buttonBackground text-bolt-elements-textPrimary': activeTerminal === 0,
                      'bg-bolt-elements-background-depth-2 text-bolt-elements-textSecondary hover:bg-bolt-elements-terminals-buttonBackground':
                        activeTerminal !== 0,
                    },
                  )}
                  onClick={() => setActiveTerminal(0)}
                >
                  <div className="i-ph:terminal-window-duotone text-lg" />
                  Bolt Terminal
                </button>
                {userTerminals.map((terminalId) => {
                  const isActive = activeTerminal === terminalId;
                  const terminalName = `Terminal ${terminalId}`;

                  return (
                    <div
                      key={terminalId}
                      className={classNames('flex items-center gap-1 rounded-full px-1.5 py-1', {
                        'bg-bolt-elements-terminals-buttonBackground text-bolt-elements-textPrimary': isActive,
                        'bg-bolt-elements-background-depth-2 text-bolt-elements-textSecondary hover:bg-bolt-elements-terminals-buttonBackground':
                          !isActive,
                      })}
                    >
                      <button
                        type="button"
                        className="flex items-center text-sm cursor-pointer gap-1.5 px-1.5 whitespace-nowrap bg-transparent"
                        onClick={() => setActiveTerminal(terminalId)}
                      >
                        <div className="i-ph:terminal-window-duotone text-lg" />
                        {terminalName}
                      </button>
                      <button
                        type="button"
                        title={`Close ${terminalName}`}
                        aria-label={`Close ${terminalName}`}
                        className="rounded-full bg-transparent p-1 text-bolt-elements-textSecondary hover:bg-bolt-elements-item-backgroundActive hover:text-bolt-elements-textPrimary"
                        onClick={() => closeTerminal(terminalId)}
                      >
                        <div className="i-ph:x text-xs" />
                      </button>
                    </div>
                  );
                })}
                {userTerminals.length < MAX_TERMINALS && (
                  <IconButton icon="i-ph:plus" title="New terminal" size="md" onClick={addTerminal} />
                )}
                <IconButton
                  className="ml-auto"
                  icon="i-ph:caret-down"
                  title="Close"
                  size="md"
                  onClick={() => workbenchStore.toggleTerminal(false)}
                />
              </div>
              <Terminal
                key="bolt-terminal"
                className={classNames('h-full overflow-hidden', { hidden: activeTerminal !== 0 })}
                readonly
                ref={(ref) => {
                  if (ref) {
                    terminalRefs.current.set(0, ref);
                  } else {
                    terminalRefs.current.delete(0);
                  }
                }}
                onTerminalReady={(terminal) => workbenchStore.attachBoltTerminal(terminal)}
                onTerminalResize={(terminal, cols, rows) => workbenchStore.onTerminalResize(terminal, cols, rows)}
                theme={theme}
              />
              {userTerminals.map((terminalId) => {
                const isActive = activeTerminal === terminalId;
                const terminalName = `Terminal ${terminalId}`;

                return (
                  <Terminal
                    key={terminalId}
                    className={classNames('h-full overflow-hidden', {
                      hidden: !isActive,
                    })}
                    ref={(ref) => {
                      if (ref) {
                        terminalRefs.current.set(terminalId, ref);
                      } else {
                        terminalRefs.current.delete(terminalId);
                      }
                    }}
                    onTerminalReady={(terminal) => workbenchStore.attachTerminal(terminal, terminalName)}
                    onTerminalResize={(terminal, cols, rows) => workbenchStore.onTerminalResize(terminal, cols, rows)}
                    theme={theme}
                  />
                );
              })}
            </div>
          </div>
        </Panel>
      </Group>
    );
  },
);

function getPromptBoxHeight() {
  const promptBox = document.querySelector<HTMLElement>('[data-chat-prompt-box]');

  return Math.round(promptBox?.getBoundingClientRect().height ?? DEFAULT_TERMINAL_HEIGHT) + TERMINAL_HEIGHT_EXTRA;
}
