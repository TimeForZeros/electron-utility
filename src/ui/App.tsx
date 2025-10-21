import { useEffect, useMemo, useState } from 'react';
import './App.css';

function App() {
  const [quality, setQuality] = useState(0);
  const [sizeLock, setSizeLock] = useState(0);
  const [effort, setEffort] = useState(0);
  const [source, setSource] = useState('');
  const [output, setOutput] = useState('');
  const handleSubmit = () => {
    if (!source) return;
    const payload: Record<string, string | number> = { source };
    if (quality) {
      payload.quality = quality;
    }
    if (sizeLock) {
      payload.sizeLock = sizeLock;
    }
    if (effort) {
      payload.effort = effort;
    }
    if (output) {
      payload.output = output;
    }
    window.electron.sendFileArgs(payload);
    setSource('');
    setOutput('');
  };
  return (
    <div className="App">
      <Header />
      <div>
        <div>
          <label htmlFor="quality">Quality: </label>
          <input
            value={quality}
            onChange={(evt) => setQuality(evt.target.value)}
            id="quality"
            name="quality"
            type="number"
          />
        </div>
        <div>
          <label htmlFor="sizeLock">Size Lock: </label>
          <input value={sizeLock} onChange={(evt) => setSizeLock(evt.target.value)} id="sizeLock" />
        </div>
        <div>
          <label htmlFor="effort">Effort: </label>
          <input value={effort} onChange={(evt) => setEffort(evt.target.value)} id="effort" />
        </div>
        <div>
          <label htmlFor="source">Source: </label>
          <input
            value={source}
            onChange={(evt) => setSource(evt.target.value)}
            id="source"
            type="text"
          />
        </div>
        <div>
          <label htmlFor="output">Output: </label>
          <input
            value={output}
            onChange={(evt) => setOutput(evt.target.value)}
            id="output"
            type="text"
          />
        </div>
        <button onClick={handleSubmit}>Submit</button>
      </div>
    </div>
  );
}

function Header() {
  return (
    <header>
      <button id="close" onClick={() => window.electron.sendFrameAction('CLOSE')} />
      <button id="minimize" onClick={() => window.electron.sendFrameAction('MINIMIZE')} />
      <button id="maximize" onClick={() => window.electron.sendFrameAction('MAXIMIZE')} />
    </header>
  );
}

export default App;
