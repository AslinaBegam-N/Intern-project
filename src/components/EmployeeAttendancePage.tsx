import React, { useState, useEffect, useMemo } from 'react';
import { Box, Button, Typography, Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, CircularProgress, Alert, Stack, Chip } from '@mui/material';
import { useAuth } from '../context/AuthContext';
import Swal from 'sweetalert2';

// --- STEP 1: VERIFY AND UPDATE THESE VALUES ---
// These are example coordinates for Karaikudi. REPLACE with your exact office coordinates.
const COMPANY_LOCATION = { latitude: 10.09084, longitude: 78.794943 }; 
// If GPS is inaccurate indoors, you can increase this value (e.g., to 750 or 1000)
const LOCATION_THRESHOLD_METERS = 500; 

interface AttendanceRecord {
  empId: string;
  checkIn: string;
  checkOut: string | null;
}

// --- NEW STATE FOR DEBUGGING ---
interface DebugInfo {
  userLat?: number;
  userLon?: number;
  distance?: number;
}

const EmployeeAttendancePage: React.FC = () => {
  const { user } = useAuth();
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  
  // State to hold debugging information to display on the screen
  const [debugInfo, setDebugInfo] = useState<DebugInfo>({});

  useEffect(() => {
    const allRecords: AttendanceRecord[] = JSON.parse(localStorage.getItem('attendanceRecords') || '[]');
    const userRecords = allRecords.filter(rec => rec.empId === user?.empId);
    setRecords(userRecords.sort((a, b) => new Date(b.checkIn).getTime() - new Date(a.checkIn).getTime()));
  }, [user]);

  const saveAndRefreshRecords = (allRecords: AttendanceRecord[]) => {
    localStorage.setItem('attendanceRecords', JSON.stringify(allRecords));
    const userRecords = allRecords.filter(rec => rec.empId === user?.empId);
    setRecords(userRecords.sort((a, b) => new Date(b.checkIn).getTime() - new Date(a.checkIn).getTime()));
  };

  const getDistance = (coords1: { lat: number, lon: number }, coords2: { lat: number, lon: number }) => {
      const R = 6371e3; // metres
      const φ1 = coords1.lat * Math.PI / 180; const φ2 = coords2.lat * Math.PI / 180;
      const Δφ = (coords2.lat - coords1.lat) * Math.PI / 180;
      const Δλ = (coords2.lon - coords1.lon) * Math.PI / 180;
      const a = Math.sin(Δφ / 2) * Math.sin(Δφ / 2) + Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
      return R * c;
  };

  const verifyLocation = (): Promise<void> => {
    // Clear previous debug info and errors
    setDebugInfo({});
    setLocationError(null);

    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        return reject('Geolocation is not supported by your browser.');
      }
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          const distance = getDistance(
            { lat: latitude, lon: longitude },
            { lat: COMPANY_LOCATION.latitude, lon: COMPANY_LOCATION.longitude }
          );

          // --- THIS IS THE DEBUGGING PART ---
          // It will show you the coordinates and distance on the screen
          console.log(`Your Location: ${latitude}, ${longitude}`);
          console.log(`Office Location: ${COMPANY_LOCATION.latitude}, ${COMPANY_LOCATION.longitude}`);
          console.log(`Calculated Distance: ${distance.toFixed(0)} meters`);
          setDebugInfo({ userLat: latitude, userLon: longitude, distance: Math.round(distance) });
          // --- END OF DEBUGGING PART ---

          if (distance <= LOCATION_THRESHOLD_METERS) {
            resolve();
          } else {
            reject(`Location Mismatch. You are ~${distance.toFixed(0)} meters away from the office.`);
          }
        },
        (error) => {
            console.error("Geolocation Error:", error.message);
            reject(`Could not get location: ${error.message}. Please enable location services.`);
        },
        { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
      );
    });
  };

  const handleAttendanceAction = async (action: 'check-in' | 'check-out') => {
    setIsProcessing(true);
    try {
      await verifyLocation();
      const allRecords: AttendanceRecord[] = JSON.parse(localStorage.getItem('attendanceRecords') || '[]');
      const now = new Date().toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });

      if (action === 'check-in') {
        allRecords.push({ empId: user!.empId!, checkIn: now, checkOut: null });
        saveAndRefreshRecords(allRecords);
        Swal.fire('Checked In!', `Successfully checked in at ${now}`, 'success');
      } else {
        let lastRecordIndex = -1;
        for (let i = allRecords.length - 1; i >= 0; i--) {
            if (allRecords[i].empId === user!.empId! && allRecords[i].checkOut === null) {
                lastRecordIndex = i; break;
            }
        }
        if (lastRecordIndex > -1) {
            allRecords[lastRecordIndex].checkOut = now;
            saveAndRefreshRecords(allRecords);
            Swal.fire('Checked Out!', `Successfully checked out at ${now}`, 'success');
        } else {
             Swal.fire('Error', 'No active check-in found.', 'error');
        }
      }
    } catch (error) {
      const errorMessage = typeof error === 'string' ? error : 'An unknown error occurred.';
      setLocationError(errorMessage);
      Swal.fire('Action Failed', errorMessage, 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  const hasActiveCheckIn = useMemo(() => records.some(rec => rec.checkOut === null), [records]);

  return (
    <Box sx={{ p: { xs: 2, md: 4 } }}>
      <Typography variant="h4" gutterBottom>My Attendance</Typography>
      
      {/* --- NEW DEBUGGING INFO BOX --- */}
      <Paper sx={{ p: 2, mb: 3, bgcolor: 'grey.100', border: '1px solid #ddd' }}>
        <Typography variant="h6" sx={{ mb: 2 }}>Location Check</Typography>
        <Stack spacing={1}>
            <Typography><b>Office Location:</b> {COMPANY_LOCATION.latitude}, {COMPANY_LOCATION.longitude}</Typography>
            <Typography><b>Your Location:</b> {debugInfo.userLat ? `${debugInfo.userLat}, ${debugInfo.userLon}` : 'Click Check-In/Out to detect'}</Typography>
            <Typography><b>Distance:</b> {debugInfo.distance !== undefined ? `${debugInfo.distance} meters` : 'N/A'}</Typography>
            <Chip 
                label={`Required: within ${LOCATION_THRESHOLD_METERS} meters`} 
                color="info" 
                variant="outlined" 
                sx={{ width: 'fit-content' }} 
            />
        </Stack>
      </Paper>
      {/* --- END OF DEBUGGING BOX --- */}

      <Paper sx={{ p: 3, mb: 4 }}>
        <Typography variant="h6" sx={{ mb: 2 }}>Mark Attendance</Typography>
        <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
          <Button variant="contained" color="primary" onClick={() => handleAttendanceAction('check-in')} disabled={isProcessing || hasActiveCheckIn}>Check In</Button>
          <Button variant="contained" color="secondary" onClick={() => handleAttendanceAction('check-out')} disabled={isProcessing || !hasActiveCheckIn}>Check Out</Button>
          {isProcessing && <CircularProgress size={24} />}
        </Box>
        {locationError && <Alert severity="error" sx={{ mt: 2 }}>{locationError}</Alert>}
      </Paper>

      <Typography variant="h5" gutterBottom>My Attendance History</Typography>
      <TableContainer component={Paper}>
        <Table>
          <TableHead><TableRow><TableCell sx={{ fontWeight: 'bold' }}>Check-In Time</TableCell><TableCell sx={{ fontWeight: 'bold' }}>Check-Out Time</TableCell></TableRow></TableHead>
          <TableBody>
            {records.length > 0 ? (
              records.map((record, index) => (
                <TableRow key={index} hover><TableCell>{record.checkIn}</TableCell><TableCell>{record.checkOut || 'Active'}</TableCell></TableRow>
              ))
            ) : (
              <TableRow><TableCell colSpan={2} align="center">No records found.</TableCell></TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
};

export default EmployeeAttendancePage;