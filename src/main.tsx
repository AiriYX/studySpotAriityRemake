import { createRoot } from 'react-dom/client';
import { App } from './App';
import { PlannerProvider } from './state/PlannerContext';
import './styles/index.css';

createRoot(document.getElementById('root')!).render(
  <PlannerProvider>
    <App />
  </PlannerProvider>,
);
