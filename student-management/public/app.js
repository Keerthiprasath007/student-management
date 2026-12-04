let students = [];
const $ = id => document.getElementById(id);

async function api(url, options = {}) {
  const response = await fetch(url, options);
  if (!response.ok) {
    let message = 'Something went wrong.';
    try { message = (await response.json()).error || message; } catch (_) {}
    throw new Error(message);
  }
  return response.status === 204 ? null : response.json();
}

function initials(name) { return name.split(' ').map(part => part[0]).join('').slice(0, 2).toUpperCase(); }
function escapeHtml(value = '') { const node = document.createElement('div'); node.textContent = value; return node.innerHTML; }

async function load() {
  [students] = await Promise.all([api('/api/students')]);
  const stats = await api('/api/stats');
  $('totalStat').textContent = stats.total;
  $('activeStat').textContent = stats.active;
  $('courseStat').textContent = stats.courses;
  $('documentStat').textContent = stats.documents;
  renderRecent();
  renderStudents();
}

function tableRows(records) {
  if (!records.length) return '<div class="empty">No student records found.</div>';
  return `<table><thead><tr><th>Student</th><th>Roll Number</th><th>Course</th><th>Year</th><th>Status</th><th></th></tr></thead><tbody>${records.map(s => `
    <tr><td><div class="student-cell"><span class="initials">${escapeHtml(initials(s.name))}</span><div class="student-name"><strong>${escapeHtml(s.name)}</strong><small>${escapeHtml(s.email || 'No email')}</small></div></div></td>
    <td>${escapeHtml(s.rollNumber)}</td><td>${escapeHtml(s.course)}</td><td>${escapeHtml(s.year || '—')}</td>
    <td><span class="status ${escapeHtml(s.status)}">${escapeHtml(s.status)}</span></td>
    <td><div class="row-actions"><button class="icon-button" title="View" onclick="showDetails('${s.id}')">⌕</button><button class="icon-button" title="Edit" onclick="editStudent('${s.id}')">✎</button><button class="icon-button" title="Delete" onclick="deleteStudent('${s.id}')">⌫</button></div></td></tr>`).join('')}</tbody></table>`;
}

function renderRecent() { $('recentTable').innerHTML = tableRows(students.slice(0, 5)); }
function renderStudents() {
  const query = $('searchInput').value.toLowerCase().trim();
  const status = $('statusFilter').value;
  const filtered = students.filter(s => (!status || s.status === status) && (!query || [s.name, s.rollNumber, s.course, s.email].some(v => (v || '').toLowerCase().includes(query))));
  $('studentCount').textContent = `${filtered.length} ${filtered.length === 1 ? 'record' : 'records'}`;
  $('studentTable').innerHTML = tableRows(filtered);
}

function setView(view) {
  document.querySelectorAll('.nav-item').forEach(button => button.classList.toggle('active', button.dataset.view === view));
  $('dashboardView').hidden = view !== 'dashboard';
  $('studentsView').hidden = view !== 'students';
  $('pageEyebrow').textContent = view === 'dashboard' ? 'Overview' : 'Directory';
  $('pageTitle').textContent = view === 'dashboard' ? 'Student Dashboard' : 'Students';
}

document.querySelectorAll('.nav-item').forEach(button => button.addEventListener('click', () => setView(button.dataset.view)));
$('viewAll').addEventListener('click', () => setView('students'));
$('searchInput').addEventListener('input', renderStudents);
$('statusFilter').addEventListener('change', renderStudents);

function openForm(student = null) {
  $('studentForm').reset();
  $('formError').hidden = true;
  $('studentId').value = student?.id || '';
  $('dialogTitle').textContent = student ? 'Edit Student' : 'Add New Student';
  const fields = ['name','rollNumber','course','year','section','email','phone','dateOfBirth','gender','address','guardianName','guardianPhone','status'];
  fields.forEach(field => { $(field).value = student?.[field] || (field === 'status' ? 'Active' : ''); });
  $('studentDialog').showModal();
}

$('openAdd').addEventListener('click', () => openForm());
$('closeDialog').addEventListener('click', () => $('studentDialog').close());
$('cancelDialog').addEventListener('click', () => $('studentDialog').close());

