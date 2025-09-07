import React, { useState, useEffect } from 'react';
import { Stack, Typography, Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow } from '@mui/material';

interface AttendanceRecord {
  empId: string;
  checkIn: string;
  checkOut: string | null;
}

const HRAttendancePage: React.FC = () => {
  const [allRecords, setAllRecords] = useState<AttendanceRecord[]>([]);

  useEffect(() => {
    const records: AttendanceRecord[] = JSON.parse(localStorage.getItem('attendanceRecords') || '[]');
    setAllRecords(records.sort((a, b) => new Date(b.checkIn).getTime() - new Date(a.checkIn).getTime()));
  }, []);

  return (
    <Stack spacing={4}>
      <Typography variant="h4" component="h1">
        HR Dashboard - Attendance Records
      </Typography>
      
      <Paper>
        <TableContainer>
            <Table>
                <TableHead>
                    <TableRow>
                        <TableCell>Employee ID</TableCell>
                        <TableCell>Check-In Time</TableCell>
                        <TableCell>Check-Out Time</TableCell>
                    </TableRow>
                </TableHead>
                <TableBody>
                    {allRecords.length > 0 ? (
                        allRecords.map((record, index) => (
                            <TableRow key={index} hover>
                                <TableCell>{record.empId}</TableCell>
                                <TableCell>{record.checkIn}</TableCell>
                                <TableCell>{record.checkOut || 'Active'}</TableCell>
                            </TableRow>
                        ))
                    ) : (
                        <TableRow>
                            <TableCell colSpan={3} align="center">
                                No attendance records have been logged by any employee yet.
                            </TableCell>
                        </TableRow>
                    )}
                </TableBody>
            </Table>
        </TableContainer>
      </Paper>
    </Stack>
  );
};

export default HRAttendancePage;