import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { MantineProvider, createTheme } from '@mantine/core';
import { TimezoneProvider } from './contexts/TimezoneContext.jsx';
import { SettingsProvider } from './contexts/SettingsContext.jsx';
import AdminRoute from './routes/AdminRoute.jsx';
import PublicRoute from './routes/PublicRoute.jsx';
import './index.css';

// Import Mantine core styles
import '@mantine/core/styles.css';

// Create theme with default color scheme
const theme = createTheme({
  fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Oxygen, Ubuntu, Cantarell, sans-serif',
  primaryColor: 'blue',
});

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <MantineProvider theme={theme} defaultColorScheme="light">
      <SettingsProvider>
        <TimezoneProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<Navigate to="/public" replace />} />
              <Route path="/admin" element={<AdminRoute />} />
              <Route path="/public" element={<PublicRoute />} />
              <Route path="*" element={<Navigate to="/public" replace />} />
            </Routes>
          </BrowserRouter>
        </TimezoneProvider>
      </SettingsProvider>
    </MantineProvider>
  </StrictMode>,
);
