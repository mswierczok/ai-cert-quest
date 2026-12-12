import { costs, credentials, worlds } from './catalog.js';
import {
  STORAGE_KEY, START_XP, LEVEL_XP, STATUSES, newGame, allQuests, stateOf, eligible, questXP, progress,
  achievements, questRoute, changeQuest, safeURL, customQuest, validateSave,
} from './game.js';

const $ = id => document.getElementById(id);
const { available, active, completed } = STATUSES;
const filters = [
  ['all', 'Alle'], ['available', 'Verfügbar'], ['active', 'Begonnen'], ['completed', 'Erledigt'],
  ['linkedin', 'LinkedIn offen'], ['free', 'Kostenlos'], ['check', 'Kosten / Nachweis'],
];
const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[char]);
const icon = name => `<img src="./assets/${name}.png" alt="">`;
const questButton = (quest, action, label, style) =>
  `<button class="btn ${style}" data-action="${action}" data-id="${quest.id}">${label}</button>`;
const courseLink = quest => quest.url
  ? `<a class="btn light" href="${escapeHTML(quest.url)}" target="_blank" rel="noopener noreferrer">Kurs ↗</a>`
  : '';

let data = newGame();
let worldIndex = -1;
let filter = 'all';
let query = '';
let editID = '';
let installPrompt;
let lastSaved;
let toastTimer;
let celebrationTimer;
let pendingConfirmation;

function storageStatus(text, needsBackup = false) {
  $('save-status').textContent = text;
  $('save-status').closest('.save-link').classList.toggle('unsaved', needsBackup);
}

function restore() {
  try {
    lastSaved = localStorage.getItem(STORAGE_KEY);
    if (lastSaved === null) {
      data = newGame();
      storageStatus('Lokaler Spielstand');
    } else {
      data = validateSave(JSON.parse(lastSaved));
      storageStatus('Spielstand gespeichert');
    }
  } catch {
    storageStatus('Spielstand prüfen', true);
  }
}

function refreshFromStorage() {
  // Preserve unsaved in-memory changes if storage is unavailable or unchanged.
  try {
    if (localStorage.getItem(STORAGE_KEY) !== lastSaved) restore();
  } catch {
    storageStatus('Nur diese Sitzung', true);
  }
}

function save() {
  try {
    const serialized = JSON.stringify(data);
    localStorage.setItem(STORAGE_KEY, serialized);
    lastSaved = serialized;
    storageStatus('Spielstand gespeichert');
  } catch {
    storageStatus('Nur diese Sitzung', true);
  }
}

function announce(message, reward = '') {
  const toast = $('toast');
  toast.replaceChildren();
  if (reward) {
    const image = document.createElement('img');
    image.src = `./assets/${reward}.png`;
    image.alt = '';
    toast.append(image);
  }
  toast.append(message);
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 4200);
  if (!reward || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  document.querySelectorAll('.particle').forEach(particle => particle.remove());
  const particles = Array.from({ length: 16 }, (_, index) => {
    const particle = document.createElement('img');
    const angle = 2 * Math.PI * index / 16;
    particle.className = 'particle';
    particle.src = `./assets/${index % 2 ? 'coin' : reward}.png`;
    particle.alt = '';
    particle.style.setProperty('--dx', `${Math.cos(angle) * (65 + index * 6)}px`);
    particle.style.setProperty('--dy', `${Math.sin(angle) * 90 - 55}px`);
    particle.style.setProperty('--end-x', `${Math.cos(angle) * (85 + index * 9)}px`);
    return particle;
  });
  document.body.append(...particles);
  clearTimeout(celebrationTimer);
  celebrationTimer = setTimeout(() => particles.forEach(particle => particle.remove()), 1200);
}

