let students = [];
let attendanceRecords = [];
const $ = id => document.getElementById(id);
const today = () => {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
};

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
  renderRecent();
  renderStudents();
  renderAttendanceCourses();
  await loadAttendance();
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
  $('attendanceView').hidden = view !== 'attendance';
  $('openAdd').hidden = view === 'attendance';
  if (view === 'dashboard') {
    $('pageEyebrow').textContent = 'Overview';
    $('pageTitle').textContent = 'Student Dashboard';
  } else if (view === 'students') {
    $('pageEyebrow').textContent = 'Directory';
    $('pageTitle').textContent = 'Students';
  } else {
    $('pageEyebrow').textContent = 'Classroom';
    $('pageTitle').textContent = 'Attendance Dashboard';
  }
}

document.querySelectorAll('.nav-item').forEach(button => button.addEventListener('click', () => setView(button.dataset.view)));
$('viewAll').addEventListener('click', () => setView('students'));
$('searchInput').addEventListener('input', renderStudents);
$('statusFilter').addEventListener('change', renderStudents);
$('attendanceDate').value = today();
$('attendanceDate').addEventListener('change', () => loadAttendance().catch(error => toast(error.message)));
$('attendanceCourse').addEventListener('change', renderAttendance);
$('attendanceSearch').addEventListener('input', renderAttendance);
$('markAllPresent').addEventListener('click', markAllPresent);

function renderAttendanceCourses() {
  const select = $('attendanceCourse');
  const selected = select.value;
  const courses = [...new Set(students.filter(student => student.status === 'Active').map(student => student.course).filter(Boolean))].sort();
  select.innerHTML = '<option value="">All courses</option>' + courses.map(course => `<option value="${escapeHtml(course)}">${escapeHtml(course)}</option>`).join('');
  if (courses.includes(selected)) select.value = selected;
}

async function loadAttendance() {
  attendanceRecords = await api(`/api/attendance?date=${encodeURIComponent($('attendanceDate').value)}`);
  renderAttendance();
}

function renderAttendance() {
  const query = $('attendanceSearch').value.toLowerCase().trim();
  const course = $('attendanceCourse').value;
  const filtered = attendanceRecords.filter(record =>
    (!course || record.course === course) &&
    (!query || [record.name, record.rollNumber, record.course].some(value => (value || '').toLowerCase().includes(query)))
  );
  const counts = filtered.reduce((result, record) => {
    if (record.attendanceStatus) result[record.attendanceStatus.toLowerCase()] += 1;
    return result;
  }, { present: 0, absent: 0, late: 0 });
  const marked = counts.present + counts.absent + counts.late;
  const rate = attendanceRecords.length ? Math.round((counts.present + counts.late) / attendanceRecords.length * 100) : 0;
  $('presentStat').textContent = counts.present;
  $('absentStat').textContent = counts.absent;
  $('lateStat').textContent = counts.late;
  $('attendanceRateStat').textContent = `${rate}%`;
  $('attendanceCount').textContent = `${filtered.length} ${filtered.length === 1 ? 'student' : 'students'} · ${marked} marked`;

  if (!filtered.length) {
    $('attendanceTable').innerHTML = '<div class="empty">No active students match this filter.</div>';
    return;
  }
  $('attendanceTable').innerHTML = `<table><thead><tr><th>Student</th><th>Roll Number</th><th>Course</th><th>Year</th><th>Attendance</th></tr></thead><tbody>${filtered.map(record => `
    <tr>
      <td><div class="student-cell"><span class="initials">${escapeHtml(initials(record.name))}</span><div class="student-name"><strong>${escapeHtml(record.name)}</strong><small>${escapeHtml(record.email || 'No email')}</small></div></div></td>
      <td>${escapeHtml(record.rollNumber)}</td><td>${escapeHtml(record.course)}</td><td>${escapeHtml(record.year || '—')}</td>
      <td><select class="attendance-status ${record.attendanceStatus ? `is-${record.attendanceStatus.toLowerCase()}` : ''}" aria-label="Attendance status for ${escapeHtml(record.name)}" onchange="saveAttendance('${record.studentId}', this.value)"><option value="">Not marked</option><option value="Present" ${record.attendanceStatus === 'Present' ? 'selected' : ''}>Present</option><option value="Absent" ${record.attendanceStatus === 'Absent' ? 'selected' : ''}>Absent</option><option value="Late" ${record.attendanceStatus === 'Late' ? 'selected' : ''}>Late</option></select></td>
    </tr>`).join('')}</tbody></table>`;
}

window.saveAttendance = async (studentId, status) => {
  if (!status) return;
  try {
    await api('/api/attendance', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ studentId, date: $('attendanceDate').value, status })
    });
    await loadAttendance();
    toast('Attendance saved');
  } catch (error) {
    toast(error.message);
    await loadAttendance();
  }
};

async function markAllPresent() {
  const course = $('attendanceCourse').value;
  const query = $('attendanceSearch').value.toLowerCase().trim();
  const targets = attendanceRecords.filter(record =>
    (!course || record.course === course) &&
    (!query || [record.name, record.rollNumber, record.course].some(value => (value || '').toLowerCase().includes(query)))
  );
  if (!targets.length) return toast('There are no students to mark');
  try {
    for (const student of targets) {
      await api('/api/attendance', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ studentId: student.studentId, date: $('attendanceDate').value, status: 'Present' })
      });
    }
    await loadAttendance();
    toast(`Marked ${targets.length} students present`);
  } catch (error) {
    toast(error.message);
    await loadAttendance();
  }
}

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
  if (!student || !confirm(`Delete ${student.name}'s record?`)) return;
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
  </div>`;
  $('closeDetails').onclick = () => $('detailsDialog').close();
  $('detailsDialog').showModal();
};

function detail(label, value) { return `<div><small>${escapeHtml(label)}</small><strong>${escapeHtml(value || '—')}</strong></div>`; }
function toast(message) { const element = $('toast'); element.textContent = message; element.classList.add('show'); setTimeout(() => element.classList.remove('show'), 2600); }

load().catch(error => toast(error.message));
