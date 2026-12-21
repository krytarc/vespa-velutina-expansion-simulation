import React from 'react';
import ReactDOM from 'react-dom/client';
import { App } from './App';
import { I18nProvider } from './i18n/I18nContext';
import './styles/tokens.css';
import './styles/layout.css';
import './styles/map.css';
import './styles/dashboard.css';
import './styles/drawer-modal.css';
import './styles/docs.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <I18nProvider>
      <App />
    </I18nProvider>
  </React.StrictMode>
);
