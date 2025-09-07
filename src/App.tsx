import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider, Box, CircularProgress, CssBaseline, Container } from '@mui/material';

import theme from './theme';

import LoginPage from './components/LoginPage';
import PayslipGenerator from './components/PayslipGenerator';
import Navbar from './components/Navbar';
import EmployeeAttendancePage from './components/EmployeeAttendancePage';
import HRAttendancePage from './components/HRAttendancePage';

const AppRouter: React.FC = () => {
    const { user, isLoading } = useAuth();

    if (isLoading) {
        return (
            <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
                <CircularProgress />
            </Box>
        );
    }
    
    return (
        <Routes>
            {user ? (
                <Route
                    path="/*"
                    element={
                        <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
                            <Navbar />
                            <Container component="main" sx={{ py: 4, flexGrow: 1 }}>
                                <Routes>
                                    <Route path="/payslip-generator" element={<PayslipGenerator />} />
                                    {user.role === 'HR' ? (
                                        <Route path="/attendance-records" element={<HRAttendancePage />} />
                                    ) : (
                                        <Route path="/attendance" element={<EmployeeAttendancePage />} />
                                    )}
                                    <Route path="*" element={<Navigate to="/payslip-generator" replace />} />
                                </Routes>
                            </Container>
                        </Box>
                    }
                />
            ) : (
                <>
                    <Route path="/login" element={<LoginPage />} />
                    <Route path="*" element={<Navigate to="/login" replace />} />
                </>
            )}
        </Routes>
    );
};

const App: React.FC = () => {
  return (
    <ThemeProvider theme={theme}>
        <CssBaseline />
        <Router>
            <AuthProvider>
                <AppRouter />
            </AuthProvider>
        </Router>
    </ThemeProvider>
  );
};

export default App;