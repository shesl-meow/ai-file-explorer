import React from 'react';
import ReactDOM from 'react-dom/client';
import { HeroUIProvider } from '@heroui/react';
import i18n from './i18n';
import './i18n/types';
import App from './App';
import './styles/index.css';

// Initialize i18n and load language settings
async function initializeApp() {
  // Get stored language settings from main process
  const settings = await window.electronAPI.getAISettings();
  if (settings?.language) {
    await i18n.changeLanguage(settings.language);
  }

  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <HeroUIProvider>
        <App />
      </HeroUIProvider>
    </React.StrictMode>
  );
}

initializeApp();

