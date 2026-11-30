import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerLicense, Telemetry } from '@syncfusion/ej2-base';
import { ThemeProvider } from './theme';
import App from './App';
import './styles.css';

// Add your key to .env as VITE_SYNCFUSION_LICENSE. Without one, Syncfusion shows a trial banner.
const licenseKey = import.meta.env.VITE_SYNCFUSION_LICENSE;
if (licenseKey) registerLicense(licenseKey);

// Syncfusion 35 sends component-usage telemetry to Azure Application Insights.
// Off by default here; set VITE_SYNCFUSION_TELEMETRY=on to allow it.
if (import.meta.env.VITE_SYNCFUSION_TELEMETRY !== 'on') Telemetry.disable();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider>
      <App />
    </ThemeProvider>
  </StrictMode>,
);
