const express = require('express');
const multer = require('multer');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, 'data', 'students.json');
const UPLOAD_DIR = path.join(__dirname, 'uploads');

fs.mkdirSync(UPLOAD_DIR, { recursive: true });
app.use(express.json({ limit: '2mb' }));
app.use(express.static(path.join(__dirname, 'public')));

const storage = multer.diskStorage({
  destination: UPLOAD_DIR,
  filename: (_req, file, cb) => {
    const safeName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
    cb(null, `${Date.now()}-${crypto.randomBytes(4).toString('hex')}-${safeName}`);
  }
});
const upload = multer({ storage, limits: { fileSize: 10 * 1024 * 1024 } });

function readStudents() {
  if (!fs.existsSync(DATA_FILE)) fs.writeFileSync(DATA_FILE, '[]');
  return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
}

function writeStudents(students) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(students, null, 2));
}

app.get('/api/students', (_req, res) => {
  const students = readStudents().sort((a, b) => a.name.localeCompare(b.name));
  res.json(students);
});

app.get('/api/stats', (_req, res) => {
  const students = readStudents();
  res.json({
    total: students.length,
    active: students.filter(s => s.status === 'Active').length,
    courses: new Set(students.map(s => s.course).filter(Boolean)).size,
    documents: students.reduce((sum, s) => sum + (s.documents?.length || 0), 0)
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
    documents: [],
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
  students[index] = { ...students[index], ...req.body, id: students[index].id, documents: students[index].documents, updatedAt: new Date().toISOString() };
  writeStudents(students);
  res.json(students[index]);
});

app.delete('/api/students/:id', (req, res) => {
  const students = readStudents();
  const student = students.find(s => s.id === req.params.id);
  if (!student) return res.status(404).json({ error: 'Student not found.' });
  for (const document of student.documents || []) {
    const filePath = path.join(UPLOAD_DIR, document.filename);
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
  }
  writeStudents(students.filter(s => s.id !== req.params.id));
  res.status(204).end();
});

app.post('/api/students/:id/documents', upload.single('document'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Please select a file.' });
  const students = readStudents();
  const student = students.find(s => s.id === req.params.id);
  if (!student) return res.status(404).json({ error: 'Student not found.' });
  const document = { id: crypto.randomUUID(), name: req.file.originalname, filename: req.file.filename, size: req.file.size, uploadedAt: new Date().toISOString() };
  student.documents = [...(student.documents || []), document];
  student.updatedAt = new Date().toISOString();
  writeStudents(students);
  res.status(201).json(document);
});

app.get('/api/documents/:filename', (req, res) => {
  const filePath = path.join(UPLOAD_DIR, path.basename(req.params.filename));
  if (!fs.existsSync(filePath)) return res.status(404).json({ error: 'File not found.' });
  res.download(filePath);
});

app.delete('/api/students/:id/documents/:documentId', (req, res) => {
  const students = readStudents();
  const student = students.find(s => s.id === req.params.id);
  if (!student) return res.status(404).json({ error: 'Student not found.' });
  const document = (student.documents || []).find(d => d.id === req.params.documentId);
  if (!document) return res.status(404).json({ error: 'Document not found.' });
  const filePath = path.join(UPLOAD_DIR, document.filename);
  if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
  student.documents = student.documents.filter(d => d.id !== req.params.documentId);
  writeStudents(students);
  res.status(204).end();
});

app.listen(PORT, () => console.log(`Student Management System running at http://localhost:${PORT}`));
