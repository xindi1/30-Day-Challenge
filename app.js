const STORAGE_KEY = 'tdc-phase3';
const THEME_KEY = 'tdc-theme';

const setupForm = document.getElementById('setupForm');
const challengeNameInput = document.getElementById('challengeName');
const challengeReasonInput = document.getElementById('challengeReason');
const activeChallenge = document.getElementById('activeChallenge');
const historyCard = document.getElementById('historyCard');
const summaryCard = document.getElementById('summaryCard');
const failureCard = document.getElementById('failureCard');
const challengeLabel = document.getElementById('challengeLabel');
const dayNumber = document.getElementById('dayNumber');
const todayStatus = document.getElementById('todayStatus');
const progressText = document.getElementById('progressText');
const daysLeft = document.getElementById('daysLeft');
const progressFill = document.getElementById('progressFill');
const historyGrid = document.getElementById('historyGrid');
const completeBtn = document.getElementById('completeBtn');
const missBtn = document.getElementById('missBtn');
const currentStreak = document.getElementById('currentStreak');
const completionRate = document.getElementById('completionRate');
const challengeState = document.getElementById('challengeState');
const startedOn = document.getElementById('startedOn');
const restartBtn = document.getElementById('restartBtn');
const exportBtn = document.getElementById('exportBtn');
const failureNote = document.getElementById('failureNote');
const saveFailureNoteBtn = document.getElementById('saveFailureNoteBtn');
const reasonText = document.getElementById('reasonText');
const lastCheckIn = document.getElementById('lastCheckIn');
const themeToggle = document.getElementById('themeToggle');

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

