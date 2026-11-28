const STORAGE_KEY = 'asistente_diario_separado_v1';
const DEFAULT_URGENCIAS = [
  { id: 101, kind: '🚨 Emergencias Generales', name: 'Emergencias 24h', phone: '112' },
  { id: 102, kind: '👮 Policía Local', name: 'Policía Local Alicante (Central)', phone: '965107200' },
  { id: 103, kind: '👮 Policía Local', name: 'Policía Local Emergencias', phone: '092' },
  { id: 104, kind: '🛡️ Policía Nacional', name: 'Policía Nacional Emergencias', phone: '091' },
  { id: 105, kind: '🛡️ Policía Nacional', name: 'Comisaría Alicante Centro', phone: '965148888' },
  { id: 106, kind: '🛡️ Policía Nacional', name: 'Comisaría Alicante Norte', phone: '965185068' },
  { id: 107, kind: '🚒 Bomberos', name: 'Bomberos Alicante', phone: '080' },
  { id: 108, kind: '🚒 Bomberos', name: 'Bomberos Alicante (Central)', phone: '965982222' },
  { id: 109, kind: '🛡️ Guardia Civil', name: 'Guardia Civil Emergencias', phone: '062' },
  { id: 110, kind: '🛡️ Guardia Civil', name: 'Guardia Civil Alicante', phone: '965921100' },
  { id: 111, kind: '🏥 Centro de Salud / Hospital', name: 'Hospital General Dr. Balmis (Alicante)', phone: '965933000' },
  { id: 112, kind: '🏥 Centro de Salud / Hospital', name: 'Hospital Sant Joan d’Alacant', phone: '965169400' },
  { id: 113, kind: '🚑 Emergencias Sanitarias', name: 'Emergencias Sanitarias / Protección Civil', phone: '965928925' }
];

const DEFAULT_AGENDA = [
  { id: 1, title: 'Paseo tranquilo por la mañana', date: '', time: '10:30', place: 'Parque / Paseo', done: false }
];

const DEFAULT_NOTES = [
  { id: 1, text: 'Beber un vaso de agua por la mañana.', color: '#fef08a', done: false }
];

const DEFAULT_MEDS = [
  { id: 1, moment: '🌅 Desayuno', name: 'Pastilla del desayuno', taken: false }
];

const DEFAULT_CONTACTS = [
  { id: 1, name: 'Raúl (Hijo)', phone: '600000000', photo: '' }
];

const memoryStore = {};

let state = {
  fontSize: 'normal',
  selectedColor: '#fef08a',
  agenda: DEFAULT_AGENDA.slice(),
  notes: DEFAULT_NOTES.slice(),
  medsDate: '',
  meds: DEFAULT_MEDS.slice(),
  healthCard: {
    holder: '',
    cip: '',
    center: '',
    pickupDate: '',
    pickupMedications: ''
  },
  contacts: DEFAULT_CONTACTS.slice(),
  urgencias: DEFAULT_URGENCIAS.slice(),
  address: 'Alicante, España',
  lastWeatherText: ''
};

let lastSaveInfo = 'Listo';

function sanitizeTel(phone) {
  return String(phone || '').replace(/[^\d+]/g, '');
}

function getLocalStorageSafe() {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const testKey = '__ad_test__';
      window.localStorage.setItem(testKey, '1');
      window.localStorage.removeItem(testKey);
      return window.localStorage;
    }
  } catch (e) {}
  return null;
}

function loadState() {
  let raw = null;
  const ls = getLocalStorageSafe();
  if (ls) {
    try {
      raw = ls.getItem(STORAGE_KEY);
    } catch (e) {}
  }
  if (!raw && memoryStore[STORAGE_KEY]) {
    raw = memoryStore[STORAGE_KEY];
  }
  if (!raw && typeof window !== 'undefined' && window.name && window.name.indexOf('AD_STATE:') === 0) {
    raw = window.name.slice('AD_STATE:'.length);
  }

  if (raw) {
    try {
      const saved = JSON.parse(raw);
      if (saved && typeof saved === 'object') {
        state = Object.assign({}, state, saved);
        state.healthCard = Object.assign({
          holder: '', cip: '', center: '', pickupDate: '', pickupMedications: ''
        }, saved.healthCard || {});
      }
    } catch (e) {}
  }

  state.agenda = Array.isArray(state.agenda) ? state.agenda : DEFAULT_AGENDA.slice();
  state.notes = Array.isArray(state.notes) ? state.notes : DEFAULT_NOTES.slice();
  state.meds = Array.isArray(state.meds) ? state.meds : DEFAULT_MEDS.slice();
  state.contacts = Array.isArray(state.contacts) ? state.contacts : DEFAULT_CONTACTS.slice();
  state.urgencias = Array.isArray(state.urgencias) ? state.urgencias : DEFAULT_URGENCIAS.slice();

  const todayStr = new Date().toISOString().slice(0, 10);
  if (state.medsDate !== todayStr) {
    state.medsDate = todayStr;
    state.meds = state.meds.map(m => Object.assign({}, m, { taken: false }));
    saveState();
  }
}

function saveState() {
  let serialized = '';
  try {
    serialized = JSON.stringify(state);
  } catch (e) {
    lastSaveInfo = '⚠️ Error al preparar datos';
    return false;
  }
  memoryStore[STORAGE_KEY] = serialized;
  try {
    if (typeof window !== 'undefined') {
      window.name = 'AD_STATE:' + serialized;
    }
  } catch (e) {}

  const ls = getLocalStorageSafe();
  if (ls) {
    try {
      ls.setItem(STORAGE_KEY, serialized);
      const nowTime = new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      lastSaveInfo = '✓ Guardado (' + nowTime + ')';
      updateSaveBadges();
      return true;
    } catch (e) {}
  }
  lastSaveInfo = '✓ Guardado en memoria de sesión (abre en navegador normal para guardar permanente)';
  updateSaveBadges();
  return true;
}

function updateSaveBadges() {
  document.querySelectorAll('[data-save-status]').forEach(el => {
    el.textContent = lastSaveInfo;
  });
}

function updateHeader() {
  const now = new Date();
  const h = now.getHours();
  let moment = '🌙 Buenas noches';
  if (h >= 6 && h < 13) moment = '🌅 Buenos días';
  else if (h >= 13 && h < 20) moment = '☀️ Buenas tardes';
  const badge = document.getElementById('momentBadge');
  const dateEl = document.getElementById('todayDate');
  if (badge) badge.textContent = moment;
  if (dateEl) {
    dateEl.textContent = now.toLocaleDateString('es-ES', {
      weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
    });
  }
}

function applyFontSizeUI() {
  document.body.classList.remove('size-lg', 'size-xl');
  if (state.fontSize === 'lg') document.body.classList.add('size-lg');
  if (state.fontSize === 'xl') document.body.classList.add('size-xl');
  document.querySelectorAll('.size-btn').forEach(b => {
    b.classList.toggle('active', b.getAttribute('data-size') === state.fontSize);
  });
}

function setFontSize(size) {
  state.fontSize = size;
  saveState();
  applyFontSizeUI();
}

function openSosModal() {
  const m = document.getElementById('sosModal');
  if (m) m.classList.add('open');
}
function closeSosModal() {
  const m = document.getElementById('sosModal');
  if (m) m.classList.remove('open');
}

