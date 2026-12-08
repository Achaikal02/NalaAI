import CodeMirror from '@uiw/react-codemirror'
import { python } from '@codemirror/lang-python'
import { oneDark } from '@codemirror/theme-one-dark'
import { keymap, EditorView } from '@codemirror/view'
import { Prec } from '@codemirror/state'

const theme = EditorView.theme({
  '&': { backgroundColor: '#0c121e', fontSize: '13.5px' },
  '.cm-gutters': { backgroundColor: '#0c121e', borderRight: '1px solid #22304a', color: '#3e4c68' },
  '.cm-content': { fontFamily: '"JetBrains Mono", ui-monospace, monospace', padding: '10px 0' },
  '.cm-activeLine, .cm-activeLineGutter': { backgroundColor: 'rgba(122,162,255,.06)' },
})

export default function Editor({ value, onChange, onRun }: { value: string; onChange: (v: string) => void; onRun: () => void }) {
  const runKeys = Prec.highest(keymap.of([{ key: 'Mod-Enter', run: () => { onRun(); return true } }]))
  return (
    <CodeMirror value={value} onChange={onChange} theme={oneDark} extensions={[python(), theme, runKeys, EditorView.lineWrapping]}
      basicSetup={{ foldGutter: false, highlightActiveLineGutter: true, autocompletion: false }} />
  )
}
