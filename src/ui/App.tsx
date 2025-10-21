import { useEffect, useMemo, useState } from 'react';
import './App.css';

function App() {
  const [quality, setQuality] = useState(0);
  const [sizeLock, setSizeLock] = useState(0);
  const [effort, setEffort] = useState(0);
  const [src, setSrc] = useState('');
  const [dest, setDest] = useState('');
  const handleSubmit = () => {
    if (!src) return;
    const payload: Record<string, string | number> = { src };
    if (quality) {
      payload.quality = quality;
    }
    if (sizeLock) {
      payload.sizeLock = sizeLock;
    }
    if (effort) {
      payload.effort = effort;
    }
    if (dest) {
      payload.dest = dest;
    }
    window.electron.sendFileArgs(payload);
    setSrc('');
    setDest('');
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
            value={src}
            onChange={(evt) => setSrc(evt.target.value)}
            id="source"
            type="text"
          />
        </div>
        <div>
          <label htmlFor="output">Output: </label>
          <input
            value={dest}
            onChange={(evt) => setDest(evt.target.value)}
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