function speakText(text) {
  if (!text) return;
  if ('speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
      window.speechSynthesis.resume();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'es-ES';
      u.rate = 0.92;
      const voices = window.speechSynthesis.getVoices();
      const esVoice = voices.find(v => v.lang && v.lang.toLowerCase().startsWith('es'));
      if (esVoice) u.voice = esVoice;
      window.speechSynthesis.speak(u);
    } catch (e) {}
  }
}

function escapeHtml(str) {
  return String(str === null || str === undefined ? '' : str).replace(/[&<>"']/g, s => ({
    '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
  }[s]));
}

/* AGENDA */
function setAgendaStatus(msg, isError) {
  const el = document.getElementById('agendaSaveStatus');
  if (!el) return;
  el.textContent = msg || '';
  el.style.color = isError ? '#dc2626' : '#15803d';
}

function addAgendaItem() {
  const titleEl = document.getElementById('agendaTitle');
  const dateEl = document.getElementById('agendaDate');
  const timeEl = document.getElementById('agendaTime');
  const placeEl = document.getElementById('agendaPlace');
  if (!titleEl) return;
  const title = titleEl.value.trim();
  if (!title) {
    setAgendaStatus('Escribe qué cita o plan quieres apuntar.', true);
    titleEl.focus();
    return;
  }
  if (!Array.isArray(state.agenda)) state.agenda = [];
  state.agenda.unshift({
    id: Date.now() + Math.floor(Math.random() * 1000),
    title,
    date: dateEl ? dateEl.value : '',
    time: timeEl ? timeEl.value : '',
    place: placeEl ? placeEl.value.trim() : '',
    done: false
  });
  titleEl.value = '';
  if (dateEl) dateEl.value = '';
  if (timeEl) timeEl.value = '';
  if (placeEl) placeEl.value = '';
  saveState();
  renderAgenda();
  setAgendaStatus('✓ Guardado en la agenda: "' + title + '".', false);
}

function toggleAgendaItem(id) {
  state.agenda = (state.agenda || []).map(a => a.id === id ? Object.assign({}, a, { done: !a.done }) : a);
  saveState();
  renderAgenda();
}

function deleteAgendaItem(id) {
  state.agenda = (state.agenda || []).filter(a => a.id !== id);
  saveState();
  renderAgenda();
}

function renderAgenda() {
  const box = document.getElementById('agendaList');
  if (!box) return;
  const list = Array.isArray(state.agenda) ? state.agenda : [];
  if (!list.length) {
    box.innerHTML = '<div class="card-box">No hay eventos o citas en la agenda.</div>';
    return;
  }
  box.innerHTML = list.map(a => {
    const meta = [
      a.date ? '📅 ' + a.date : '',
      a.time ? '⏰ ' + a.time : '',
      a.place ? '📍 ' + a.place : ''
    ].filter(Boolean).join(' · ');
    return `
      <div class="agenda-item ${a.done ? 'done' : ''}">
        <div style="font-weight:900;font-size:calc(20px * var(--scale));">${escapeHtml(a.title)}</div>
        ${meta ? `<div style="color:#374151;font-weight:700;margin-top:4px;">${escapeHtml(meta)}</div>` : ''}
        <div style="display:flex;gap:12px;margin-top:10px;flex-wrap:wrap;">
          <button type="button" class="mini-btn" style="background:${a.done ? '#64748b' : '#15803d'};color:#fff;" onclick="toggleAgendaItem(${a.id})">${a.done ? '↩️ PENDIENTE' : '✅ CUMPLIDA'}</button>
          <button type="button" class="mini-btn" style="background:#dc2626;color:#fff;" onclick="deleteAgendaItem(${a.id})">🗑️ BORRAR</button>
        </div>
      </div>
    `;
  }).join('');
}

/* MEDICACION Y TARJETA */
function renderHealthCard() {
  const summaryEl = document.getElementById('healthCardSummary');
  if (!summaryEl) return;
  const hc = state.healthCard || {};
  const holderEl = document.getElementById('hcHolder');
  const cipEl = document.getElementById('hcCip');
  const centerEl = document.getElementById('hcCenter');
  const dateEl = document.getElementById('hcPickupDate');
  const medsEl = document.getElementById('hcPickupMeds');
  if (holderEl) holderEl.value = hc.holder || '';
  if (cipEl) cipEl.value = hc.cip || '';
  if (centerEl) centerEl.value = hc.center || '';
  if (dateEl) dateEl.value = hc.pickupDate || '';
  if (medsEl) medsEl.value = hc.pickupMedications || '';

  const medsList = (hc.pickupMedications || '')
    .split(/[\n,]+/)
    .map(s => s.trim())
    .filter(Boolean);

  const medsHtml = medsList.length
    ? '<ul style="margin:6px 0 0;padding-left:20px;font-weight:900;">' + medsList.map(m => `<li>${escapeHtml(m)}</li>`).join('') + '</ul>'
    : '<div style="font-weight:700;color:#78350f;">Sin medicación pendiente anotada.</div>';

  summaryEl.innerHTML = `
    <div class="health-field">👤 Titular: ${escapeHtml(hc.holder || 'No indicado')}</div>
    <div class="health-field">🔢 CIP / Tarjeta: ${escapeHtml(hc.cip || 'No indicado')}</div>
    <div class="health-field">🏥 Centro / Farmacia: ${escapeHtml(hc.center || 'No indicado')}</div>
    <div class="pickup-box">
      <div style="font-weight:900;color:#92400e;">🛒 MEDICACIÓN A SACAR${hc.pickupDate ? ' (' + escapeHtml(hc.pickupDate) + ')' : ''}:</div>
      ${medsHtml}
    </div>
  `;
}

function saveHealthCard() {
  state.healthCard = {
    holder: document.getElementById('hcHolder').value.trim(),
    cip: document.getElementById('hcCip').value.trim(),
    center: document.getElementById('hcCenter').value.trim(),
    pickupDate: document.getElementById('hcPickupDate').value,
    pickupMedications: document.getElementById('hcPickupMeds').value.trim()
  };
  saveState();
  renderHealthCard();
}

function speakHealthSummary() {
  const hc = state.healthCard || {};
  const text = `Tarjeta de salud de ${hc.holder || 'el titular'}. Código ${hc.cip || 'no indicado'}. Centro ${hc.center || 'no indicado'}. Medicación a sacar: ${hc.pickupMedications || 'ninguna anotada'}.`;
  speakText(text);
}

