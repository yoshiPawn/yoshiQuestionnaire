import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import { ToastProvider } from './components/Toast.jsx';
import { DraftProvider } from './state/DraftContext.jsx';
import './styles/global.css';

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ToastProvider>
      <DraftProvider>
        <App />
      </DraftProvider>
    </ToastProvider>
  </React.StrictMode>,
);