function updateHUD(stats) {
  const xpInLevel = stats.xp % LEVEL_XP;
  $('level').textContent = `LEVEL ${String(stats.level).padStart(2, '0')}`;
  $('rank').textContent = stats.rank;
  $('total-xp').textContent = stats.xp;
  $('completed').textContent = stats.completed;
  $('linkedin').textContent = stats.linked;
  $('xp-label').textContent = `${xpInLevel} / ${LEVEL_XP} XP`;
  $('next-level').textContent = `${LEVEL_XP - xpInLevel} XP bis Level ${stats.level + 1}`;
  $('fill').style.width = `${xpInLevel / LEVEL_XP * 100}%`;
  $('meter').setAttribute('aria-valuenow', xpInLevel);
}

function renderMap(stats, next) {
  $('map-count').textContent = `${stats.worldsCleared} / ${worlds.length} Welten geschafft`;
  $('worlds').innerHTML = worlds.map((world, index) => {
    const { done, total, clear } = stats.worldProgress[index];
    const current = next?.w === index;
    const sprite = clear ? 'trophy' : world.icon;
    return `<button type="button" class="world ${current ? 'current' : ''} ${clear ? 'clear' : ''}" style="--theme:${world.color}" data-world="${index}" aria-pressed="${worldIndex === index}" aria-controls="quests" aria-label="${world.name}, ${done} von ${total} Quests${current ? ', auf der Route' : ''}">
      <span class="world-tile"><small>${String(index + 1).padStart(2, '0')}</small>${icon(sprite)}${current ? '<img class="map-hero" src="./assets/hero.png" alt="">' : ''}</span>
      <span class="world-label">${world.name}</span><span class="world-count">${done} / ${total}</span>
    </button>`;
  }).join('');
}

function renderStory([first, ...later]) {
  if (!first) {
    $('next-quest').innerHTML = `<div class="story-card"><div class="story-top">${icon('trophy')}</div><h3>Alle Quests geschafft!</h3><button class="btn gold" data-add>Neue Quest hinzufügen</button></div>`;
    return;
  }
  const inProgress = stateOf(data, first.id).status === active;
  const remaining = first.xp - questXP(data, first);
  $('next-quest').innerHTML = `
    <div class="story-card">
      <div class="story-top">${icon('coin')}<span class="eyebrow">${inProgress ? 'AKTIVE QUEST' : 'EMPFOHLENE QUEST'}<br>${worlds[first.w].name}</span></div>
      <h3>${escapeHTML(first.title)}</h3>
      <p>${remaining} XP bis zum Abschluss</p>
      <div class="actions">${questButton(first, inProgress ? 'finish' : 'start', inProgress ? 'Abschließen ✓' : 'Quest starten', 'green')}${courseLink(first)}</div>
    </div>
    <ol class="story-line">${later.map((quest, index) => `<li><span class="step">0${index + 2}</span>
      <button data-jump="${quest.id}"><small>${index === 0 ? 'Als Nächstes' : 'Danach'} · ${worlds[quest.w].name}</small><b>${escapeHTML(quest.title)}</b></button></li>`).join('')}</ol>`;
}

function matchesFilters(quest) {
  if (worldIndex >= 0 && worldIndex !== quest.w) return false;
  const searchable = [quest.title, quest.description, worlds[quest.w].name, credentials[quest.credential]].join(' ').toLowerCase();
  if (query && !searchable.includes(query)) return false;

  const state = stateOf(data, quest.id);
  switch (filter) {
    case 'available': return state.status === available && eligible(data, quest);
    case 'active': return state.status === active;
    case 'completed': return state.status === completed;
    case 'linkedin': return state.status === completed && !state.linked && quest.credential !== 'learning';
    case 'free': return quest.cost === 'free';
    case 'check': return quest.cost === 'check' || quest.cost === 'paid';
    default: return true;
  }
}