function addMed() {
  const moment = document.getElementById('medMoment').value;
  const name = document.getElementById('medName').value.trim();
  if (!name) return;
  state.meds.push({ id: Date.now(), moment, name, taken: false });
  document.getElementById('medName').value = '';
  saveState();
  renderMeds();
}
function toggleMed(id) {
  state.meds = state.meds.map(m => m.id === id ? Object.assign({}, m, { taken: !m.taken }) : m);
  saveState();
  renderMeds();
}
function deleteMed(id) {
  state.meds = state.meds.filter(m => m.id !== id);
  saveState();
  renderMeds();
}
function renderMeds() {
  const box = document.getElementById('medsList');
  if (!box) return;
  if (!state.meds.length) { box.innerHTML = '<p>No hay tomas configuradas.</p>'; return; }
  box.innerHTML = state.meds.map(m => `
    <div class="med-item ${m.taken ? 'taken' : ''}">
      <div>
        <div style="font-size:15px;font-weight:800;color:#4b5563;">${escapeHtml(m.moment)}</div>
        <div style="font-weight:900;font-size:calc(19px * var(--scale));">${escapeHtml(m.name)}</div>
      </div>
      <div style="display:flex;flex-direction:column;gap:6px;">
        <button type="button" class="med-check-btn" style="background:${m.taken ? '#15803d' : '#e5e7eb'};color:${m.taken ? '#fff' : '#111827'};" onclick="toggleMed(${m.id})">
          ${m.taken ? '✅ TOMADA' : '⬜ MARCAR'}
        </button>
        <button type="button" style="border:none;background:transparent;color:#dc2626;font-weight:800;cursor:pointer;" onclick="deleteMed(${m.id})">Quitar</button>
      </div>
    </div>
  `).join('');
}

/* NOTAS */
function selectNoteColor(color, btn) {
  state.selectedColor = color;
  document.querySelectorAll('.color-chip').forEach(c => c.classList.remove('selected'));
  if (btn) btn.classList.add('selected');
  saveState();
}
function addNote() {
  const inp = document.getElementById('noteInput');
  if (!inp) return;
  const txt = inp.value.trim();
  if (!txt) return;
  state.notes.unshift({ id: Date.now(), text: txt, color: state.selectedColor || '#fef08a', done: false });
  inp.value = '';
  saveState();
  renderNotes();
}
function speakNoteById(id) {
  const n = state.notes.find(x => x.id === id);
  if (n) speakText(n.text);
}
function toggleNote(id) {
  state.notes = state.notes.map(x => x.id === id ? Object.assign({}, x, { done: !x.done }) : x);
  saveState();
  renderNotes();
}
function deleteNote(id) {
  state.notes = state.notes.filter(x => x.id !== id);
  saveState();
  renderNotes();
}
function renderNotes() {
  const box = document.getElementById('notesList');
  if (!box) return;
  if (!state.notes.length) { box.innerHTML = '<div class="card-box">No hay notas guardadas.</div>'; return; }
  box.innerHTML = state.notes.map(n => `
    <div class="postit ${n.done ? 'done' : ''}" style="background:${n.color};">
      <p class="postit-text">${escapeHtml(n.text)}</p>
      <div class="postit-actions">
        <button type="button" class="mini-btn" style="background:#1d4ed8;color:#fff;" onclick="speakNoteById(${n.id})">🔊 OÍR</button>
        <button type="button" class="mini-btn" style="background:#15803d;color:#fff;" onclick="toggleNote(${n.id})">${n.done ? '↩️ ABRIR' : '✅ HECHO'}</button>
        <button type="button" class="mini-btn" style="background:#dc2626;color:#fff;" onclick="deleteNote(${n.id})">🗑️ BORRAR</button>
      </div>
    </div>
  `).join('');
}
function startDictation() {
  const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
  const status = document.getElementById('dictateStatus');
  if (!SpeechRec) { if (status) status.textContent = 'El dictado por voz requiere Chrome o Edge con micrófono permitido.'; return; }
  const rec = new SpeechRec();
  rec.lang = 'es-ES';
  if (status) status.textContent = '🎙️ Escuchando... habla ahora.';
  rec.onresult = (e) => {
    const inp = document.getElementById('noteInput');
    if (inp) inp.value = (inp.value ? inp.value + ' ' : '') + e.results[0][0].transcript;
    if (status) status.textContent = '✅ Texto dictado. Pulsa GUARDAR NOTA.';
  };
  rec.onerror = () => { if (status) status.textContent = 'Revisa el permiso del micrófono.'; };
  rec.start();
}

/* CONTACTOS / SECCION TELEFONO */
function sanitizePhoneForTel(phone) {
  return String(phone || '').replace(/[^\d+]/g, '');
}

function setContactStatus(msg, isError) {
  const el = document.getElementById('contactSaveStatus');
  if (!el) return;
  el.textContent = msg || '';
  el.style.color = isError ? '#dc2626' : '#15803d';
}

function applyPickedContactToForm(pickedName, pickedTel) {
  const nameEl = document.getElementById('contactName');
  const phoneEl = document.getElementById('contactPhone');
  const cleanName = String(pickedName || '').trim();
  const cleanTel = String(pickedTel || '').trim();
  if (nameEl && cleanName) nameEl.value = cleanName;
  if (phoneEl && cleanTel) phoneEl.value = cleanTel;
}

function savePickedOrTypedContact(name, phone, photoData) {
  if (!Array.isArray(state.contacts)) state.contacts = [];
  const newContact = {
    id: Date.now() + Math.floor(Math.random() * 10000),
    name: String(name).trim(),
    phone: String(phone).trim(),
    photo: photoData || ''
  };
  state.contacts.unshift(newContact);
  saveState();
  renderContacts();
  return newContact;
}

function pickFromPhoneContacts() {
  const hasPickerApi = !!(navigator.contacts && typeof navigator.contacts.select === 'function');
  const vcfInput = document.getElementById('contactVcfInput');

  if (hasPickerApi) {
    setContactStatus('Abriendo agenda del móvil...', false);
    navigator.contacts.select(['name', 'tel'], { multiple: false })
      .then(results => {
        if (!results || !results.length) {
          setContactStatus('No se eligió ningún contacto de la agenda.', false);
          return;
        }
        const item = results[0];
        const pickedName = Array.isArray(item.name) ? (item.name[0] || '') : (item.name || '');
        const pickedTel = Array.isArray(item.tel) ? (item.tel[0] || '') : (item.tel || '');
        applyPickedContactToForm(pickedName, pickedTel);

        if (pickedName || pickedTel) {
          const finalName = String(pickedName || 'Contacto').trim();
          const finalTel = String(pickedTel || '').trim();
          if (finalTel) {
            savePickedOrTypedContact(finalName, finalTel, '');
            const nameEl = document.getElementById('contactName');
            const phoneEl = document.getElementById('contactPhone');
            if (nameEl) nameEl.value = '';
            if (phoneEl) phoneEl.value = '';
            setContactStatus('✓ Contacto "' + finalName + '" elegido de la agenda y guardado.', false);
          } else {
            setContactStatus('✓ Nombre cargado. Escribe o revisa el teléfono y pulsa GUARDAR CONTACTO.', false);
          }
        } else {
          setContactStatus('El contacto elegido no traía nombre ni teléfono.', true);
        }
      })
      .catch(() => {
        if (vcfInput) {
          setContactStatus('El navegador no abrió el selector directo; elige un archivo de contacto (.vcf) o escríbelo abajo.', true);
          vcfInput.click();
        } else {
          setContactStatus('Este navegador no permite abrir la agenda directamente; escribe nombre y teléfono abajo.', true);
        }
      });
  } else {
    if (vcfInput) {
      setContactStatus('Este navegador no abre la agenda en directo: puedes seleccionar una tarjeta/archivo de contacto (.vcf) o escribirlo abajo.', true);
      vcfInput.click();
    } else {
      setContactStatus('Escribe nombre y teléfono abajo y pulsa GUARDAR CONTACTO.', true);
    }
  }
}

