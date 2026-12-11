import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary';
import './index.css';

const rootEl = document.getElementById('root');
if (rootEl) {
  createRoot(rootEl).render(
    <ErrorBoundary
      fallbackTitle="Tətbiqdə gözlənilməz xəta baş verdi"
      actionLabel="Əsas İnterfeysi Aç"
    >
      <App />
    </ErrorBoundary>
  );
}
