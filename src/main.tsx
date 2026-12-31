import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import './styles.css';

const start = () =>
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );

// Canvas text does not wait for web fonts, so load the numerals before the first draw.
document.fonts.load("650 100px 'Grenze Gotisch Variable'", '0123456789').then(start, start);