function importContactVcf(event) {
  const file = event && event.target && event.target.files ? event.target.files[0] : null;
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (ev) => {
    const raw = String(ev.target.result || '');
    ciguradas.</p>'; return; }
  box.innerHTML = state.meds.map(m => `
    <div class="med-item ${m.taken ? 'taken' : ''}">
      <div>
        <div style="font-size:15px;font-weight:800;color:#4b5563;">${escapeHtml(m.moment)}</div>
        <div style="font-weight:900;font-size:calc(19px * var(--scale));">${escapeHtml(m.name)}</div>
      </div>
      <div style="display:flex;flex-direction:column;gap:6px;">
        <button type="button" class="med-check-btn" style="background:${m.taken ? '#15803d' : '#e5e7eb'};color:${m.taken ? '#fff' : '#111827'};" onclick="toggleMed(${m.id})">
          ${m.taken ? '✅ TOMADA' : '⬜ MARCAR'}
        </button>
        <button type="button" style="border:none;background:transparent;color:#dc2626;font-weight:800;cursor:pointer;" onclick="deleteMed(${m.id})">Quitar</button>
      </div>
    </div>
  `).join('');
}

/* NOTAS */
function selectNoteColor(color, btn) {
  state.selectedColor = color;
  document.querySelectorAll('.color-chip').forEach(c => c.classList.remove('selected'));
  btn.classList.add('selected');
  saveState();
}
function addNote() {
  const inp = document.getElementById('noteInput');
  const txt = inp.value.trim();
  if (!txt) return;
  state.notes.unshift({ id: Date.now(), text: txt, color: state.selectedColor || '#fef08a', done: false });
  inp.value = '';
  saveState();
  renderNotes();
}
function speakNoteById(id) {
  const n = state.notes.find(x => x.id === id);
  if (n) speakText(n.text);
}
function toggleNote(id) {
  state.notes = state.notes.map(x => x.id === id ? { ...x, done: !x.done } : x);
  saveState();
  renderNotes();
}
function deleteNote(id) {
  state.notes = state.notes.filter(x => x.id !== id);
  saveState();
  renderNotes();
}
function renderNotes() {
  const box = document.getElementById('notesList');
  if (!box) return;
  if (!state.notes.length) { box.innerHTML = '<div class="card-box">No hay notas guardadas.</div>'; return; }
  box.innerHTML = state.notes.map(n => `
    <div class="postit ${n.done ? 'done' : ''}" style="background:${n.color};">
      <p class="postit-text">${escapeHtml(n.text)}</p>
      <div class="postit-actions">
        <button type="button" class="mini-btn" style="background:#1d4ed8;color:#fff;" onclick="speakNoteById(${n.id})">🔊 OÍR</button>
        <button type="button" class="mini-btn" style="background:#15803d;color:#fff;" onclick="toggleNote(${n.id})">${n.done ? '↩️ ABRIR' : '✅ HECHO'}</button>
        <button type="button" class="mini-btn" style="background:#dc2626;color:#fff;" onclick="deleteNote(${n.id})">🗑️ BORRAR</button>
      </div>
    </div>
  `).join('');
}
function startDictation() {
  const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
  const status = document.getElementById('dictateStatus');
  if (!SpeechRec) { status.textContent = 'El dictado por voz requiere Chrome o Edge con micrófono permitido.'; return; }
  const rec = new SpeechRec();
  rec.lang = 'es-ES';
  status.textContent = '🎙️ Escuchando... habla ahora.';
  rec.onresult = (e) => {
    const inp = document.getElementById('noteInput');
    inp.value = (inp.value ? inp.value + ' ' : '') + e.results[0][0].transcript;
    status.textContent = '✅ Texto dictado. Pulsa GUARDAR NOTA.';
  };
  rec.onerror = () => { status.textContent = 'Revisa el permiso del micrófono.'; };
  rec.start();
}

/* CONTACTOS / SECCION TELEFONO */
function sanitizePhoneForTel(phone) {
  return String(phone || '').replace(/[^\d+]/g, '');
}

function setContactStatus(msg, isError) {
  const el = document.getElementById('contactSaveStatus');
  if (!el) return;
  el.textContent = msg || '';
  el.style.color = isError ? '#dc2626' : '#15803d';
}

function pickFromPhoneContacts() {
  const canUsePicker = !!(navigator.contacts && typeof navigator.contacts.select === 'function');
  if (canUsePicker) {
    setContactStatus('Abriendo agenda del móvil...', false);
    navigator.contacts.select(['name', 'tel'], { multiple: false })
      .then(results => {
        if (!results || !results.length) {
          setContactStatus('No se seleccionó ningún contacto.', false);
          return;
        }
        const item = results[0];
        const pickedName = Array.isArray(item.name) ? (item.name[0] || '') : (item.name || '');
        const pickedTel = Array.isArray(item.tel) ? (item.tel[0] || '') : (item.tel || '');
        const nameEl = document.getElementById('contactName');
        const phoneEl = document.getElementById('contactPhone');
        if (nameEl && pickedName) nameEl.value = String(pickedName).trim();
        if (phoneEl && pickedTel) phoneEl.value = String(pickedTel).trim();
        setContactStatus('✓ Datos cargados desde la agenda. Pulsa GUARDAR CONTACTO.', false);
      })
      .catch(() => {
        const vcfInput = document.getElementById('contactVcfInput');
        if (vcfInput) vcfInput.click();
        else setContactStatus('El navegador bloqueó el selector; usa el botón de tarjeta/archivo .vcf o escribe el número.', true);
      });
  } else {
    const vcfInput = document.getElementById('contactVcfInput');
    if (vcfInput) vcfInput.click();
    else setContactStatus('Este navegador no abre la agenda directamente; escribe nombre y teléfono o importa un .vcf.', true);
  }
}

function importContactVcf(event) {
  const file = event && event.target && event.target.files ? event.target.files[0] : null;
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (ev) => {
    const raw = String(ev.target.result || '');
    const lines = raw.split(/\r?\n/);
    let foundName = '';
    let foundTel = '';
    for (const line of lines) {
      if (!foundName && /^FN[;:]/.test(line)) {
        foundName = line.replace(/^FN[^:]*:/i, '').trim();
      }
      if (!foundTel && /^TEL[;:]/.test(line)) {
        foundTel = line.replace(/^TEL[^:]*:/i, '').trim();
      }
    }
    if (foundName) {
      const nameEl = document.getElementById('contactName');
      if (nameEl) nameEl.value = foundName;
    }
    if (foundTel) {
      const phoneEl = document.getElementById('contactPhone');
      if (phoneEl) phoneEl.value = foundTel;
    }
    if (foundName || foundTel) {
      setContactStatus('✓ Contacto importado. Pulsa GUARDAR CONTACTO para dejarlo fijo.', false);
    } else {
      setContactStatus('No se encontró nombre o teléfono en el archivo.', true);
    }
    event.target.value = '';
  };
  reader.readAsText(file);
}

function addContact() {
  const nameEl = document.getElementById('contactName');
  const phoneEl = document.getElementById('contactPhone');
  const fileInput = document.getElementById('contactPhoto');
  if (!nameEl || !phoneEl) return;
  const name = nameEl.value.trim();
  const phone = phoneEl.value.trim();
  if (!name) {
    setContactStatus('Escribe un nombre para guardar el contacto.', true);
    nameEl.focus();
    return;
  }
  if (!phone) {
    setContactStatus('Escribe o elige un número de teléfono.', true);
    phoneEl.focus();
    return;
  }
  if (!Array.isArray(state.contacts)) state.contacts = [];

  const commitContact = (photoData) => {
    state.contacts.push({
      id: Date.now() + Math.floor(Math.random() * 1000),
      name,
      phone,
      photo: photoData || ''
    });
    nameEl.value = '';
    phoneEl.value = '';
    if (fileInput) fileInput.value = '';
    saveState();
    renderContacts();
    setContactStatus('✓ Contacto "' + name + '" guardado.', false);
  };

  if (fileInput && fileInput.files && fileInput.files[0]) {
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = 160; canvas.height = 160;
        canvas.getContext('2d').drawImage(img, 0, 0, 160, 160);
        commitContact(canvas.toDataURL('image/jpeg', 0.75));
      };
      img.onerror = () => commitContact('');
      img.src = ev.target.result;
    };
    reader.onerror = () => commitContact('');
    reader.readAsDataURL(fileInput.files[0]);
  } else {
    commitContact('');
  }
}

