import React, { useState } from 'react';
import {
  TextField,
  Button,
  Typography,
  Paper,
  MenuItem,
  FormControl,
  InputLabel,
  Select,
  type SelectChangeEvent,
  Box,
  Avatar,
  CircularProgress
} from '@mui/material';
import { useAuth } from '../context/AuthContext';
import Swal from 'sweetalert2';
import companyLogo from '../components/assets/mglogo.jpg';

const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'HR' | 'Employee' | ''>('');
  const [empId, setEmpId] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password || !role) {
      Swal.fire({ icon: 'warning', title: 'Missing Information', text: 'Please fill in all fields (Email, Password, Role).' });
      return;
    }

    if (role === 'Employee' && !empId) {
      Swal.fire({ icon: 'warning', title: 'Missing Information', text: 'Please enter your Employee ID.' });
      return;
    }

    setIsLoggingIn(true);

    const HR_CREDENTIALS = { email: 'MGTech2023@gmail.com', password: 'mgtech2025' };
    const EMPLOYEE_CREDENTIALS = { email: 'employee@gmail.com', password: 'employee123' };

    await new Promise(resolve => setTimeout(resolve, 1000));

    let success = false;
    if (role === 'HR' && email === HR_CREDENTIALS.email && password === HR_CREDENTIALS.password) {
      login(email, 'HR');
      // --- RESTORED SUCCESS ALERT ---
      Swal.fire({
        icon: 'success',
        title: 'Login Successful!',
        text: 'Welcome, HR!',
        timer: 1500,
        showConfirmButton: false
      });
      success = true;
    } else if (role === 'Employee' && email === EMPLOYEE_CREDENTIALS.email && password === EMPLOYEE_CREDENTIALS.password) {
      login(email, 'Employee', empId);
      // --- RESTORED SUCCESS ALERT ---
      Swal.fire({
        icon: 'success',
        title: 'Login Successful!',
        text: `Welcome, Employee ${empId}!`,
        timer: 1500,
        showConfirmButton: false
      });
      success = true;
    }

    if (!success) {
      Swal.fire({ icon: 'error', title: 'Login Failed', text: 'Invalid email, password, or role.' });
      setIsLoggingIn(false);
    }
    // The redirect will happen automatically because the `user` state changes in App.tsx
  };

  const logoSize = 70;

  return (
    <Box
      sx={{
        display: 'flex', flexDirection: 'column', alignItems: 'center',
        justifyContent: 'center', minHeight: '100vh', p: 2,
      }}
    >
      <Typography variant="h4" component="h1" gutterBottom sx={{ mb: 4, fontWeight: 'bold', color: 'text.primary' }}>
        Employee Payslip Portal
      </Typography>
      <Box sx={{ position: 'relative', width: '100%', maxWidth: 400, mt: `${logoSize / 2}px` }}>
        <Avatar
          src={companyLogo} alt="Company Logo"
          sx={{
            width: logoSize, height: logoSize, position: 'absolute',
            top: `-${logoSize / 2}px`, left: '50%', transform: 'translateX(-50%)',
            boxShadow: '0px 8px 20px rgba(0, 0, 0, 0.15)', zIndex: 1,
          }}
        />
        <Paper
          elevation={10}
          sx={{
            p: { xs: 4, sm: 5 }, pt: { xs: 8, sm: 9 }, width: '100%',
            display: 'flex', flexDirection: 'column', alignItems: 'center'
          }}
        >
          <Typography variant="h5" component="h2" gutterBottom sx={{ mb: 3, fontWeight: 'bold' }}>
            Secure Login
          </Typography>
          <Box component="form" onSubmit={handleLogin} sx={{ width: '100%' }}>
            <TextField margin="dense" label="Email *" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            <TextField margin="dense" label="Password *" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
            <FormControl margin="dense" required fullWidth>
              <InputLabel id="role-select-label">Role *</InputLabel>
              <Select
                labelId="role-select-label" value={role} label="Role *"
                onChange={(e: SelectChangeEvent<typeof role>) => setRole(e.target.value as 'HR' | 'Employee' | '')}
              >
                <MenuItem value="HR">HR</MenuItem>
                <MenuItem value="Employee">Employee</MenuItem>
              </Select>
            </FormControl>
            {role === 'Employee' && (
              <TextField margin="dense" label="Employee ID" value={empId} onChange={(e) => setEmpId(e.target.value)} required />
            )}
            <Button
              type="submit"
              variant="contained"
              color="primary"
              fullWidth
              disabled={isLoggingIn}
              size="large"
              sx={{ mt: 3, py: 1.5, fontSize: '1.1rem', fontWeight: 'bold', height: 53 }}
            >
              {isLoggingIn ? <CircularProgress size={26} sx={{ color: 'white' }} /> : 'Login'}
            </Button>
          </Box>
        </Paper>
      </Box>
    </Box>
  );
};

export default LoginPage;