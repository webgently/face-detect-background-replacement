import React from 'react';
import ARBackgroundReplacer from './components/ARBackgroundReplacer';
import './App.css';

function App() {
  return (
    <div className="App">
      <header className="App-header">
        <h1>AR Background Replacer</h1>
        <p>Face detection + Background replacement in real-time</p>
      </header>
      <ARBackgroundReplacer />
    </div>
  );
}

export default App;

