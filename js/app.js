const STORE_KEY = 'certify_db';

function loadDB() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    return raw ? JSON.parse(raw) : getSeedData();
  } catch { return getSeedData(); }
}

function saveDB(db) {
  localStorage.setItem(STORE_KEY, JSON.stringify(db));
}

function getSeedData() {
  return [
    { id: 'COUR-2024-PY-0042', name: 'Alex Johnson', course: 'Python for Everybody', issuer: 'Coursera', date: '2024-03-15', grade: 'Distinction' },
    { id: 'COUR-2024-PY-0099', name: 'Priya Sharma', course: 'Python for Everybody', issuer: 'Coursera', date: '2024-06-01', grade: 'Pass' },
    { id: 'UDM-WEB-2023-7821', name: 'Jordan Lee', course: 'The Complete Web Developer Bootcamp', issuer: 'Udemy', date: '2023-11-20', grade: 'Complete' },
    { id: 'UDM-WEB-2024-1134', name: 'Fatima Al-Amin', course: 'The Complete Web Developer Bootcamp', issuer: 'Udemy', date: '2024-01-08', grade: 'Complete' },
    { id: 'MIT-DS-2024-0301', name: 'Carlos Rivera', course: 'Introduction to Data Science', issuer: 'MIT OpenCourseWare', date: '2024-04-22', grade: 'Pass' },
  ];
}

let db = loadDB();

function switchPage(page) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-tab').forEach(t => t.classList.remove('active'));
  document.getElementById('page-' + page).classList.add('active');
  document.querySelector(`[data-page="${page}"]`).classList.add('active');
  if (page === 'database') renderDatabase();
}

let currentFile = null;

const dropZone = document.getElementById('dropZone');
const fileInput = document.getElementById('fileInput');
const previewWrap = document.getElementById('previewWrap');
const previewImg = document.getElementById('previewImg');
const verifyBtn = document.getElementById('verifyBtn');

dropZone.addEventListener('click', () => fileInput.click());
dropZone.addEventListener('dragover', e => { e.preventDefault(); dropZone.classList.add('drag'); });
dropZone.addEventListener('dragleave', () => dropZone.classList.remove('drag'));
dropZone.addEventListener('drop', e => {
  e.preventDefault();
  dropZone.classList.remove('drag');
  if (e.dataTransfer.files[0]) handleFile(e.dataTransfer.files[0]);
});
fileInput.addEventListener('change', e => { if (e.target.files[0]) handleFile(e.target.files[0]); });

function handleFile(file) {
  if (!file.type.startsWith('image/')) { showToast('Please upload an image file', 'error'); return; }
  currentFile = file;
  const url = URL.createObjectURL(file);
  previewImg.src = url;
  previewWrap.style.display = 'block';
  verifyBtn.disabled = false;
  document.getElementById('resultWrap').style.display = 'none';
  document.getElementById('progressWrap').style.display = 'none';
}

function removeFile() {
  currentFile = null;
  previewWrap.style.display = 'none';
  verifyBtn.disabled = true;
  fileInput.value = '';
  document.getElementById('resultWrap').style.display = 'none';
}

async function runVerification() {
  if (!currentFile) return;
  verifyBtn.disabled = true;
  document.getElementById('resultWrap').style.display = 'none';

  const progressWrap = document.getElementById('progressWrap');
  const progressBar = document.getElementById('progressBar');
  progressWrap.style.display = 'block';

  const steps = document.querySelectorAll('.progress-step');
  function setStep(idx) {
    steps.forEach((s, i) => {
      s.classList.remove('active', 'done');
      if (i < idx) s.classList.add('done');
      if (i === idx) s.classList.add('active');
    });
    progressBar.style.width = ((idx + 1) / steps.length * 100) + '%';
  }

  try {
    setStep(0);
    await delay(300);
    setStep(1);
    const worker = await Tesseract.createWorker('eng');
    setStep(2);
    const { data: { text } } = await worker.recognize(currentFile);
    await worker.terminate();
    setStep(3);
    await delay(400);
    setStep(4);
    await delay(300);
    progressWrap.style.display = 'none';
    showResult(text);
  } catch (err) {
    console.error('OCR Error:', err);
    progressWrap.style.display = 'none';
    showToast('OCR failed — try a clearer image', 'error');
    verifyBtn.disabled = false;
  }
}

function delay(ms) { return new Promise(r => setTimeout(r, ms)); }

