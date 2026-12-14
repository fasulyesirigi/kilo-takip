import { render } from 'preact';
import { App } from './app';
import { ensureSeed } from './db';
import './styles.css';

// Tarayıcıdan verinin kalıcı tutulmasını iste (iOS/Android depolama temizliğine karşı)
navigator.storage?.persist?.().catch(() => {});

ensureSeed()
  .catch((e) => console.error('Yemek listesi yüklenemedi', e))
  .finally(() => render(<App />, document.getElementById('app')!));
