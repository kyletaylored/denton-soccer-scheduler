import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { MantineProvider } from '@mantine/core';
import { theme } from './theme.js';
import AdminRoute from './routes/AdminRoute.jsx';
import PublicRoute from './routes/PublicRoute.jsx';
import './index.css';

// Import Mantine core styles
import '@mantine/core/styles.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <MantineProvider theme={theme}>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Navigate to="/public" replace />} />
          <Route path="/admin" element={<AdminRoute />} />
          <Route path="/public" element={<PublicRoute />} />
          <Route path="*" element={<Navigate to="/public" replace />} />
        </Routes>
      </BrowserRouter>
    </MantineProvider>
  </StrictMode>,
);
