import { catalogue, costs, credentials, worlds } from './catalog.js';

export const STORAGE_KEY = 'marcel-ai-cert-quest-v1';
export const START_XP = 20;
export const LEVEL_XP = 100;
export const STATUSES = { available: 0, active: 1, completed: 2 };

const EMPTY_STATE = { status: STATUSES.available, linked: false, date: '' };
const campaign = ['a1', 'o1', 'h1'];
const rankNames = [
  [30, 'AI Master'], [20, 'AI Architect'], [12, 'AI Strategist'], [8, 'Agent Builder'],
  [5, 'AI Creator'], [3, 'Prompt Adventurer'], [1, 'AI Explorer'],
];

export function newGame() {
  return { version: 1, states: { a1: { ...EMPTY_STATE, status: STATUSES.active } }, custom: [] };
}

export function allQuests(data) {
  return [...catalogue, ...data.custom];
}

export function stateOf(data, id) {
  return data.states[id] ?? EMPTY_STATE;
}

export function eligible(data, quest) {
  return quest.requires.every(id => stateOf(data, id).status === STATUSES.completed);
}

export function questXP(data, quest) {
  const { status } = stateOf(data, quest.id);
  if (status === STATUSES.completed) return quest.xp;
  return status === STATUSES.active ? Math.min(START_XP, quest.xp) : 0;
}

export function progress(data) {
  const quests = allQuests(data);
  const completed = quests.filter(quest => stateOf(data, quest.id).status === STATUSES.completed);
  const xp = quests.reduce((total, quest) => total + questXP(data, quest), 0);
  const level = Math.floor(xp / LEVEL_XP) + 1;
  const worldProgress = worlds.map((_, w) => {
    const total = catalogue.filter(quest => quest.w === w).length;
    const done = completed.filter(quest => quest.w === w && !quest.custom).length;
    return { total, done, clear: total > 0 && done === total };
  });
  return {
    xp, level, worldProgress,
    rank: rankNames.find(([min]) => level >= min)[1],
    completed: completed.length,
    linked: completed.filter(quest => stateOf(data, quest.id).linked).length,
    worldsCleared: worldProgress.filter(world => world.clear).length,
  };
}

export function achievements(progress) {
  return [
    { title: 'Erste Zielflagge', description: '1 Quest abschließen', icon: 'flag', earned: progress.completed >= 1 },
    { title: 'Level-Sprung', description: 'Level 2 erreichen', icon: 'star', earned: progress.level >= 2 },
    { title: 'Netzwerker', description: '1 Nachweis auf LinkedIn teilen', icon: 'coin', earned: progress.linked >= 1 },
    { title: 'Weltenbezwinger', description: '1 Welt abschließen', icon: 'castle', earned: progress.worldsCleared >= 1 },
  ];
}

export function questRoute(data) {
  const status = quest => stateOf(data, quest.id).status;
  const unfinished = allQuests(data).filter(quest => status(quest) !== STATUSES.completed && eligible(data, quest));
  const story = campaign.map(id => unfinished.find(quest => quest.id === id)).filter(Boolean);
  const active = unfinished.filter(quest => status(quest) === STATUSES.active);
  const free = unfinished.filter(quest => quest.cost === 'free' && quest.credential !== 'learning');
  return [...new Set([...active, ...story, ...free, ...unfinished.filter(quest => quest.cost !== 'paid'), ...unfinished])].slice(0, 3);
}

export function changeQuest(data, id, action) {
  const quests = allQuests(data);
  const quest = quests.find(item => item.id === id);
  if (!quest) return false;

  const state = stateOf(data, id);
  const { available, active, completed } = STATUSES;
  if (action === 'start' && state.status === available && eligible(data, quest)) {
    data.states[id] = { ...EMPTY_STATE, status: active };
  } else if (action === 'finish' && state.status !== completed && eligible(data, quest)) {
    data.states[id] = { ...EMPTY_STATE, status: completed, date: new Date().toISOString().slice(0, 10) };
  } else if (action === 'undo' && state.status !== available) {
    if (state.status === completed) data.states[id] = { ...EMPTY_STATE, status: active };
    else delete data.states[id];
    removeLockedProgress(data, quests);
  } else if (action === 'link' && state.status === completed) {
    data.states[id] = { ...state, linked: !state.linked };
  } else {
    return false;
  }
  return true;
}

function removeLockedProgress(data, quests) {
  let reset;
  do {
    reset = quests.filter(quest => data.states[quest.id] && !eligible(data, quest));
    reset.forEach(quest => delete data.states[quest.id]);
  } while (reset.length);
}

export function safeURL(value) {
  if (typeof value !== 'string' || value.length > 2048) return '';
  try {
    const url = new URL(value);
    return ['https:', 'http:'].includes(url.protocol) && !url.username && !url.password ? url.href : '';
  } catch {
    return '';
  }
}

export function customQuest(input) {
  const { id, w, xp } = input;
  const title = typeof input.title === 'string' ? input.title.trim().slice(0, 100) : '';
  if (typeof id !== 'string' || !/^custom-[a-zA-Z0-9-]{1,100}$/.test(id) || !title ||
      !Number.isInteger(w) || !worlds[w] || !Number.isInteger(xp) || xp < START_XP || xp > 1000) {
    throw new Error('Ungültige eigene Quest');
  }
  const legacyCredentials = {
    Zertifikat: 'certificate', Badge: 'badge', 'Applied Skills': 'applied', Lernpfad: 'learning',
  };
  return {
    id, w, xp, title, custom: true, requires: [],
    description: typeof input.description === 'string' ? input.description.trim().slice(0, 240) : '',
    url: safeURL(input.url),
    credential: Object.hasOwn(credentials, input.credential) ? input.credential : legacyCredentials[input.type] ?? 'unknown',
    cost: Object.hasOwn(costs, input.cost) ? input.cost : 'check',
  };
}

export function validateSave(save) {
  if (!save || save.version !== 1 || !save.states || typeof save.states !== 'object' ||
      Array.isArray(save.states) || !Array.isArray(save.custom)) {
    throw new Error('Ungültiger Spielstand');
  }
  const data = { version: 1, states: {}, custom: save.custom.map(customQuest) };
  const quests = allQuests(data);
  if (new Set(quests.map(quest => quest.id)).size !== quests.length) throw new Error('Doppelte Quest-ID');

  for (const { id } of quests) {
    const state = save.states[id];
    if (!state || ![STATUSES.active, STATUSES.completed].includes(state.status)) continue;
    const completed = state.status === STATUSES.completed;
    data.states[id] = {
      status: state.status,
      linked: completed && state.linked === true,
      date: completed && typeof state.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(state.date) ? state.date : '',
    };
  }
  removeLockedProgress(data, quests);
  return data;
}