function renderQuest(quest) {
  const state = stateOf(data, quest.id);
  const started = state.status === active;
  const done = state.status === completed;
  const locked = !eligible(data, quest);
  const [status, style] = done ? ['Abgeschlossen', 'done'] : started ? ['In Bearbeitung', 'started']
    : locked ? ['Gesperrt', 'locked'] : ['Verfügbar', ''];
  const dependencies = locked ? allQuests(data).filter(item => quest.requires.includes(item.id) && stateOf(data, item.id).status !== completed) : [];
  const actions = [];
  if (done && quest.credential !== 'learning') {
    actions.push(`<button class="btn ${state.linked ? 'green' : 'light'}" data-id="${quest.id}" data-action="link" aria-pressed="${state.linked}">LinkedIn geteilt ${state.linked ? '✓' : ''}</button>`);
  } else if (!done && !locked) {
    actions.push(questButton(quest, started ? 'finish' : 'start', started ? 'Abschließen ✓' : 'Starten', 'green'));
    if (!started) actions.push(questButton(quest, 'finish', 'Schon fertig?', 'light'));
  }

  return `<article id="quest-${quest.id}" class="quest ${started ? 'active' : style}" tabindex="-1">
    <div class="quest-top"><span class="tag ${style}">${status}</span><span class="provider">${worlds[quest.w].name}${quest.custom ? ' · Eigene Quest' : ''}</span></div>
    <h3>${escapeHTML(quest.title)}</h3>
    ${quest.description ? `<p>${escapeHTML(quest.description)}</p>` : ''}
    <div class="credentials"><span class="credential">${credentials[quest.credential]}</span><span class="cost ${quest.cost}">${costs[quest.cost]}</span></div>
    ${locked ? `<p>Zuerst abschließen: ${dependencies.map(item => escapeHTML(item.title)).join(', ')}.</p>` : ''}
    <div class="reward">${icon('coin')}${done ? quest.xp : '+' + quest.xp} XP ${started ? `<small>· ${questXP(data, quest)} XP erhalten</small>` : ''}</div>
    <div class="actions">${actions.join('')}${courseLink(quest)}${state.status !== available ? questButton(quest, 'undo', '↶ Rückgängig', 'light') : ''}
      ${quest.custom ? questButton(quest, 'edit', 'Bearbeiten', 'light') + questButton(quest, 'remove', 'Löschen', 'light') : ''}
    </div>
    ${done && state.date ? `<div class="completion-date">Abgeschlossen: <time datetime="${state.date}">${state.date.split('-').reverse().join('.')}</time></div>` : ''}
  </article>`;
}

function renderLog() {
  const shown = allQuests(data).filter(matchesFilters);
  $('quest-count').textContent = `· ${shown.length}`;
  $('filters').innerHTML = filters.map(([id, label]) => `<button class="filter" data-filter="${id}" aria-pressed="${filter === id}">${label}</button>`).join('') +
    (worldIndex >= 0 ? `<button class="filter world-filter" data-world="-1">${worlds[worldIndex].name} ×</button>` : '');
  $('quests').innerHTML = shown.map(renderQuest).join('') || '<p class="empty">Keine passenden Quests.</p>';
}

function badgeCard({ title, description, icon: sprite, earned }) {
  return `<div class="badge-card ${earned ? 'earned' : ''}">${icon(sprite)}<b>${title}</b><small>${earned ? '✓ ' : ''}${description}</small></div>`;
}

function renderTrophies(stats) {
  const earned = achievements(stats);
  $('trophy-count').textContent = `${earned.filter(item => item.earned).length} / ${earned.length} Erfolge`;
  $('achievements').innerHTML = earned.map(badgeCard).join('');
  $('badges').innerHTML = worlds.map(({ name }, index) => {
    const { clear, done, total } = stats.worldProgress[index];
    return badgeCard({ title: name, description: clear ? 'Welt geschafft!' : `${done} / ${total} Quests`, icon: 'trophy', earned: clear });
  }).join('');
}

function render() {
  const stats = progress(data);
  const route = questRoute(data);
  updateHUD(stats);
  renderMap(stats, route[0]);
  renderStory(route);
  renderLog();
  renderTrophies(stats);
}

