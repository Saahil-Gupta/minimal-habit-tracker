// ===== State =====
const STORAGE_KEY = 'minimal-habits';
let habits = loadHabits();
let viewDate = todayStr();

// ===== DOM =====
const listEl = document.getElementById('habit-list');
const emptyEl = document.getElementById('empty-state');
const formEl = document.getElementById('add-habit-form');
const inputEl = document.getElementById('habit-input');
const dateLabel = document.getElementById('current-date');
const prevBtn = document.getElementById('prev-day');
const nextBtn = document.getElementById('next-day');

// ===== Date Helpers =====
function todayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function addDays(dateStr, n) {
  const d = new Date(dateStr + 'T00:00:00');
  d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function formatDate(dateStr) {
  const d = new Date(dateStr + 'T00:00:00');
  const today = todayStr();
  if (dateStr === today) return 'Today';
  if (dateStr === addDays(today, -1)) return 'Yesterday';
  if (dateStr === addDays(today, 1)) return 'Tomorrow';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function getLast7Days(anchorDate) {
  const days = [];
  for (let i = 6; i >= 0; i--) {
    days.push(addDays(anchorDate, -i));
  }
  return days;
}

function dayInitial(dateStr) {
  const d = new Date(dateStr + 'T00:00:00');
  return ['S', 'M', 'T', 'W', 'T', 'F', 'S'][d.getDay()];
}

// ===== Persistence =====
function loadHabits() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

function saveHabits() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(habits));
}

// ===== Streaks =====
function getStreak(habit) {
  let streak = 0;
  let d = todayStr();
  // If today isn't completed, start checking from yesterday
  if (!habit.completions[d]) {
    d = addDays(d, -1);
  }
  while (habit.completions[d]) {
    streak++;
    d = addDays(d, -1);
  }
  return streak;
}

// ===== Rendering =====
function render() {
  // Date label
  dateLabel.textContent = formatDate(viewDate);
  dateLabel.classList.toggle('is-today', viewDate === todayStr());

  // Disable next button if viewing today or future
  nextBtn.disabled = viewDate >= todayStr();
  nextBtn.style.opacity = nextBtn.disabled ? '0.3' : '1';

  // Empty state
  emptyEl.classList.toggle('hidden', habits.length > 0);

  // Habit cards
  listEl.innerHTML = '';
  const week = getLast7Days(viewDate);
  const today = todayStr();

  habits.forEach(habit => {
    const isDone = !!habit.completions[viewDate];
    const streak = getStreak(habit);

    const li = document.createElement('li');
    li.className = `habit-card${isDone ? ' completed' : ''}`;
    li.dataset.id = habit.id;

    // Weekly dot labels
    let weekLabelsHTML = '<div class="week-labels">';
    week.forEach(day => {
      weekLabelsHTML += `<span class="week-dot-label">${dayInitial(day)}</span>`;
    });
    weekLabelsHTML += '</div>';

    // Weekly dots
    let weekDotsHTML = '<div class="habit-week">';
    week.forEach(day => {
      const filled = habit.completions[day] ? ' filled' : '';
      const isToday = day === today ? ' today' : '';
      weekDotsHTML += `<span class="week-dot${filled}${isToday}" title="${day}"></span>`;
    });
    weekDotsHTML += '</div>';

    li.innerHTML = `
      <div class="habit-top">
        <label class="habit-check">
          <input type="checkbox" ${isDone ? 'checked' : ''} />
          <span class="checkmark"></span>
        </label>
        <span class="habit-name">${escapeHTML(habit.name)}</span>
        ${streak > 0 ? `<span class="habit-streak"><span class="streak-fire">🔥</span>${streak}d</span>` : ''}
        <button class="delete-btn" aria-label="Delete habit" title="Delete">✕</button>
      </div>
      ${weekLabelsHTML}
      ${weekDotsHTML}
    `;

    // Toggle completion
    const checkbox = li.querySelector('input[type="checkbox"]');
    checkbox.addEventListener('change', () => {
      if (checkbox.checked) {
        habit.completions[viewDate] = true;
      } else {
        delete habit.completions[viewDate];
      }
      saveHabits();
      // Pop animation
      const check = li.querySelector('.habit-check');
      check.classList.add('pop');
      setTimeout(() => check.classList.remove('pop'), 300);
      render();
    });

    // Delete
    li.querySelector('.delete-btn').addEventListener('click', () => {
      li.classList.add('removing');
      li.addEventListener('animationend', () => {
        habits = habits.filter(h => h.id !== habit.id);
        saveHabits();
        render();
      });
    });

    listEl.appendChild(li);
  });
}

// ===== Events =====
formEl.addEventListener('submit', e => {
  e.preventDefault();
  const name = inputEl.value.trim();
  if (!name) return;
  habits.push({
    id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    name,
    createdAt: todayStr(),
    completions: {}
  });
  saveHabits();
  inputEl.value = '';
  render();
});

prevBtn.addEventListener('click', () => {
  viewDate = addDays(viewDate, -1);
  render();
});

nextBtn.addEventListener('click', () => {
  if (viewDate < todayStr()) {
    viewDate = addDays(viewDate, 1);
    render();
  }
});

// Double-click date label to go back to today
dateLabel.addEventListener('dblclick', () => {
  viewDate = todayStr();
  render();
});

// ===== Utility =====
function escapeHTML(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

// ===== Init =====
render();