function parseText(text) {
  const certIdMatch = text.match(/Certificate\s*ID\s*[:\-]?\s*([A-Z0-9][A-Z0-9\-]+)/i);
  const certId = certIdMatch ? certIdMatch[1].trim() : null;

  const namePatterns = [
    /Name\s*[:\-]\s*([A-Za-z]+(?:\s+[A-Za-z]+){0,3})(?=\s*\n|\s*Roll|\s*Marks|\s*Date|\s*ID|$)/i,
    /(?:certifies?\s+that|awarded\s+to|presented\s+to|issued\s+to)\s*\n+\s*([A-Za-z]+(?:\s+[A-Za-z]+){0,3})/i,
    /(?:certifies?\s+that|awarded\s+to|presented\s+to)\s+([A-Za-z]+(?:\s+[A-Za-z]+){0,3})/i,
  ];
  let name = null;
  for (const p of namePatterns) { const m = text.match(p); if (m) { name = m[1].trim(); break; } }

  const courseKeywords = /\b(Python|Java|JavaScript|Web Development|Data Science|Machine Learning|React|Node|CSS|HTML|SQL|Cloud|AWS|Excel|PowerPoint|Cybersecurity|Networking|Flutter|Android|iOS)\b/i;
  const courseMatch = text.match(courseKeywords);
  let course = courseMatch ? courseMatch[1] : null;

  return { certId, name, course };
}