function nowReadable() {
  return new Date().toLocaleString([], {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

function daysBetween(start, end) {
  const a = new Date(start + 'T00:00:00');
  const b = new Date(end + 'T00:00:00');
  return Math.floor((b - a) / 86400000);
}

function loadChallenge() {
  const raw = localStorage.getItem(STORAGE_KEY);
  return raw ? JSON.parse(raw) : null;
}

function saveChallenge(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function buildChallenge(name, reason) {
  return {
    name: name.trim(),
    reason: reason.trim(),
    startDate: todayISO(),
    logs: {},
    status: 'active',
    failureNote: '',
    lastCheckIn: ''
  };
}

function getCurrentDay(challenge) {
  const elapsed = daysBetween(challenge.startDate, todayISO()) + 1;
  return Math.min(Math.max(elapsed, 1), 30);
}

function getLoggedCount(challenge) {
  return Object.keys(challenge.logs).length;
}

function getStatusText(status) {
  if (status === 'complete') return 'Completed';
  if (status === 'missed') return 'Missed';
  return 'Not logged';
}

function getDatesForChallenge(challenge) {
  const dates = [];
  for (let i = 0; i < 30; i += 1) {
    const d = new Date(challenge.startDate + 'T00:00:00');
    d.setDate(d.getDate() + i);
    dates.push(d.toISOString().slice(0, 10));
  }
  return dates;
}

function calculateCurrentStreak(challenge) {
  let streak = 0;
  const dates = getDatesForChallenge(challenge);
  for (let i = 0; i < dates.length; i += 1) {
    const status = challenge.logs[dates[i]];
    if (status === 'complete') {
      streak += 1;
    } else if (status === 'missed') {
      streak = 0;
    }
  }
  return streak;
}

function calculateCompletionRate(challenge) {
  const completeCount = Object.values(challenge.logs).filter((status) => status === 'complete').length;
  const daysElapsed = Math.min(getCurrentDay(challenge), 30);
  if (!daysElapsed) return 0;
  return Math.round((completeCount / daysElapsed) * 100);
}

function updateStatus(challenge) {
  const dates = getDatesForChallenge(challenge);
  if (Object.values(challenge.logs).includes('missed')) {
    challenge.status = 'broken';
  } else if (dates.every((date) => challenge.logs[date] === 'complete')) {
    challenge.status = 'completed';
  } else {
    challenge.status = 'active';
  }
}

function renderHistory(challenge) {
  const currentDay = getCurrentDay(challenge);
  historyGrid.innerHTML = '';

  for (let i = 1; i <= 30; i += 1) {
    const date = new Date(challenge.startDate + 'T00:00:00');
    date.setDate(date.getDate() + (i - 1));
    const iso = date.toISOString().slice(0, 10);
    const status = challenge.logs[iso] || '';
    const tile = document.createElement('div');
    tile.className = `day-tile ${status} ${i === currentDay ? 'today' : ''}`.trim();
    tile.innerHTML = `<strong>Day ${i}</strong><span>${getStatusText(status)}</span>`;
    historyGrid.appendChild(tile);
  }
}

function render() {
  const challenge = loadChallenge();

  if (!challenge) {
    activeChallenge.classList.add('hidden');
    historyCard.classList.add('hidden');
    summaryCard.classList.add('hidden');
    failureCard.classList.add('hidden');
    return;
  }

  updateStatus(challenge);
  saveChallenge(challenge);

  activeChallenge.classList.remove('hidden');
  historyCard.classList.remove('hidden');
  summaryCard.classList.remove('hidden');
  failureCard.classList.toggle('hidden', challenge.status !== 'broken');

  const currentDayValue = getCurrentDay(challenge);
  const today = todayISO();
  const todayLog = challenge.logs[today] || '';
  const loggedCount = getLoggedCount(challenge);
  const progress = Math.round((loggedCount / 30) * 100);

  challengeLabel.textContent = challenge.name;
  dayNumber.textContent = `Day ${currentDayValue}`;
  todayStatus.textContent = getStatusText(todayLog);
  progressText.textContent = `${loggedCount} / 30 days logged`;
  daysLeft.textContent = `${Math.max(30 - currentDayValue, 0)} days left`;
  progressFill.style.width = `${progress}%`;

  currentStreak.textContent = String(calculateCurrentStreak(challenge));
  completionRate.textContent = `${calculateCompletionRate(challenge)}%`;
  challengeState.textContent = challenge.status[0].toUpperCase() + challenge.status.slice(1);
  startedOn.textContent = `Started ${challenge.startDate}`;
  reasonText.textContent = challenge.reason || 'No reason added yet.';
  lastCheckIn.textContent = challenge.lastCheckIn || 'No check-in yet.';
  failureNote.value = challenge.failureNote || '';

  renderHistory(challenge);
}

setupForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const name = challengeNameInput.value.trim();
  if (!name) return;
  saveChallenge(buildChallenge(name, challengeReasonInput.value));
  challengeNameInput.value = '';
  challengeReasonInput.value = '';
  render();
});

function markToday(status) {
  const challenge = loadChallenge();
  if (!challenge) return;
  challenge.logs[todayISO()] = status;
  challenge.lastCheckIn = `${getStatusText(status)} on ${nowReadable()}`;
  updateStatus(challenge);
  saveChallenge(challenge);
  render();
}

completeBtn.addEventListener('click', () => markToday('complete'));
missBtn.addEventListener('click', () => markToday('missed'));

restartBtn.addEventListener('click', () => {
  const challenge = loadChallenge();
  if (!challenge) return;
  saveChallenge(buildChallenge(challenge.name, challenge.reason || ''));
  render();
});

saveFailureNoteBtn.addEventListener('click', () => {
  const challenge = loadChallenge();
  if (!challenge) return;
  challenge.failureNote = failureNote.value.trim();
  saveChallenge(challenge);
  render();
});

exportBtn.addEventListener('click', () => {
  const challenge = loadChallenge();
  if (!challenge) return;
  const blob = new Blob([JSON.stringify(challenge, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = '30-day-challenge-export.json';
  a.click();
  URL.revokeObjectURL(url);
});

function applyTheme(theme) {
  document.body.dataset.theme = theme;
  themeToggle.textContent = theme === 'blue' ? 'Light Mode' : 'Blue Mode';
  localStorage.setItem(THEME_KEY, theme);
}

themeToggle.addEventListener('click', () => {
  const current = localStorage.getItem(THEME_KEY) || 'light';
  applyTheme(current === 'light' ? 'blue' : 'light');
});

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./service-worker.js');
  });
}

applyTheme(localStorage.getItem(THEME_KEY) || 'light');
render();
