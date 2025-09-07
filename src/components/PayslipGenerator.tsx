import React, { useState, type ChangeEvent, useEffect } from 'react';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import {
  Button,
  Typography,
  Box,
  Alert,
  CircularProgress,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Stack,
  IconButton,
  Tooltip,
} from '@mui/material';
import { useAuth } from '../context/AuthContext';
import Swal from 'sweetalert2';
import UploadFileIcon from '@mui/icons-material/UploadFile';
import DownloadIcon from '@mui/icons-material/Download';
import PictureAsPdfIcon from '@mui/icons-material/PictureAsPdf';
import dejavuFont from '../fonts/dejavu';

const PayslipGenerator: React.FC = () => {
  const { user } = useAuth();
  const [headerRows, setHeaderRows] = useState<string[][]>([]);
  const [dataRows, setDataRows] = useState<(string | number | boolean | null)[][]>([]);
  const [headerMap, setHeaderMap] = useState<{ [key: string]: number }>({});
  const [uploadStatus, setUploadStatus] = useState<'idle' | 'uploading' | 'success' | 'error'>('idle');
  const [uploadMessage, setUploadMessage] = useState<string>('');
  const [employeePayslipData, setEmployeePayslipData] = useState<(string | number | boolean | null)[] | null>(null);

  const normalize = (str: string): string =>
    str.toLowerCase().replace(/\s+/g, '').replace(/[^a-z0-9]/gi, '');

  useEffect(() => {
    const storedData = localStorage.getItem('payslipData');
    if (storedData) {
      try {
        const parsedData = JSON.parse(storedData);
        const { headerRows = [], dataRows = [], headerMap = {} } = parsedData;
        setHeaderRows(headerRows);
        setDataRows(dataRows);
        setHeaderMap(headerMap);
        if (user?.role === 'Employee' && user.empId && dataRows.length > 0) {
          const empIdColIndex = headerMap[normalize('Emp ID')];
          if (empIdColIndex !== undefined) {
            const employeeRow = dataRows.find(
              (row: (string | number | boolean | null)[]) =>
                String(row[empIdColIndex]).toLowerCase() === user.empId!.toLowerCase()
            );
            setEmployeePayslipData(employeeRow || null);
          }
        }
      } catch (e) {
        console.error('Failed to parse payslipData from localStorage', e);
      }
    }
  }, [user]);

  const handleFileUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) {
      setUploadStatus('error');
      setUploadMessage('No file selected.');
      return;
    }
    setUploadStatus('uploading');
    setUploadMessage('Processing file...');
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const data = new Uint8Array(event.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array' });
        const sheet = workbook.Sheets[workbook.SheetNames[0]];
        const raw = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' }) as (string | number | boolean | null)[][];
        if (raw.length < 3) throw new Error('Invalid Excel format. Must have at least 3 header rows.');
        const newHeaderRows = raw.slice(0, 3).map(row => row.map(cell => String(cell ?? '')));
        const newHeaderMap: { [key: string]: number } = {};
        newHeaderRows[2].forEach((h, i) => {
          const prefix = newHeaderRows[1][i] || '';
          newHeaderMap[normalize(`${prefix} ${h}`.trim())] = i;
        });
        const newDataRows = raw.slice(3).filter(row => row.some(cell => cell !== null && cell !== ''));
        setHeaderRows(newDataRows.length > 0 ? newHeaderRows : []);
        setDataRows(newDataRows);
        setHeaderMap(newHeaderMap);
        localStorage.setItem('payslipData', JSON.stringify({ headerRows: newDataRows, dataRows: newDataRows, headerMap: newHeaderMap }));
        setUploadStatus('success');
        setUploadMessage(`Success! ${newDataRows.length} records loaded.`);
      } catch (error: any) {
        setUploadStatus('error');
        setUploadMessage(error.message || 'Error reading Excel file.');
      } finally {
        setTimeout(() => setUploadStatus('idle'), 5000);
        e.target.value = '';
      }
    };
    reader.readAsArrayBuffer(file);
  };

  const handleDownloadExcel = () => {
    if (headerRows.length === 0 || dataRows.length === 0) {
      Swal.fire('Error', 'No data available to download.', 'error');
      return;
    }
    const allSheetData = [...headerRows, ...dataRows];
    const worksheet = XLSX.utils.aoa_to_sheet(allSheetData);
    const headerStyle = {
      fill: { fgColor: { rgb: "FFFA5404" } },
      font: { bold: true, color: { rgb: "FFFFFFFF" } },
      alignment: { horizontal: "center" as const, vertical: "center" as const }
    };
    const range = XLSX.utils.decode_range(worksheet['!ref']!);
    for (let R = 0; R < headerRows.length; ++R) {
      for (let C = range.s.c; C <= range.e.c; ++C) {
        const cell_ref = XLSX.utils.encode_cell({ c: C, r: R });
        if (!worksheet[cell_ref]) worksheet[cell_ref] = { t: 's', v: '' };
        worksheet[cell_ref].s = headerStyle;
      }
    }
    worksheet['!cols'] = headerRows[2]?.map((_, colIndex) => ({
        wch: allSheetData.reduce((acc, row) => Math.max(acc, String(row[colIndex] ?? '').length), 10) + 2
    }));
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'PayslipData');
    XLSX.writeFile(workbook, 'All_Payslip_Records.xlsx');
  };

  // --- RESTORED Original PDF Generation Logic ---
  const generatePDF = (row: (string | number | boolean | null)[]) => {
    const get = (key: string): string | number => {
      const fallbackKeys = [key, `EARNINGS ${key}`, `DEDUCTIONS ${key}`];
      for (let label of fallbackKeys) {
        const idx = headerMap[normalize(label)];
        if (idx !== undefined) {
          const val = row[idx];
          return (val === null || val === undefined || val === '') ? '' : (typeof val === 'boolean' ? (val ? 'Yes' : 'No') : val);
        }
      }
      return '';
    };
    if (user?.role === 'Employee') {
      const empIdInSheet = String(get('Emp ID'));
      if (!user.empId || empIdInSheet.toLowerCase() !== user.empId.toLowerCase()) {
        Swal.fire({ icon: 'error', title: 'Access Denied', text: 'You can only download your own payslip.' });
        return;
      }
    }
    const doc = new jsPDF();
    doc.addFileToVFS('DejaVuSans.ttf', dejavuFont);
    doc.addFont('DejaVuSans.ttf', 'DejaVuSans', 'normal');
    doc.setFont('DejaVuSans');
    const formatRupee = (val: any) => isNaN(Number(val)) || val === '' ? '-' : `₹ ${Number(val).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`;
    const formatDisplay = (val: any) => (val === null || val === undefined || val === '') ? '-' : String(val);
    const contentStartY = 25;
    let y = contentStartY;
    doc.setFillColor(255, 236, 199); doc.rect(10, y, 190, 20, 'F');
    doc.setFont('DejaVuSans', 'bold'); doc.setFontSize(14); doc.text('MAGA TECH GRAMAM PVT LTD', 105, y + 8, { align: 'center' });
    doc.setFont('DejaVuSans', 'normal'); doc.setFontSize(10);
    doc.text('59/2M, Ayyarkadu, Erumaipatti, Edappady, Salem - 637102', 105, y + 13, { align: 'center' });
    doc.text('Operating office: ACGCET Main Building, Karaikudi - 630003.', 105, y + 17, { align: 'center' });
    y += 20;
    doc.setLineWidth(0.7); doc.line(10, y, 200, y);
    doc.setFillColor(200, 230, 255); doc.rect(10, y, 190, 8, 'F');
    doc.setFont('DejaVuSans', 'bold'); doc.setFontSize(11); doc.text('Pay Slip for the month of June 2025', 105, y + 6, { align: 'center' });
    y += 8;
    doc.setLineWidth(0.2);
    const infoPairs = [
      ['Name', get('Name'), 'UAN', get('UAN')],
      ['Emp ID', get('Emp ID'), 'ESI No', get('ESI No')],
      ['Designation', get('Designation'), 'CL Taken', get('Leave taken')],
      ['DOJ', get('DOJ'), 'CL Balance', get('BAL CL')],
      ['Total Payable Days', get('No.of Payable Days'), 'LOP', get('Loss of pay')],
    ];
    doc.setFont('DejaVuSans', 'normal'); doc.setFontSize(10);
    infoPairs.forEach(([l1, v1, l2, v2]) => {
      doc.rect(10, y, 47.5, 8); doc.text(l1, 12, y + 5); doc.rect(57.5, y, 47.5, 8); doc.text(formatDisplay(v1), 59.5, y + 5);
      doc.rect(105, y, 47.5, 8); doc.text(l2, 107, y + 5); doc.rect(152.5, y, 47.5, 8); doc.text(formatDisplay(v2), 154.5, y + 5);
      y += 8;
    });
    y += 5;
    const earnings = ['Basic', 'DA', 'HRA', 'Other Allowances', 'Total Earnings'];
    const deductions = ['EPF', 'ESI', 'PT', 'Loan', 'Total Deduction'];
    doc.setFont('DejaVuSans', 'bold'); doc.setFontSize(11);
    doc.rect(10, y, 95, 8); doc.text('Earnings', 57.5, y + 5, { align: 'center' });
    doc.rect(105, y, 95, 8); doc.text('Deductions', 152.5, y + 5, { align: 'center' });
    y += 8;
    doc.setFont('DejaVuSans', 'normal'); doc.setFontSize(10);
    for (let i = 0; i < earnings.length; i++) {
      doc.rect(10, y, 47.5, 8); doc.text(earnings[i], 12, y + 5); doc.rect(57.5, y, 47.5, 8); doc.text(formatRupee(get(earnings[i])), 59.5, y + 5);
      doc.rect(105, y, 47.5, 8); doc.text(deductions[i], 107, y + 5); doc.rect(152.5, y, 47.5, 8); doc.text(formatRupee(get(deductions[i])), 154.5, y + 5);
      y += 8;
    }
    doc.setFont('DejaVuSans', 'normal'); doc.setFontSize(11);
    doc.rect(10, y, 142.5, 8); doc.text('Net Salary', 81.25, y + 5, { align: 'center' });
    doc.rect(152.5, y, 47.5, 8); doc.text(formatRupee(get('Net Salary')), 154.5, y + 5);
    y += 8;
    doc.rect(10, y, 190, 8);
    doc.setFontSize(12); doc.text('"This is a System generated Pay slip. Signature is not required"', 105, y + 5, { align: 'center' });
    y += 8;
    doc.setLineWidth(0.7);
    doc.rect(10, contentStartY, 190, y - contentStartY);
    doc.save(`Payslip_${get('Emp ID')}.pdf`);
  };

  // --- RESTORED Employee Details View ---
  const renderEmployeeDetails = (row: (string | number | boolean | null)[]) => {
    const get = (key: string): string => {
        const idx = headerMap[normalize(key)];
        return idx !== undefined && row[idx] !== null ? String(row[idx]) : '-';
    };
    const formatRupee = (val: any) => isNaN(Number(val)) || val === '' ? '-' : `₹ ${Number(val).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`;
    const generalInfo = [
        { label: 'Name', value: get('Name') }, { label: 'Emp ID', value: get('Emp ID') },
        { label: 'Designation', value: get('Designation') }, { label: 'DOJ', value: get('DOJ') },
        { label: 'Payable Days', value: get('No.of Payable Days') }, { label: 'UAN', value: get('UAN') },
        { label: 'ESI No', value: get('ESI No') }, { label: 'CL Taken', value: get('Leave taken') },
        { label: 'CL Balance', value: get('BAL CL') }, { label: 'LOP', value: get('Loss of pay') },
    ];
    const earnings = [
        { label: 'Basic', value: formatRupee(get('Basic')) }, { label: 'DA', value: formatRupee(get('DA')) },
        { label: 'HRA', value: formatRupee(get('HRA')) }, { label: 'Other Allowances', value: formatRupee(get('Other Allowances')) },
        { label: 'Total Earnings', value: formatRupee(get('Total Earnings')) },
    ];
    const deductions = [
        { label: 'EPF', value: formatRupee(get('EPF')) }, { label: 'ESI', value: formatRupee(get('ESI')) },
        { label: 'PT', value: formatRupee(get('PT')) }, { label: 'Loan', value: formatRupee(get('Loan')) },
        { label: 'Total Deduction', value: formatRupee(get('Total Deduction')) },
    ];
    return (
        <Paper sx={{p: 3}}>
            <Typography variant="h5" sx={{ mb: 3 }}>My Payslip Details</Typography>
            <Paper elevation={0} sx={{ p: 2, mb: 3, background: '#f5f5f5' }}>
                <Typography variant="h6" fontWeight="bold" mb={2}>General Information</Typography>
                <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 1 }}>
                    {generalInfo.map(item => <Typography key={item.label}><Box component="span" fontWeight="bold">{item.label}:</Box> {item.value}</Typography>)}
                </Box>
            </Paper>
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 3 }}>
                <Paper elevation={0} sx={{ p: 2, border: '1px solid #e0e0e0' }}>
                    <Typography variant="h6" fontWeight="bold" mb={1}>Earnings</Typography>
                    {earnings.map(item => <Stack key={item.label} direction="row" justifyContent="space-between"><Typography>{item.label}:</Typography><Typography fontWeight="medium">{item.value}</Typography></Stack>)}
                </Paper>
                <Paper elevation={0} sx={{ p: 2, border: '1px solid #e0e0e0' }}>
                    <Typography variant="h6" fontWeight="bold" mb={1}>Deductions</Typography>
                    {deductions.map(item => <Stack key={item.label} direction="row" justifyContent="space-between"><Typography>{item.label}:</Typography><Typography fontWeight="medium">{item.value}</Typography></Stack>)}
                </Paper>
            </Box>
            <Paper elevation={2} sx={{ p: 2, mt: 3, display: 'flex', justifyContent: 'space-between', bgcolor: 'primary.main', color: 'white' }}>
                <Typography variant="h5" fontWeight="bold">Net Salary:</Typography>
                <Typography variant="h5" fontWeight="bold">{formatRupee(get('Net Salary'))}</Typography>
            </Paper>
            <Box sx={{ mt: 4, textAlign: 'center' }}>
                <Button variant="contained" color="primary" size="large" startIcon={<DownloadIcon />} onClick={() => generatePDF(row)}>
                    Download My Payslip
                </Button>
            </Box>
        </Paper>
    );
  };

  return (
    <Stack spacing={4}>
      {user?.role === 'HR' && (
        <>
          <Paper>
            <Typography variant="h5" sx={{ mb: 3 }}>Upload Payslip Data</Typography>
            <Stack spacing={2} alignItems="center">
              <Button
                variant="contained"
                color="primary"
                startIcon={<UploadFileIcon />}
                component="label"
                disabled={uploadStatus === 'uploading'}
              >
                {uploadStatus === 'uploading' ? <CircularProgress size={24} sx={{ color: 'white' }} /> : 'Choose Excel File'}
                <input type="file" hidden accept=".xlsx,.xls" onChange={handleFileUpload} />
              </Button>
              {uploadStatus !== 'idle' && (
                <Alert severity={uploadStatus === 'uploading' ? 'info' : uploadStatus}>
                  {uploadMessage}
                </Alert>
              )}
            </Stack>
          </Paper>

          {dataRows.length > 0 && (
            <Paper>
              <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
                <Typography variant="h5">
                    {headerRows[0]?.[0] || 'Uploaded Employee Records'}
                </Typography>
                <Button
                  variant="contained"
                  color="secondary"
                  startIcon={<DownloadIcon />}
                  onClick={handleDownloadExcel}
                >
                  Download All as Excel
                </Button>
              </Stack>
              <TableContainer sx={{ maxHeight: 440 }}>
                <Table stickyHeader>
                  <TableHead>
                    <TableRow>
                      {headerRows[1]?.map((header, index, arr) => {
                        if (header && (index === 0 || header !== arr[index - 1])) {
                          let colSpan = arr.slice(index).filter(h => h === header).length;
                          return (
                            <TableCell key={index} colSpan={colSpan} align="center" sx={{ fontWeight: 'bold' }}>
                              {header}
                            </TableCell>
                          );
                        }
                        if (header && index > 0 && header === arr[index - 1]) return null;
                        if (!header) return <TableCell key={index} rowSpan={2} align="left" sx={{verticalAlign: 'bottom'}}><Typography variant="body2" sx={{ fontWeight: 'bold' }}>{headerRows[2][index]}</Typography></TableCell>;
                        return null;
                      })}
                      <TableCell key="actions-group" rowSpan={2} align="center" sx={{verticalAlign: 'bottom'}}><Typography variant="body2" sx={{ fontWeight: 'bold' }}>Actions</Typography></TableCell>
                    </TableRow>
                    <TableRow>
                      {headerRows[2]?.map((header, index) => {
                         if (headerRows[1]?.[index]){
                            return <TableCell key={index} align="left"><Typography variant="body2" sx={{ fontWeight: 'bold' }}>{header}</Typography></TableCell>
                         }
                         return null;
                      })}
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {dataRows.map((row, rowIndex) => (
                      <TableRow key={rowIndex} hover>
                        {row.map((cell, cellIndex) => (
                          <TableCell key={cellIndex}>{String(cell ?? '-')}</TableCell>
                        ))}
                        <TableCell align="center">
                          <Tooltip title="Download PDF">
                            <IconButton color="primary" onClick={() => generatePDF(row)}>
                              <PictureAsPdfIcon />
                            </IconButton>
                          </Tooltip>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </Paper>
          )}
        </>
      )}

      {user?.role === 'Employee' && (
        <>
          {employeePayslipData ? renderEmployeeDetails(employeePayslipData) : (
            <Paper sx={{ p: 4, textAlign: 'center' }}>
              <Typography variant="h6" color="text.secondary">No Payslip Data Available</Typography>
              <Typography color="text.secondary">Your payslip has not been uploaded by HR yet.</Typography>
            </Paper>
          )}
        </>
      )}
    </Stack>
  );
};

export default PayslipGenerator;