import { useCallback, useEffect, useRef, useState } from 'react'

const PROMPT = 'model2 $'
const SCRIPT = 'model2_derogation.py'
const DOI = 'https://doi.org/10.17632/vbx69szjng.1'

const HELP = [
  'Commands',
  `  python ${SCRIPT}     run the full analysis (real Python, in your browser)`,
  '  py <code>                     run one line of Python, e.g.  py men.D.mean()',
  `  cat ${SCRIPT}        show the analysis code`,
  '  head                          first rows of the data file',
  '  ls                            list files',
  '  cite                          dataset citation',
  '  clear                         clear the screen',
  '',
  'After the script runs, its variables stay loaded: try  py ols.summary()',
]

export default function Terminal() {
  const [lines, setLines] = useState([
    { t: 'info', s: 'Python runs here in your browser: nothing is sent to a server.' },
    { t: 'info', s: `Type "help", or run:  python ${SCRIPT}` },
  ])
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [pyReady, setPyReady] = useState(false)
  const [hist, setHist] = useState([])
  const [hIdx, setHIdx] = useState(-1)
  const worker = useRef(null)
  const pending = useRef({})
  const body = useRef(null)
  const inputRef = useRef(null)
  const nextId = useRef(1)

  const add = useCallback((t, s) => {
    const parts = String(s).replace(/\n$/, '').split('\n')
    setLines((prev) => [...prev, ...parts.map((p) => ({ t, s: p }))])
  }, [])

  useEffect(() => {
    if (body.current) body.current.scrollTop = body.current.scrollHeight
  }, [lines, busy])

  useEffect(() => () => worker.current && worker.current.terminate(), [])

  const getWorker = () => {
    if (!worker.current) {
      worker.current = new Worker(import.meta.env.BASE_URL + 'pyodide-worker.js')
      worker.current.onmessage = (e) => {
        const { type, text, id, error } = e.data
        if (type === 'done') {
          if (!error) setPyReady(true)
          pending.current[id]?.()
          delete pending.current[id]
          return
        }
        add(type === 'out' ? 'out' : type, text)
      }
      worker.current.onerror = () => add('err', 'The Python worker failed to start. Check your connection and reload.')
    }
    return worker.current
  }

  const runPy = (kind, code) => new Promise((resolve) => {
    const id = nextId.current++
    pending.current[id] = resolve
    getWorker().postMessage({ id, kind, code })
  })

  const fetchText = async (path) => {
    const r = await fetch(import.meta.env.BASE_URL + path)
    if (!r.ok) throw new Error(`${path}: ${r.status}`)
    return r.text()
  }

  const exec = async (raw) => {
    const cmd = raw.trim()
    add('cmd', cmd)
    if (!cmd) return
    setHist((h) => [...h, cmd])
    setHIdx(-1)
    const [head, ...rest] = cmd.split(/\s+/)
    const arg = rest.join(' ')
    setBusy(true)
    try {
      if (head === 'help') add('out', HELP.join('\n'))
      else if (head === 'clear') setLines([])
      else if (head === 'ls') add('out', `${SCRIPT}    model2_data.csv`)
      else if (head === 'cite') add('out', `Leigh, Shonagh (2024). Same and Opposite Sex Harassment dataset.\nMendeley Data, V1. doi:10.17632/vbx69szjng.1  (CC BY 4.0)\n${DOI}`)
      else if (head === 'cat' && (arg === SCRIPT || arg === '')) add('out', await fetchText('py/' + SCRIPT))
      else if (head === 'cat' && arg === 'model2_data.csv') add('out', (await fetchText('data/model2_data.csv')).split('\n').slice(0, 12).join('\n') + '\n…  (421 rows; use "head")')
      else if (head === 'head') add('out', (await fetchText('data/model2_data.csv')).split('\n').slice(0, 6).join('\n'))
      else if ((head === 'python' || head === 'python3') && rest[0] === SCRIPT) {
        if (!pyReady) add('info', 'First run: loading Python. This takes 10–30 seconds…')
        const t0 = performance.now()
        await runPy('file', SCRIPT)
        add('ok', `Done in ${((performance.now() - t0) / 1000).toFixed(1)} s.`)
      } else if ((head === 'python' || head === 'python3') && rest[0] === '-c') {
        await runPy('code', arg.replace(/^-c\s*/, '').replace(/^["']|["']$/g, ''))
      } else if (head === 'py') {
        if (!arg) add('info', 'Usage: py <python code>')
        else {
          if (!pyReady) add('info', 'Loading Python…')
          await runPy('code', arg)
        }
      } else if (head === 'python' || head === 'python3') {
        add('info', `Run the analysis with:  python ${SCRIPT}   (or one line with:  py <code>)`)
      } else if (head === 'cat') add('err', `cat: ${arg}: No such file`)
      else add('err', `${head}: command not found. Type "help".`)
    } catch (err) {
      add('err', String(err.message || err))
    } finally {
      setBusy(false)
      setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 0)
    }
  }

  const onKey = (e) => {
    if (e.key === 'Enter' && !busy) {
      const v = input
      setInput('')
      exec(v)
    } else if (e.key === 'ArrowUp' && hist.length) {
      e.preventDefault()
      const i = hIdx === -1 ? hist.length - 1 : Math.max(0, hIdx - 1)
      setHIdx(i); setInput(hist[i])
    } else if (e.key === 'ArrowDown' && hIdx !== -1) {
      e.preventDefault()
      const i = hIdx + 1
      if (i >= hist.length) { setHIdx(-1); setInput('') } else { setHIdx(i); setInput(hist[i]) }
    } else if (e.key === 'l' && e.ctrlKey) {
      e.preventDefault(); setLines([])
    }
  }

  const chip = (cmd, primary) => (
    <button type="button" className={primary ? 'primary' : ''} disabled={busy} onClick={() => exec(cmd)}>{cmd}</button>
  )

  const status = busy ? 'busy' : pyReady ? 'ready' : ''
  return (
    <div className="terminal">
      <div className="term-bar">
        <div className="term-dots"><span /><span /><span /></div>
        <span>~/model2 — python 3.12 (pyodide)</span>
        <span className={`term-status ${status}`}><i />{busy ? 'running' : pyReady ? 'python ready' : 'idle'}</span>
      </div>
      <div className="term-body" ref={body} onClick={() => window.getSelection()?.toString() || inputRef.current?.focus({ preventScroll: true })}>
        {lines.map((l, i) => (
          <div key={i} className={`term-line ${l.t}`}>
            {l.t === 'cmd' ? <><span className="p">{PROMPT}</span> {l.s}</> : l.s || ' '}
          </div>
        ))}
        <div className="term-input">
          <span className="p">{PROMPT}</span>
          <input
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={onKey}
            disabled={busy}
            spellCheck="false"
            autoCapitalize="off"
            autoComplete="off"
            aria-label="Terminal input"
            placeholder={busy ? '' : lines.length < 4 ? `python ${SCRIPT}` : ''}
          />
        </div>
      </div>
      <div className="term-chips">
        {chip(`python ${SCRIPT}`, true)}
        {chip('py ols.summary()')}
        {chip(`cat ${SCRIPT}`)}
        {chip('head')}
        {chip('help')}
        {chip('clear')}
      </div>
    </div>
  )
}
