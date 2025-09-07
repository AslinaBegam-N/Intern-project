import { createTheme } from '@mui/material/styles';

const ORANGE_PRIMARY = '#fa5404';
const PURPLE_SECONDARY = '#9c27b0'; // The purple from the "Download" button

const theme = createTheme({
  palette: {
    mode: 'light',
    primary: {
      main: ORANGE_PRIMARY,
    },
    secondary: {
      main: PURPLE_SECONDARY,
    },
    background: {
      default: '#f0f2f5', // Light grey page background
      paper: '#ffffff',
    },
    text: {
      primary: '#333333',
      secondary: '#666666',
    },
  },
  typography: {
    fontFamily: '"Roboto", "Helvetica", "Arial", sans-serif',
    h4: {
      fontWeight: 700,
      color: '#333333',
    },
    h5: {
      fontWeight: 600,
      color: '#333333',
    },
  },
  components: {
    MuiAppBar: {
      styleOverrides: {
        root: {
          backgroundColor: '#000000',
          boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          borderRadius: 8,
          boxShadow: '0 4px 12px rgba(0,0,0,0.05)',
          padding: '24px',
        },
      },
    },
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: 6,
          textTransform: 'none',
          fontWeight: 'bold',
          padding: '8px 22px',
        },
      },
    },
    MuiTableCell: {
      styleOverrides: {
        head: {
          backgroundColor: '#f5f5f5',
          color: '#333333',
          fontWeight: 'bold',
          whiteSpace: 'nowrap',
        },
      },
    },
    MuiTableContainer: {
      styleOverrides: {
        root: {
          '&::-webkit-scrollbar': { width: '8px' },
          '&::-webkit-scrollbar-track': { backgroundColor: '#f5f5f5' },
          '&::-webkit-scrollbar-thumb': { backgroundColor: '#c1c1c1', borderRadius: '4px' },
          '&::-webkit-scrollbar-thumb:hover': { backgroundColor: '#a8a8a8' },
        },
      },
    },
  },
});

export default theme;