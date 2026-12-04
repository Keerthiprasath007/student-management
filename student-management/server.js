const express = require('express');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, 'data', 'students.json');
const ATTENDANCE_FILE = path.join(__dirname, 'data', 'attendance.json');

app.use(express.json({ limit: '2mb' }));
app.use('/frontend', express.static(path.join(__dirname, 'frontend')));

app.get('/', (_req, res) => res.redirect('/frontend/login.html'));
app.get('/login', (_req, res) => res.redirect('/frontend/login.html'));
app.get('/dashboard', (_req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));
app.use(express.static(path.join(__dirname, 'public')));

function readStudents() {
  if (!fs.existsSync(DATA_FILE)) fs.writeFileSync(DATA_FILE, '[]');
  return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
}

function writeStudents(students) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(students, null, 2));
}

function readAttendance() {
  if (!fs.existsSync(ATTENDANCE_FILE)) fs.writeFileSync(ATTENDANCE_FILE, '[]');
  return JSON.parse(fs.readFileSync(ATTENDANCE_FILE, 'utf8'));
}

function writeAttendance(records) {
  fs.writeFileSync(ATTENDANCE_FILE, JSON.stringify(records, null, 2));
}

function isValidDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value;
}

app.get('/api/students', (_req, res) => {
  const students = readStudents().sort((a, b) => a.name.localeCompare(b.name));
  res.json(students);
});

app.get('/api/attendance', (req, res) => {
  const { date } = req.query;
  if (!isValidDate(date)) return res.status(400).json({ error: 'A valid attendance date is required (YYYY-MM-DD).' });
  const records = readAttendance().filter(record => record.date === date);
  const attendanceByStudent = new Map(records.map(record => [record.studentId, record.status]));
  const roster = readStudents()
    .filter(student => student.status === 'Active')
    .map(student => ({
      studentId: student.id,
      name: student.name,
      rollNumber: student.rollNumber,
      course: student.course,
      year: student.year || '',
      email: student.email || '',
      attendanceStatus: attendanceByStudent.get(student.id) || ''
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
  res.json(roster);
});

app.put('/api/attendance', (req, res) => {
  const { studentId, date, status } = req.body;
  if (typeof studentId !== 'string' || !isValidDate(date)) {
    return res.status(400).json({ error: 'A student and valid date are required.' });
  }
  if (!['Present', 'Absent', 'Late'].includes(status)) {
    return res.status(400).json({ error: 'Attendance status must be Present, Absent, or Late.' });
  }
  const student = readStudents().find(record => record.id === studentId);
  if (!student || student.status !== 'Active') {
    return res.status(404).json({ error: 'Active student not found.' });
  }
  const records = readAttendance();
  const existing = records.find(record => record.studentId === studentId && record.date === date);
  if (existing) {
    existing.status = status;
    existing.updatedAt = new Date().toISOString();
  } else {
    records.push({ id: crypto.randomUUID(), studentId, date, status, updatedAt: new Date().toISOString() });
  }
  writeAttendance(records);
  res.json({ studentId, date, status });
});

app.get('/api/stats', (_req, res) => {
  const students = readStudents();
  res.json({
    total: students.length,
    active: students.filter(s => s.status === 'Active').length,
    courses: new Set(students.map(s => s.course).filter(Boolean)).size
  });
});

app.post('/api/students', (req, res) => {
  const students = readStudents();
  const body = req.body;
  if (!body.name || !body.rollNumber || !body.course) {
    return res.status(400).json({ error: 'Name, roll number, and course are required.' });
  }
  if (students.some(s => s.rollNumber.toLowerCase() === body.rollNumber.toLowerCase())) {
    return res.status(409).json({ error: 'A student with this roll number already exists.' });
  }
  const student = {
    id: crypto.randomUUID(),
    name: body.name.trim(),
    rollNumber: body.rollNumber.trim(),
    course: body.course.trim(),
    year: body.year || '',
    section: body.section || '',
    email: body.email || '',
    phone: body.phone || '',
    dateOfBirth: body.dateOfBirth || '',
    gender: body.gender || '',
    address: body.address || '',
    guardianName: body.guardianName || '',
    guardianPhone: body.guardianPhone || '',
    status: body.status || 'Active',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  students.push(student);
  writeStudents(students);
  res.status(201).json(student);
});

app.put('/api/students/:id', (req, res) => {
  const students = readStudents();
  const index = students.findIndex(s => s.id === req.params.id);
  if (index === -1) return res.status(404).json({ error: 'Student not found.' });
  const duplicate = students.some(s => s.id !== req.params.id && s.rollNumber.toLowerCase() === (req.body.rollNumber || '').toLowerCase());
  if (duplicate) return res.status(409).json({ error: 'A student with this roll number already exists.' });
  students[index] = { ...students[index], ...req.body, id: students[index].id, updatedAt: new Date().toISOString() };
  writeStudents(students);
  res.json(students[index]);
});

app.delete('/api/students/:id', (req, res) => {
  const students = readStudents();
  const student = students.find(s => s.id === req.params.id);
  if (!student) return res.status(404).json({ error: 'Student not found.' });
  writeStudents(students.filter(s => s.id !== req.params.id));
  res.status(204).end();
});

app.listen(PORT, () => console.log(`Student Management System running at http://localhost:${PORT}`));