function showResult(rawText) {
  const { certId, name, course } = parseText(rawText);
  const record = certId ? db.find(r => r.id.toLowerCase() === certId.toLowerCase()) : null;

  const nameMatch = name && record ? record.name.toLowerCase() === name.toLowerCase() : null;
  const isVerified = !!record && nameMatch !== false;

  const wrap = document.getElementById('resultWrap');
  const header = document.getElementById('resultHeader');
  const icon = document.getElementById('resultIcon');
  const status = document.getElementById('resultStatus');
  const sub = document.getElementById('resultSub');
  const badge = document.getElementById('resultBadge');
  const fields = document.getElementById('fieldsContainer');
  const rawBox = document.getElementById('rawBox');

  header.className = 'result-header ' + (isVerified ? 'verified' : 'failed');
  icon.className = 'result-icon ' + (isVerified ? 'verified' : 'failed');
  icon.textContent = isVerified ? '✓' : '✗';
  status.className = 'result-status ' + (isVerified ? 'verified' : 'failed');
  status.textContent = isVerified ? 'Certificate Verified' : 'Certificate Not Found';

  if (isVerified) {
    sub.textContent = `Matched against database record for ${record.name}`;
  } else if (record && nameMatch === false) {
    sub.textContent = 'Certificate ID found but name does not match — possible forgery';
  } else {
    sub.textContent = 'No matching record found in the database';
  }

  badge.className = 'result-badge ' + (isVerified ? 'verified' : 'failed');
  badge.textContent = isVerified ? 'LEGITIMATE' : 'UNVERIFIED';

  fields.innerHTML = '';

  if (record) {
    addField(fields, 'Certificate ID', record.id, 'match');
    addField(fields, 'Name on certificate', name || 'Not detected', nameMatch === false ? 'mismatch' : 'match');
    addField(fields, 'Expected name', record.name, nameMatch === false ? 'mismatch' : 'match');
    addField(fields, 'Course', record.course, 'match');
    addField(fields, 'Issued by', record.issuer, 'match');
    addField(fields, 'Issue date', record.date, 'match');
    addField(fields, 'Grade', record.grade, 'match');
  } else {
    addField(fields, 'Detected ID', certId || 'Not detected', certId ? '' : 'missing');
    addField(fields, 'Detected name', name || 'Not detected', name ? '' : 'missing');
    addField(fields, 'Detected course', course || 'Not detected', course ? '' : 'missing');
    addField(fields, 'Database match', 'No record found', 'mismatch');
  }

  rawBox.textContent = rawText;
  wrap.style.display = 'block';
  verifyBtn.disabled = false;
  wrap.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function addField(container, label, value, cls) {
  const row = document.createElement('div');
  row.className = 'field-row';
  row.innerHTML = `<span class="field-label">${label}</span><span class="field-val ${cls}">${value}</span>`;
  container.appendChild(row);
}

function toggleRaw() {
  const box = document.getElementById('rawBox');
  const btn = document.getElementById('rawToggle');
  const isOpen = box.style.display === 'block';
  box.style.display = isOpen ? 'none' : 'block';
  btn.textContent = isOpen ? '▸ Show extracted text' : '▾ Hide extracted text';
}

function renderDatabase() {
  updateStats();
  const tbody = document.getElementById('certTableBody');
  if (db.length === 0) {
    tbody.innerHTML = `<tr><td colspan="5"><div class="empty-state"><div class="empty-icon">📭</div><p>No certificates yet. Add one below.</p></div></td></tr>`;
    return;
  }
  tbody.innerHTML = db.map(cert => `
    <tr>
      <td>${cert.id}</td>
      <td>${cert.name}</td>
      <td><span class="issuer-badge">${cert.issuer}</span></td>
      <td>${cert.date}</td>
      <td style="display:flex; gap:6px;">
        <button class="delete-btn" onclick="editCert('${cert.id}')" title="Edit" style="color:var(--accent);">✎</button>
        <button class="delete-btn" onclick="deleteCert('${cert.id}')" title="Delete">✕</button>
      </td>
    </tr>
  `).join('');
}

function updateStats() {
  document.getElementById('statTotal').textContent = db.length;
  document.getElementById('statIssuers').textContent = [...new Set(db.map(c => c.issuer))].length;
  document.getElementById('statRecent').textContent = db.filter(c => new Date(c.date) > new Date(Date.now() - 90 * 864e5)).length;
}

function deleteCert(id) {
  db = db.filter(c => c.id !== id);
  saveDB(db);
  renderDatabase();
  showToast('Certificate removed', 'success');
}

function editCert(id) {
  const cert = db.find(c => c.id === id);
  if (!cert) return;
  document.getElementById('editOriginalId').value = cert.id;
  document.getElementById('editId').value = cert.id;
  document.getElementById('editName').value = cert.name;
  document.getElementById('editCourse').value = cert.course;
  document.getElementById('editIssuer').value = cert.issuer;
  document.getElementById('editDate').value = cert.date;
  document.getElementById('editGrade').value = cert.grade;
  document.getElementById('editModal').style.display = 'flex';
}

function closeModal() {
  document.getElementById('editModal').style.display = 'none';
}

function saveEdit() {
  const originalId = document.getElementById('editOriginalId').value;
  const id = document.getElementById('editId').value.trim().toUpperCase();
  const name = document.getElementById('editName').value.trim();
  const course = document.getElementById('editCourse').value.trim();
  const issuer = document.getElementById('editIssuer').value.trim();
  const date = document.getElementById('editDate').value;
  const grade = document.getElementById('editGrade').value.trim() || 'Pass';

  if (!id || !name || !course || !issuer || !date) { showToast('Please fill all required fields', 'error'); return; }

  const idx = db.findIndex(c => c.id === originalId);
  if (idx === -1) return;

  db[idx] = { id, name, course, issuer, date, grade };
  saveDB(db);
  renderDatabase();
  closeModal();
  showToast('Certificate updated', 'success');
}

function addCertificate() {
  const id = document.getElementById('addId').value.trim().toUpperCase();
  const name = document.getElementById('addName').value.trim();
  const course = document.getElementById('addCourse').value.trim();
  const issuer = document.getElementById('addIssuer').value.trim();
  const date = document.getElementById('addDate').value;
  const grade = document.getElementById('addGrade').value.trim() || 'Pass';

  if (!id || !name || !course || !issuer || !date) { showToast('Please fill all required fields', 'error'); return; }
  if (db.find(c => c.id === id)) { showToast('Certificate ID already exists', 'error'); return; }

  db.push({ id, name, course, issuer, date, grade });
  saveDB(db);
  renderDatabase();

  ['addId','addName','addCourse','addIssuer','addDate','addGrade'].forEach(id => document.getElementById(id).value = '');
  showToast('Certificate added successfully', 'success');
}

function generateId() {
  const issuer = document.getElementById('addIssuer').value.trim();
  const prefix = issuer ? issuer.substring(0, 3).toUpperCase() : 'CRT';
  const year = new Date().getFullYear();
  const num = String(Math.floor(Math.random() * 9000) + 1000);
  document.getElementById('addId').value = `${prefix}-${year}-${num}`;
}

function showToast(msg, type = 'success') {
  const existing = document.querySelector('.toast');
  if (existing) existing.remove();
  const t = document.createElement('div');
  t.className = `toast ${type}`;
  t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 3000);
}

renderDatabase();