function deleteContact(id) {
  state.contacts = (state.contacts || []).filter(c => c.id !== id);
  saveState();
  renderContacts();
}

function renderContacts() {
  const box = document.getElementById('contactsList');
  if (!box) return;
  const list = Array.isArray(state.contacts) ? state.contacts : [];
  if (!list.length) {
    box.innerHTML = '<div class="card-box" style="text-align:center;font-weight:700;color:#4b5563;">Aún no hay teléfonos guardados. Añade uno abajo o elígelo de tu agenda.</div>';
    return;
  }
  box.innerHTML = list.map(c => {
    const safeName = escapeHtml(c.name || 'Contacto');
    const safePhone = escapeHtml(c.phone || '');
    const telHref = 'tel:' + sanitizePhoneForTel(c.phone || '');
    const avatar = c.photo
      ? `<img src="${c.photo}" alt="${safeName}" class="contact-avatar">`
      : `<div class="contact-avatar">${escapeHtml((c.name || 'C').slice(0,2).toUpperCase())}</div>`;
    return `
      <div class="contact-card">
        ${avatar}
        <div style="flex:1;">
          <div style="font-weight:900;font-size:calc(20px * var(--scale));">${safeName}</div>
          <div style="color:#4b5563;font-weight:800;">${safePhone}</div>
          <a class="call-link" href="${telHref}">📞 LLAMAR AHORA</a>
          <button type="button" style="margin-top:8px;border:none;background:transparent;color:#dc2626;font-weight:800;cursor:pointer;" onclick="deleteContact(${c.id})">Eliminar contacto</button>
        </div>
      </div>
    `;
  }).join('');
}

/* URGENCIAS (EDITABLES DIRECTAMENTE + ORIGEN ALICANTE) */
function addUrg() {
  const kind = document.getElementById('urgKind').value;
  const name = document.getElementById('urgName').value.trim();
  const phone = document.getElementById('urgPhone').value.trim();
  if (!phone) return;
  state.urgencias.push({ id: Date.now(), kind, name: name || kind, phone });
  document.getElementById('urgName').value = '';
  dociguradas.</p>'; return; }
  box.innerHTML = state.meds.map(m => `
    <div class="med-item ${m.taken ? 'taken' : ''}">
      <div>
        <div style="font-size:15px;font-weight:800;color:#4b5563;">${escapeHtml(m.moment)}</div>
        <div style="font-weight:900;font-size:calc(19px * var(--scale));">${escapeHtml(m.name)}</div>
      </div>
      <div style="display:flex;flex-direction:column;gap:6px;">
        <button type="button" class="med-check-btn" style="background:${m.taken ? '#15803d' : '#e5e7eb'};color:${m.taken ? '#fff' : '#111827'};" onclick="toggleMed(${m.id})">
          ${m.taken ? '✅ TOMADA' : '⬜ MARCAR'}
        </button>
        <button type="button" style="border:none;background:transparent;color:#dc2626;font-weight:800;cursor:pointer;" onclick="deleteMed(${m.id})">Quitar</button>
      </div>
    </div>
  `).join('');
}

/* NOTAS */
function selectNoteColor(color, btn) {
  state.selectedColor = color;
  document.querySelectorAll('.color-chip').forEach(c => c.classList.remove('selected'));
  btn.classList.add('selected');
  saveState();
}
function addNote() {
  const inp = document.getElementById('noteInput');
  const txt = inp.value.trim();
  if (!txt) return;
  state.notes.unshift({ id: Date.now(), text: txt, color: state.selectedColor || '#fef08a', done: false });
  inp.value = '';
  saveState();
  renderNotes();
}
function speakNoteById(id) {
  const n = state.notes.find(x => x.id === id);
  if (n) speakText(n.text);
}
function toggleNote(id) {
  state.notes = state.notes.map(x => x.id === id ? { ...x, done: !x.done } : x);
  saveState();
  renderNotes();
}
function deleteNote(id) {
  state.notes = state.notes.filter(x => x.id !== id);
  saveState();
  renderNotes();
}
function renderNotes() {
  const box = document.getElementById('notesList');
  if (!box) return;
  if (!state.notes.length) { box.innerHTML = '<div class="card-box">No hay notas guardadas.</div>'; return; }
  box.innerHTML = state.notes.map(n => `
    <div class="postit ${n.done ? 'done' : ''}" style="background:${n.color};">
      <p class="postit-text">${escapeHtml(n.text)}</p>
      <div class="postit-actions">
        <button type="button" class="mini-btn" style="background:#1d4ed8;color:#fff;" onclick="speakNoteById(${n.id})">🔊 OÍR</button>
        <button type="button" class="mini-btn" style="background:#15803d;color:#fff;" onclick="toggleNote(${n.id})">${n.done ? '↩️ ABRIR' : '✅ HECHO'}</button>
        <button type="button" class="mini-btn" style="background:#dc2626;color:#fff;" onclick="deleteNote(${n.id})">🗑️ BORRAR</button>
      </div>
    </div>
  `).join('');
}
function startDictation() {
  const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
  const status = document.getElementById('dictateStatus');
  if (!SpeechRec) { status.textContent = 'El dictado por voz requiere Chrome o Edge con micrófono permitido.'; return; }
  const rec = new SpeechRec();
  rec.lang = 'es-ES';
  status.textContent = '🎙️ Escuchando... habla ahora.';
  rec.onresult = (e) => {
    const inp = document.getElementById('noteInput');
    inp.value = (inp.value ? inp.value + ' ' : '') + e.results[0][0].transcript;
    status.textContent = '✅ Texto dictado. Pulsa GUARDAR NOTA.';
  };
  rec.onerror = () => { status.textContent = 'Revisa el permiso del micrófono.'; };
  rec.start();
}