function updateQuest(id, action, fromStory) {
  refreshFromStorage();
  const previous = progress(data);
  if (!changeQuest(data, id, action)) {
    render();
    return;
  }
  save();
  render();

  const stats = progress(data);
  const delta = stats.xp - previous.xp;
  if (stats.level > previous.level) announce(`LEVEL UP! Level ${stats.level} · +${delta} XP`, 'star');
  else if (stats.worldsCleared > previous.worldsCleared) announce(`Welt geschafft! +${delta} XP`, 'trophy');
  else if (action === 'finish') announce(`Quest abgeschlossen! +${delta} XP`, 'coin');
  else if (action === 'start') announce(`Quest gestartet! +${delta} XP`, 'coin');
  else if (action === 'link') announce(stateOf(data, id).linked ? 'LinkedIn-Meilenstein gespeichert' : 'LinkedIn-Markierung entfernt');
  else announce('Fortschritt zurückgesetzt');

  const target = fromStory ? $('next-quest').querySelector('button') : $(`quest-${id}`);
  (target ?? $('add')).focus({ preventScroll: true });
}

function clearFilters() {
  worldIndex = -1;
  filter = 'all';
  query = '';
  $('search').value = '';
}

function jumpToQuest(id) {
  clearFilters();
  render();
  const card = $(`quest-${id}`);
  if (card) {
    card.focus({ preventScroll: true });
    card.scrollIntoView({ block: 'center', behavior: 'instant' });
  }
}

function openEditor(quest) {
  const form = $('quest-form');
  form.reset();
  for (const field of ['title', 'url']) form.elements[field].setCustomValidity('');
  editID = quest?.id ?? '';
  $('quest-dialog-title').textContent = quest ? 'Quest bearbeiten' : 'Neue Quest';
  form.elements.world.value = quest?.w ?? Math.max(worldIndex, 0);
  for (const field of ['title', 'xp', 'url', 'description', 'credential', 'cost']) {
    if (quest) form.elements[field].value = quest[field];
  }
  $('quest-dialog').showModal();
}

function confirmAction(title, message, label, callback) {
  $('confirm-title').textContent = title;
  $('confirm-message').textContent = message;
  $('confirm-action').textContent = label;
  pendingConfirmation = callback;
  $('confirm-dialog').returnValue = '';
  $('confirm-dialog').showModal();
}

$('confirm-dialog').addEventListener('close', event => {
  const action = pendingConfirmation;
  pendingConfirmation = undefined;
  if (event.target.returnValue === 'confirm') action?.();
});

document.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  const { action, id, world, filter: nextFilter, jump, close } = button.dataset;
  if (close) $(close).close();
  if ('add' in button.dataset) openEditor();
  if (jump) jumpToQuest(jump);
  if (world !== undefined) {
    const nextWorld = Number(world);
    worldIndex = worldIndex === nextWorld ? -1 : nextWorld;
    render();
    document.querySelector(`.world[data-world="${nextWorld}"]`)?.focus({ preventScroll: true });
    if (nextWorld === -1) $('filters').querySelector('button').focus();
    if (worldIndex >= 0) $('quest-log').scrollIntoView({ block: 'start' });
  }
  if (nextFilter) {
    filter = nextFilter;
    renderLog();
    document.querySelector(`[data-filter="${filter}"]`).focus({ preventScroll: true });
  }
  if (action === 'edit' || action === 'remove') {
    const quest = data.custom.find(item => item.id === id);
    if (!quest) return;
    if (action === 'edit') openEditor(quest);
    else confirmAction('Quest löschen?', `„${quest.title}“ und ihre XP werden aus dem Spielstand entfernt.`, 'Quest löschen', () => {
      refreshFromStorage();
      data.custom = data.custom.filter(item => item.id !== id);
      delete data.states[id];
      save();
      render();
      $('add').focus({ preventScroll: true });
      announce('Eigene Quest gelöscht');
    });
  } else if (action) updateQuest(id, action, Boolean(button.closest('#next-quest')));
});

$('search').addEventListener('input', event => {
  query = event.target.value.trim().toLowerCase();
  renderLog();
});
$('add').addEventListener('click', () => openEditor());

function options(map, selected) {
  return Object.entries(map).map(([id, label]) => `<option value="${id}" ${id === selected ? 'selected' : ''}>${label}</option>`).join('');
}
$('world-select').innerHTML = options(worlds.map(world => world.name));
$('credential-select').innerHTML = options(credentials, 'unknown');
$('cost-select').innerHTML = options(costs, 'check');

