import React from 'react';
import { AppBar, Toolbar, Button, Box, Avatar, Typography } from '@mui/material';
import { useAuth } from '../context/AuthContext';
import { Link as RouterLink, useLocation } from 'react-router-dom';
import companyLogo from '../components/assets/mglogo.jpg';
import LogoutIcon from '@mui/icons-material/Logout';

const Navbar: React.FC = () => {
  const { user, logout } = useAuth();
  const location = useLocation();

  const linkSx = (path: string) => ({
    color: 'primary.main', // This will be orange
    fontWeight: 'bold',
    mx: 1.5,
    opacity: location.pathname === path ? 1 : 0.7,
    '&:hover': {
      opacity: 1,
    }
  });

  return (
    <AppBar position="static">
      <Toolbar>
        <Avatar src={companyLogo} sx={{ width: 40, height: 40, mr: 2 }} />

        {/* --- THIS IS THE CORRECTED TITLE --- */}
        {/* The heading is now inside the black navbar */}
        <Typography 
          variant="h6" 
          component="div" 
          sx={{ 
            flexGrow: 1, // This pushes other items to the right
            fontWeight: 'bold', 
            color: 'primary.main' // Makes the text orange
          }}
        >
          {user?.role === 'HR' ? 'HR Dashboard' : 'Employee Portal'}
        </Typography>

        <Box>
          {user?.role === 'HR' && (
            <>
              <Button component={RouterLink} to="/payslip-generator" sx={linkSx('/payslip-generator')}>
                PAYSLIPS
              </Button>
              <Button component={RouterLink} to="/attendance-records" sx={linkSx('/attendance-records')}>
                ATTENDANCE
              </Button>
            </>
          )}
          {user?.role === 'Employee' && (
            <>
              <Button component={RouterLink} to="/payslip-generator" sx={linkSx('/payslip-generator')}>
                MY PAYSLIP
              </Button>
              <Button component={RouterLink} to="/attendance" sx={linkSx('/attendance')}>
                ATTENDANCE
              </Button>
            </>
          )}
        </Box>
        
        <Button 
            onClick={logout}
            startIcon={<LogoutIcon />}
            sx={{
                color: '#fff',
                ml: 3,
                backgroundColor: 'rgba(119, 106, 106, 1)',
                '&:hover': {
                    backgroundColor: 'rgba(255,255,255,0.2)',
                }
            }}
        >
            Logout
        </Button>
      </Toolbar>
    </AppBar>
  );
};

export default Navbar;