$('studentForm').addEventListener('submit', async event => {
  event.preventDefault();
  const fields = ['name','rollNumber','course','year','section','email','phone','dateOfBirth','gender','address','guardianName','guardianPhone','status'];
  const body = Object.fromEntries(fields.map(field => [field, $(field).value.trim()]));
  const id = $('studentId').value;
  try {
    await api(id ? `/api/students/${id}` : '/api/students', { method: id ? 'PUT' : 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify(body) });
    $('studentDialog').close();
    toast(id ? 'Student updated successfully' : 'Student added successfully');
    await load();
  } catch (error) { $('formError').textContent = error.message; $('formError').hidden = false; }
});

window.editStudent = id => openForm(students.find(s => s.id === id));
window.deleteStudent = async id => {
  const student = students.find(s => s.id === id);
  if (!student || !confirm(`Delete ${student.name}'s record? This will also remove uploaded documents.`)) return;
  await api(`/api/students/${id}`, { method: 'DELETE' });
  toast('Student deleted');
  await load();
};

window.showDetails = async id => {
  const student = students.find(s => s.id === id);
  if (!student) return;
  $('detailsName').textContent = student.name;
  $('detailsContent').innerHTML = `<div class="details-grid">
    ${detail('Roll number', student.rollNumber)}${detail('Course', student.course)}${detail('Academic year', student.year)}${detail('Section', student.section)}
    ${detail('Email', student.email)}${detail('Phone', student.phone)}${detail('Date of birth', student.dateOfBirth)}${detail('Gender', student.gender)}
    ${detail('Guardian', student.guardianName)}${detail('Guardian phone', student.guardianPhone)}${detail('Status', student.status)}${detail('Address', student.address)}
  </div><div class="documents"><h3>Documents</h3><div class="upload-row"><input type="file" id="documentFile"><button class="primary" id="uploadDocument">Upload</button></div><div id="documentList"></div></div>`;
  renderDocuments(student);
  $('uploadDocument').onclick = () => uploadDocument(student.id);
  $('closeDetails').onclick = () => $('detailsDialog').close();
  $('detailsDialog').showModal();
};

function detail(label, value) { return `<div><small>${escapeHtml(label)}</small><strong>${escapeHtml(value || '—')}</strong></div>`; }
function renderDocuments(student) {
  const documents = student.documents || [];
  $('documentList').innerHTML = documents.length ? documents.map(d => `<div class="document-row"><span>⌑ ${escapeHtml(d.name)} · ${formatBytes(d.size)}</span><div><a class="icon-button" title="Download" href="/api/documents/${encodeURIComponent(d.filename)}">↓</a> <button class="icon-button" title="Delete" onclick="deleteDocument('${student.id}','${d.id}')">×</button></div></div>`).join('') : '<div class="empty" style="padding:25px">No documents uploaded</div>';
}

async function uploadDocument(studentId) {
  const file = $('documentFile').files[0];
  if (!file) return toast('Please choose a file');
  const form = new FormData(); form.append('document', file);
  try {
    await api(`/api/students/${studentId}/documents`, { method: 'POST', body: form });
    await load();
    const student = students.find(s => s.id === studentId);
    renderDocuments(student);
    toast('Document uploaded');
  } catch (error) { toast(error.message); }
}

window.deleteDocument = async (studentId, documentId) => {
  if (!confirm('Delete this document?')) return;
  await api(`/api/students/${studentId}/documents/${documentId}`, { method: 'DELETE' });
  await load();
  const student = students.find(s => s.id === studentId);
  renderDocuments(student); toast('Document deleted');
};

function formatBytes(bytes) { if (!bytes) return '0 B'; const units = ['B','KB','MB','GB']; const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1); return `${(bytes / 1024 ** index).toFixed(index ? 1 : 0)} ${units[index]}`; }
function toast(message) { const element = $('toast'); element.textContent = message; element.classList.add('show'); setTimeout(() => element.classList.remove('show'), 2600); }

load().catch(error => toast(error.message));