/* CONTACTOS */
function addContact() {
  const name = document.getElementById('contactName').value.trim();
  const phone = document.getElementById('contactPhone').value.trim();
  const fileInput = document.getElementById('contactPhoto');
  if (!name || !phone) return;
  const finishSave = (photoData) => {
    state.contacts.push({ id: Date.now(), name, phone, photo: photoData || '' });
    document.getElementById('contactName').value = '';
    document.getElementById('contactPhone').value = '';
    fileInput.value = '';
    saveState();
    renderContacts();
  };
  if (fileInput.files && fileInput.files[0]) {
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = 160; canvas.height = 160;
        canvas.getContext('2d').drawImage(img, 0, 0, 160, 160);
        finishSave(canvas.toDataURL('image/jpeg', 0.75));
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(fileInput.files[0]);
  } else finishSave('');
}
function deleteContact(id) {
  state.contacts = state.contacts.filter(c => c.id !== id);
  saveState();
  renderContacts();
}
function renderContacts() {
  const box = document.getElementById('contactsList');
  if (!box) return;
  box.innerHTML = state.contacts.map(c => {
    const avatar = c.photo
      ? `<img src="${c.photo}" alt="${escapeHtml(c.name)}" class="contact-avatar">`
      : `<div class="contact-avatar">${escapeHtml(c.name.slice(0,2).toUpperCase())}</div>`;
    return `
      <div class="contact-card">
        ${avatar}
        <div style="flex:1;">
          <div style="font-weight:900;font-size:calc(20px * var(--scale));">${escapeHtml(c.name)}</div>
          <div style="color:#4b5563;font-weight:700;">${escapeHtml(c.phone)}</div>
          <a class="call-link" href="tel:${encodeURIComponent(c.phone)}">📞 LLAMAR AHORA</a>
          <button type="button" style="margin-top:8px;border:none;background:transparent;color:#dc2626;font-weight:800;cursor:pointer;" onclick="deleteContact(${c.id})">Eliminar contacto</button>
        </div>
      </div>
    `;
  }).join('');
}

/* URGENCIAS (EDITABLES DIRECTAMENTE + ORIGEN ALICANTE) */
function addUrg() {
  const kind = document.getElementById('urgKind').value;
  const name = document.getElementById('urgName').value.trim();
  const phone = document.getElementById('urgPhone').value.trim();
  if (!phone) return;
  state.urgencias.push({ id: Date.now(), kind, name: name || kind, phone });
  document.getElementById('urgName').value = '';
  document.getElementById('urgPhone').value = '';
  saveState();
  renderUrg();
}
function updateUrgDirect(id, field, value, refreshVisuals) {
  const cleanVal = field === 'phone' ? value.trim() : value;
  state.urgencias = state.urgencias.map(u => {
    if (u.id !== id) return u;
    const updated = { ...u, [field]: cleanVal };
    if (field === 'name' && !cleanVal.trim()) {
      updated.name = updated.kind;
    }
    return updated;
  });
  saveState();
  const statusEl = document.getElementById('urgStatus-' + id);
  if (statusEl) {
    statusEl.textContent = '✓ Guardado automáticamente';
    clearTimeout(statusEl._t);
    statusEl._t = setTimeout(() => { statusEl.textContent = ''; }, 1600);
  }
  if (refreshVisuals) {
    renderUrg();
  } else {
    const item = state.urgencias.find(x => x.id === id);
    const linkEl = document.getElementById('urgCallLink-' + id);
    if (item && linkEl) {
      const displayPhone = item.phone || '—';
      linkEl.href = 'tel:' + encodeURIComponent(item.phone || '');
      linkEl.textContent = '📞 LLAMAR AL ' + displayPhone;
    }
  }
}
function resetDefaultUrg() {
  state.urgencias = DEFAULT_URGENCIAS.slice();
  saveState();
  renderUrg();
}
function clearAllUrg() {
  state.urgencias = [];
  saveState();
  renderUrg();
}
function deleteUrg(id) {
  state.urgencias = state.urgencias.filter(u => u.id !== id);
  saveState();
  renderUrg();
}
function renderUrg() {
  const box = document.getElementById('urgList');
  if (!box) return;
  if (!state.urgencias.length) {
    box.innerHTML = '<div class="card-box" style="text-align:center;font-weight:700;color:#4b5563;">No hay teléfonos en la lista. Añade uno abajo o pulsa restaurar los de Alicante.</div>';
    return;
  }
  const kinds = [
    '🚨 Emergencias Generales',
    '🏥 Centro de Salud / Hospital',
    '🚑 Emergencias Sanitarias',
    '🚒 Bomberos',
    '👮 Policía Local',
    '🛡️ Policía Nacional',
    '🛡️ Guardia Civil',
    '📞 Otro servicio'
  ];
  box.innerHTML = state.urgencias.map(u => {
    const picto = (u.kind || '📞').split(' ')[0];
    const opts = kinds.map(k =>
      `<option value="${escapeHtml(k)}" ${k === u.kind ? 'selected' : ''}>${escapeHtml(k)}</option>`
    ).join('');
    return `
      <div class="urg-card">
        <div class="urg-picto">${escapeHtml(picto)}</div>
        <div style="flex:1;">
          <select aria-label="Tipo de servicio" class="urg-inline-input urg-inline-kind" onchange="updateUrgDirect(${u.id}, 'kind', this.value, true)">
            ${opts}
          </select>
          <input aria-label="Nombre del servicio" class="urg-inline-input urg-inline-title" type="text" value="${escapeHtml(u.name)}" placeholder="Nombre del servicio" onchange="updateUrgDirect(${u.id}, 'name', this.value, false)">
          <input aria-label="Número de teléfono" class="urg-inline-input urg-inline-phone" type="tel" value="${escapeHtml(u.phone)}" placeholder="Número de teléfono" oninput="updateUrgDirect(${u.id}, 'phone', this.value, false)">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;min-height:18px;">
            <span id="urgStatus-${u.id}" class="urg-saved-tag"></span>
            <button type="button" style="border:none;background:transparent;color:#dc2626;font-weight:800;cursor:pointer;padding:0;" onclick="deleteUrg(${u.id})">Quitar</button>
          </div>
          <a id="urgCallLink-${u.id}" class="call-link" style="background:#dc2626;" href="tel:${encodeURIComponent(u.phone)}">📞 LLAMAR AL ${escapeHtml(u.phone || '—')}</a>
        </div>
      </div>
    `;
  }).join('');
}