$('quest-form').addEventListener('input', event => event.target.setCustomValidity(''));
$('quest-form').addEventListener('submit', event => {
  event.preventDefault();
  const form = event.target;
  const fields = Object.fromEntries(new FormData(form));
  if (!fields.title.trim()) {
    form.elements.title.setCustomValidity('Bitte einen Kurstitel eingeben.');
    form.elements.title.reportValidity();
    return;
  }
  if (fields.url.trim() && !safeURL(fields.url.trim())) {
    form.elements.url.setCustomValidity('Bitte eine gültige HTTP- oder HTTPS-Adresse eingeben.');
    form.elements.url.reportValidity();
    return;
  }
  const id = editID || `custom-${crypto.randomUUID?.() ?? Date.now() + '-' + Math.random().toString(36).slice(2)}`;
  const quest = customQuest({ ...fields, id, url: fields.url.trim(), w: Number(fields.world), xp: Number(fields.xp) });
  refreshFromStorage();
  const index = data.custom.findIndex(item => item.id === id);
  if (editID && index < 0) {
    $('quest-dialog').close();
    render();
    announce('Diese Quest wurde bereits gelöscht');
    return;
  }
  const previous = progress(data);
  if (index >= 0) {
    data.custom[index] = quest;
    if (quest.credential === 'learning' && data.states[id]) data.states[id].linked = false;
  } else {
    data.custom.push(quest);
  }
  save();
  $('quest-dialog').close();
  jumpToQuest(id);
  const stats = progress(data);
  const delta = stats.xp - previous.xp;
  if (stats.level > previous.level) announce(`LEVEL UP! Level ${stats.level} · +${delta} XP`, 'star');
  else announce(editID ? 'Quest aktualisiert' : 'Neue Quest hinzugefügt');
});

$('export').addEventListener('click', () => {
  refreshFromStorage();
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'AI-Cert-Quest-Spielstand.json';
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  announce('Spielstand exportiert');
});
$('import').addEventListener('click', () => $('import-file').click());
$('import-file').addEventListener('change', async event => {
  const [file] = event.target.files;
  event.target.value = '';
  if (!file) return;
  try {
    const imported = validateSave(JSON.parse(await file.text()));
    confirmAction('Spielstand laden?', 'Dein aktueller Fortschritt und deine eigenen Quests werden durch die Sicherung ersetzt.', 'Sicherung laden', () => {
      data = imported;
      clearFilters();
      save();
      render();
      announce('Spielstand geladen');
    });
  } catch {
    announce('Datei ist kein gültiger Spielstand');
  }
});
$('reset').addEventListener('click', () => {
  confirmAction('Neues Spiel starten?', 'Der aktuelle Fortschritt und alle eigenen Quests werden gelöscht.', 'Neu starten', () => {
    data = newGame();
    clearFilters();
    save();
    render();
    announce('Neues Abenteuer gestartet');
  });
});

window.addEventListener('storage', event => {
  if (event.key === STORAGE_KEY || event.key === null) {
    restore();
    render();
  }
});
window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault();
  installPrompt = event;
});
window.addEventListener('appinstalled', () => {
  installPrompt = undefined;
  announce('AI CERT QUEST installiert');
});
$('install').addEventListener('click', async () => {
  if (matchMedia('(display-mode: standalone)').matches || navigator.standalone) {
    announce('Die App läuft bereits im Standalone-Modus');
    return;
  }
  if (installPrompt) {
    const prompt = installPrompt;
    installPrompt = undefined;
    try {
      await prompt.prompt();
    } catch {
      $('install-dialog').showModal();
    }
  } else {
    $('install-dialog').showModal();
  }
});
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(error => console.warn('Offline-Cache:', error.message));
  });
}

$('sources').innerHTML = 'Offizielle Anbieterquellen: ' + worlds.map(world =>
  `<a href="${world.url}" target="_blank" rel="noopener noreferrer">${world.name}</a>`).join(' · ');
restore();
render();
