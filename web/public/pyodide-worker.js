/* Runs Python (Pyodide) off the main thread for the in-page terminal. */
const PYODIDE_URL = 'https://cdn.jsdelivr.net/pyodide/v0.26.4/full/'
let pyodide = null
let ready = null

const post = (type, text) => self.postMessage({ type, text })

async function init() {
  post('info', 'Downloading Python runtime (Pyodide 0.26.4)…')
  importScripts(PYODIDE_URL + 'pyodide.js')
  pyodide = await loadPyodide({ indexURL: PYODIDE_URL })
  pyodide.setStdout({ batched: (s) => post('out', s) })
  pyodide.setStderr({ batched: (s) => post('err', s) })
  post('info', 'Loading numpy, pandas, scipy, statsmodels…')
  await pyodide.loadPackage(['numpy', 'pandas', 'scipy', 'statsmodels'], {
    messageCallback: () => {},
    errorCallback: (m) => post('err', m),
  })
  for (const [path, name] of [['data/model2_data.csv', 'model2_data.csv'], ['py/model2_derogation.py', 'model2_derogation.py']]) {
    const res = await fetch(new URL('./' + path, self.location.href))
    if (!res.ok) throw new Error(`Could not fetch ${path} (${res.status})`)
    pyodide.FS.writeFile(name, new Uint8Array(await res.arrayBuffer()))
  }
  await pyodide.runPythonAsync('import warnings; warnings.filterwarnings("ignore")')
  post('ok', 'Python ready.')
}

self.onmessage = async (e) => {
  const { id, kind, code } = e.data
  try {
    if (!ready) ready = init()
    await ready
    if (kind === 'init') return self.postMessage({ type: 'done', id })
    if (kind === 'file') {
      await pyodide.runPythonAsync(
        `exec(compile(open(${JSON.stringify(code)}).read(), ${JSON.stringify(code)}, "exec"), globals())`
      )
    } else {
      const result = await pyodide.runPythonAsync(code)
      if (result !== undefined && result !== null) {
        post('out', String(result))
        if (result && typeof result.destroy === 'function') result.destroy()
      }
    }
    self.postMessage({ type: 'done', id })
  } catch (err) {
    const msg = String(err && err.message ? err.message : err)
    const lines = msg.trim().split('\n')
    post('err', lines.slice(-3).join('\n'))
    if (!pyodide) ready = null
    self.postMessage({ type: 'done', id, error: true })
  }
}
