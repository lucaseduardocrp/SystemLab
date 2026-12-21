import { useEffect, useRef } from 'react';
import { indentWithTab } from '@codemirror/commands';
import { go } from '@codemirror/lang-go';
import { javascript } from '@codemirror/lang-javascript';
import { python } from '@codemirror/lang-python';
import { StreamLanguage } from '@codemirror/language';
import { csharp } from '@codemirror/legacy-modes/mode/clike';
import { Compartment, EditorState } from '@codemirror/state';
import { oneDark } from '@codemirror/theme-one-dark';
import { keymap } from '@codemirror/view';
import type { CodeLanguage } from '@shared/code/languages';
import { useTheme } from '../theme/theme';
import { basicSetup, EditorView } from 'codemirror';

export type { CodeLanguage };

const csharpLanguage = StreamLanguage.define(csharp);

function languageSupport(language: CodeLanguage) {
  if (language === 'python') return python();
  if (language === 'go') return go();
  if (language === 'csharp') return csharpLanguage;
  return javascript({ typescript: language === 'typescript' });
}

interface CodeEditorProps {
  value: string;
  onChange?: (value: string) => void;
  language?: CodeLanguage;
  readOnly?: boolean;
  fontSize?: number;
  /** Ctrl/Cmd+Enter. */
  onRun?: () => void;
  label: string;
}

const theme = EditorView.theme({
  '&': { height: '100%', backgroundColor: 'transparent' },
  '.cm-scroller': { fontFamily: 'var(--font-mono)', overflow: 'auto' },
  '.cm-gutters': { backgroundColor: 'transparent', border: 'none' },
});

export function CodeEditor({ value, onChange, language = 'javascript', readOnly = false, fontSize = 13, onRun, label }: CodeEditorProps) {
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<EditorView | null>(null);
  const settings = useRef(new Compartment());
  const palette = useRef(new Compartment());
  const { resolved } = useTheme();
  const callbacks = useRef({ onChange, onRun });
  callbacks.current = { onChange, onRun };

  useEffect(() => {
    const editor = new EditorView({
      parent: host.current!,
      state: EditorState.create({
        doc: value,
        extensions: [
          keymap.of([{ key: 'Mod-Enter', run: () => { callbacks.current.onRun?.(); return true; } }, indentWithTab]),
          basicSetup, palette.current.of(resolved === 'dark' ? oneDark : []), theme,
          settings.current.of([]),
          EditorView.updateListener.of((update) => { if (update.docChanged) callbacks.current.onChange?.(update.state.doc.toString()); }),
        ],
      }),
    });
    view.current = editor;
    return () => { editor.destroy(); view.current = null; };
    // The editor owns the document afterwards; later values are applied below.
  }, []);

  useEffect(() => {
    view.current?.dispatch({
      effects: settings.current.reconfigure([
        languageSupport(language),
        EditorState.readOnly.of(readOnly),
        EditorView.contentAttributes.of({ 'aria-label': label }),
      ]),
    });
  }, [language, readOnly, label]);

  // oneDark is the dark palette; in light mode the editor falls back to CodeMirror's default light highlighting.
  useEffect(() => {
    view.current?.dispatch({ effects: palette.current.reconfigure(resolved === 'dark' ? oneDark : []) });
  }, [resolved]);

  useEffect(() => {
    const editor = view.current;
    if (editor && value !== editor.state.doc.toString()) editor.dispatch({ changes: { from: 0, to: editor.state.doc.length, insert: value } });
  }, [value]);

  return <div className="code-editor" ref={host} style={{ fontSize }} />;
}