/* TIEMPO */
function weatherDesc(code) {
  if (code === 0) return '☀️ Despejado y con sol';
  if (code <= 3) return '⛅ Algo nublado';
  if (code <= 48) return '🌫️ Niebla';
  if (code <= 67) return '🌧️ Lluvia';
  if (code <= 77) return '❄️ Nieve';
  if (code <= 82) return '🌦️ Chubascos';
  return '⛈️ Tormenta';
}
function clothingTip(temp, code) {
  if (code >= 51 && code <= 82) return 'Lleva paraguas o chubasquero.';
  if (temp < 13) return 'Hace fresco: ponte abrigo o chaqueta gruesa.';
  if (temp < 21) return 'Temperatura suave: una chaqueta ligera viene bien.';
  return 'Hace calor: ropa fresca y lleva agua.';
}
function loadWeather() {
  const box = document.getElementById('weatherDisplay');
  if (!box) return;
  box.textContent = 'Buscando el tiempo en tu ubicación...';
  const fetchCoords = (lat, lon, label) => {
    fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true`)
      .then(r => r.json())
      .then(data => {
        const cw = data.current_weather;
        const desc = weatherDesc(cw.weathercode);
        const tip = clothingTip(cw.temperature, cw.weathercode);
        state.lastWeatherText = `${label}: ${Math.round(cw.temperature)} °C. ${desc}. ${tip}`;
        saveState();
        box.innerHTML = `<div style="font-size:calc(32px * var(--scale));margin-bottom:6px;">${Math.round(cw.temperature)} °C</div><div>${desc}</div><div style="margin-top:10px;color:#0369a1;">${tip}</div>`;
      })
      .catch(() => { box.textContent = 'No se pudo cargar el tiempo ahora mismo.'; });
  };
  if ('geolocation' in navigator) {
    navigator.geolocation.getCurrentPosition(
      pos => fetchCoords(pos.coords.latitude, pos.coords.longitude, 'En tu zona'),
      () => fetchCoords(38.3452, -0.4810, 'Alicante'),
      { timeout: 6000 }
    );
  } else fetchCoords(38.3452, -0.4810, 'Alicante');
}
function speakWeather() { speakText(state.lastWeatherText || 'Pulsa actualizar el tiempo para consultarlo.'); }

/* JUEGOS: TABLAS + MEMORIA + CALCULO RAPIDO SIN PRISAS */
let currentTable = 2, tableMode = 'view', quizFactor = 3, showQuizHint = false, showQuizResult = false, userQuizValue = '', userQuizFeedback = '';
function renderTableButtons() {
  const el = document.getElementById('tableButtons');
  if (!el) return;
  let html = '';
  for (let i = 1; i <= 10; i++) {
    html += `<button type="button" class="num-btn ${i === currentTable ? 'active' : ''}" onclick="selectTable(${i})">${i}</button>`;
  }
  el.innerHTML = html;
}
function selectTable(n) {
  currentTable = n; showQuizHint = false; showQuizResult = false; userQuizValue = ''; userQuizFeedback = '';
  renderTableButtons(); renderTableContent();
}
function setTableMode(mode) {
  tableMode = mode;
  const vBtn = document.getElementById('modeViewBtn');
  const qBtn = document.getElementById('modeQuizBtn');
  if (vBtn) vBtn.className = 'action-btn ' + (mode === 'view' ? 'btn-blue' : 'btn-gray');
  if (qBtn) qBtn.className = 'action-btn ' + (mode === 'quiz' ? 'btn-blue' : 'btn-gray');
  renderTableContent();
}
function nextQuiz() {
  quizFactor = Math.floor(Math.random() * 10) + 1;
  showQuizHint = false; showQuizResult = false; userQuizValue = ''; userQuizFeedback = '';
  renderTableContent();
}
function checkUserAnswer() {
  const inp = document.getElementById('quizUserInput');
  if (!inp) return;
  userQuizValue = inp.value.trim();
  if (!userQuizValue) return;
  const num = parseInt(userQuizValue, 10);
  const correct = currentTable * quizFactor;
  userQuizFeedback = (num === correct)
    ? `<div style="background:#dcfce7;border:2px solid #16a34a;padding:14px;border-radius:12px;font-size:calc(22px * var(--scale));font-weight:900;color:#14532d;margin-bottom:12px;">✅ ¡Muy bien! ${currentTable} × ${quizFactor} = ${correct}</div>`
    : `<div style="background:#fef9c3;border:2px solid #eab308;padding:14px;border-radius:12px;font-size:calc(20px * var(--scale));font-weight:800;color:#713f12;margin-bottom:12px;">Casi, pusiste ${num}. Puedes probar otro número o mirar la pista sin prisas.</div>`;
  renderTableContent();
}
function renderTableContent() {
  const box = document.getElementById('tableContent');
  if (!box) return;
  if (tableMode === 'view') {
    let rows = `<p style="font-weight:700;color:#4b5563;">Toca una línea para marcarla en amarillo:</p>`;
    for (let i = 1; i <= 10; i++) {
      rows += `<div class="table-row" onclick="this.classList.toggle('highlight')"><span>${currentTable} × ${i}</span><span>= ${currentTable * i}</span></div>`;
    }
    box.innerHTML = rows;
  } else {
    const sumParts = Array(quizFactor).fill(currentTable).join(' + ');
    box.innerHTML = `
      <div style="text-align:center;padding:18px;background:#faf5ff;border-radius:16px;border:2px solid #d8b4fe;">
        <div style="font-size:calc(34px * var(--scale));font-weight:900;margin-bottom:12px;">${currentTable} × ${quizFactor} =</div>
        <div class="quiz-answer-row">
          <input id="quizUserInput" class="quiz-answer-input" type="number" inputmode="numeric" placeholder="?" value="${escapeHtml(userQuizValue)}" onkeydown="if(event.key==='Enter')checkUserAnswer()">
          <button type="button" class="quiz-check-btn" onclick="checkUserAnswer()">COMPROBAR</button>
        </div>
        ${userQuizFeedback}
        ${showQuizHint ? `<div style="background:#fef9c3;padding:12px;border-radius:12px;font-weight:800;margin-bottom:10px;">💡 Pista: sumar ${quizFactor} veces el ${currentTable}<br>(${sumParts})</div>` : ''}
        ${showQuizResult ? `<div style="background:#dcfce7;padding:14px;border-radius:12px;font-size:calc(28px * var(--scale));font-weight:900;color:#14532d;margin-bottom:10px;">Resultado: ${currentTable * quizFactor}</div>` : ''}
        <button type="button" class="action-btn btn-amber" onclick="showQuizHint=true;renderTableContent()">💡 VER PISTA</button>
        <button type="button" class="action-btn btn-green" onclick="showQuizResult=true;renderTableContent()">👁️ VER RESULTADO</button>
        <button type="button" class="action-btn btn-blue" onclick="nextQuiz()">➡️ OTRA CUENTA</button>
      </div>
    `;
  }
}

const pairsData = [
  { icon: '☕', name: 'Café' },
  { icon: '🍞', name: 'Pan' },
  { icon: '🌳', name: 'Árbol' },
  { icon: '🌞', name: 'Sol' },
  { icon: '🎵', name: 'Música' },
  { icon: '🔑', name: 'Llave' }
];
let deck = [], flipped = [], lockBoard = false;
function initMemoryGame() {
  const grid = document.getElementById('memGrid');
  if (!grid) return;
  const items = [];
  pairsData.forEach((p, idx) => {
    items.push({ uid: idx + '-a', pairId: idx, icon: p.icon, name: p.name, open: false, matched: false });
    items.push({ uid: idx + '-b', pairId: idx, icon: p.icon, name: p.name, open: false, matched: false });
  });
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  deck = items; flipped = []; lockBoard = false;
  renderMemoryBoard();
}
function flipMemCard(index) {
  if (lockBoard) return;
  const c = deck[index];
  if (!c || c.open || c.matched) return;
  c.open = true;
  flipped.push(index);
  renderMemoryBoard();
  if (flipped.length === 2) {
    const [i1, i2] = flipped;
    if (deck[i1].pairId === deck[i2].pairId) {
      deck[i1].matched = true;
      deck[i2].matched = true;
      flipped = [];
      renderMemoryBoard();
    } else {
      lockBoard = true;
      setTimeout(() => {
        deck[i1].open = false;
        deck[i2].open = false;
        flipped = [];
        lockBoard = false;
        renderMemoryBoard();
      }, 900);
    }
  }
}
function renderMemoryBoard() {
  const statusEl = document.getElementById('memStatus');
  const gridEl = document.getElementById('memGrid');
  if (!statusEl || !gridEl) return;
  const matchedCount = deck.filter(d => d.matched).length / 2;
  statusEl.textContent = matchedCount === pairsData.length
    ? '🎉 ¡Has encontrado todas las parejas!'
    : `Parejas encontradas: ${matchedCount} / ${pairsData.length}`;
  gridEl.innerHTML = deck.map((c, idx) => {
    const show = c.open || c.matched;
    return `
      <button type="button" class="mem-card ${show ? 'revealed' : ''} ${c.matched ? 'matched' : ''}" onclick="flipMemCard(${idx})">
        <span>${show ? c.icon : '❓'}</span>
        <span class="mem-label">${show ? escapeHtml(c.name) : 'Tocar'}</span>
      </button>
    `;
  }).join('');
}

let gA = 2, gB = 4, gOptions = [], gFeedback = '', gScore = 0;
function setupGamesTableRound() {
  if (!document.getElementById('gamesTableBox')) return;
  gA = Math.floor(Math.random() * 9) + 2;
  gB = Math.floor(Math.random() * 9) + 2;
  const correct = gA * gB;
  const set = new Set([correct]);
  while (set.size < 4) {
    const delta = (Math.floor(Math.random() * 5) + 1) * (Math.random() < 0.5 ? -1 : 1);
    const cand = correct + delta;
    if (cand > 0) set.add(cand);
  }
  gOptions = Array.from(set).sort(() => Math.random() - 0.5);
  gFeedback = '';
  renderGamesTable();
}
function pickGamesTableOption(val) {
  const correct = gA * gB;
  if (val === correct) {
    gScore += 1;
    gFeedback = `<div style="background:#dcfce7;border:2px solid #16a34a;padding:12px;border-radius:12px;font-weight:900;color:#14532d;margin-bottom:10px;">✅ ¡Acierto! ${gA} × ${gB} = ${correct}</div>`;
  } else {
    gFeedback = `<div style="background:#fef9c3;border:2px solid #eab308;padding:12px;border-radius:12px;font-weight:800;color:#713f12;margin-bottom:10px;">Has elegido ${val}. Prueba otra opción sin prisas.</div>`;
  }
  renderGamesTable();
}
function renderGamesTable() {
  const box = document.getElementById('gamesTableBox');
  if (!box) return;
  box.innerHTML = `
    <div style="font-weight:800;color:#701a75;margin-bottom:8px;">Aciertos de hoy: ${gScore}</div>
    <div style="text-align:center;font-size:calc(30px * var(--scale));font-weight:900;margin:8px 0 14px;">${gA} × ${gB} = ?</div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:12px;">
      ${gOptions.map(opt => `<button type="button" class="action-btn btn-blue" style="margin:0;" onclick="pickGamesTableOption(${opt})">${opt}</button>`).join('')}
    </div>
    ${gFeedback}
    <button type="button" class="action-btn btn-gray" style="margin:0;" onclick="setupGamesTableRound()">➡️ NUEVA MULTIPLICACIÓN</button>
  `;
}

let oddChoice = 0, oddOptions = [], oddFeedback = '';
function setupOddOneOut() {
  if (!document.getElementById('oddGameBox')) return;
  const groups = [
    { q: '¿Cuál NO es una fruta?', opts: ['🍎 Manzana', '🍌 Plátano', '🥕 Zanahoria', '🍊 Naranja'], ans: 2 },
    { q: '¿Cuál NO sirve para escribir o leer?', opts: ['📖 Libro', '✏️ Lápiz', '🍳 Sartén', '📓 Cuaderno'], ans: 2 },
    { q: '¿Cuál NO es un día de la semana?', opts: ['Lunes', 'Miércoles', 'Enero', 'Viernes'], ans: 2 },
    { q: '¿Cuál NO es una prenda de ropa?', opts: ['🧥 Abrigo', '👟 Zapatilla', '🛋️ Sofá', '🎩 Sombrero'], ans: 2 }
  ];
  const pick = groups[Math.floor(Math.random() * groups.length)];
  oddChoice = pick.ans;
  oddOptions = pick.opts;
  oddFeedback = '';
  window._oddQuestion = pick.q;
  renderOddGame();
}
function answerOdd(idx) {
  if (idx === oddChoice) {
    oddFeedback = `<div style="background:#dcfce7;border:2px solid #16a34a;padding:12px;border-radius:12px;font-weight:900;color:#14532d;margin-top:10px;">✅ ¡Muy bien! ${escapeHtml(oddOptions[idx])} es el intruso.</div>`;
  } else {
    oddFeedback = `<div style="background:#fef9c3;border:2px solid #eab308;padding:12px;border-radius:12px;font-weight:800;color:#713f12;margin-top:10px;">Prueba con otro elemento tranquilamente.</div>`;
  }
  renderOddGame();
}
function renderOddGame() {
  const box = document.getElementById('oddGameBox');
  if (!box) return;
  box.innerHTML = `
    <div style="font-weight:900;font-size:calc(20px * var(--scale));margin-bottom:10px;">${escapeHtml(window._oddQuestion || '')}</div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
      ${oddOptions.map((o, i) => `<button type="button" class="action-btn btn-pink" style="margin:0;" onclick="answerOdd(${i})">${escapeHtml(o)}</button>`).join('')}
    </div>
    ${oddFeedback}
    <button type="button" class="action-btn btn-gray" style="margin-top:10px;margin-bottom:0;" onclick="setupOddOneOut()">➡️ OTRO RETO</button>
  `;
}

/* MI CASA */
function renderAddress() {
  const disp = document.getElementById('addressDisplay');
  if (!disp) return;
  disp.textContent = state.address || 'Aún no hay dirección guardada.';
  const inp = document.getElementById('addressInput');
  const link = document.getElementById('mapsLink');
  if (inp) inp.value = state.address || '';
  if (link) link.href = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(state.address || 'Alicante');
}
function saveAddress() {
  const inp = document.getElementById('addressInput');
  if (!inp) return;
  state.address = inp.value.trim();
  saveState();
  renderAddress();
}
function speakAddress() { speakText('Mi dirección es: ' + (state.address || 'todavía no está guardada.')); }
function exportData() {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = 'copia-asistente-diario.json'; a.click();
  URL.revokeObjectURL(url);
}
function importData(e) {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (ev) => {
    try {
      state = Object.assign({}, state, JSON.parse(ev.target.result));
      saveState(); location.reload();
    } catch (err) { alert('El archivo no es válido.'); }
  };
  reader.readAsText(file);
}

/* INICIO AUTOMATICO */
loadState();
updateHeader();
applyFontSizeUI();
if ('speechSynthesis' in window) {
  window.speechSynthesis.getVoices();
  window.speechSynthesis.onvoiceschanged = () => window.speechSynthesis.getVoices();
}
renderAgenda();
renderHealthCard();
renderMeds();
renderNotes();
renderContacts();
renderUrg();
if (document.getElementById('weatherDisplay')) {
  if (state.lastWeatherText) {
    document.getElementById('weatherDisplay').innerHTML = `<div>${escapeHtml(state.lastWeatherText)}</div>`;
  } else {
    loadWeather();
  }
}
renderTableButtons();
renderTableContent();
initMemoryGame();
setupGamesTableRound();
setupOddOneOut();
renderAddress();
