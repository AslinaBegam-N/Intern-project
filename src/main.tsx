// src/main.tsx

// Corrected Import: Import everything from 'react' as 'React'
import * as React from 'react'; // <--- CHANGE THIS LINE

import { createRoot } from 'react-dom/client';
import App from './App';
import { ThemeProvider } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import theme from './theme';

// Get the root element from the DOM
const container = document.getElementById('root');

// Create a root
if (container) {
  const root = createRoot(container);
  root.render(
    // Now React.StrictMode is correctly referenced
    <React.StrictMode>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <App />
      </ThemeProvider>
    </React.StrictMode>,
  );
} else {
  console.error("Root element with ID 'root' not found in the document.");
}