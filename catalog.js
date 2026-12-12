export const worlds = [
  { name: 'Anthropic', icon: 'flag', color: '#ffc695', url: 'https://anthropic.skilljar.com/' },
  { name: 'OpenAI', icon: 'star', color: '#b5e3b2', url: 'https://academy.openai.com/pages/courses' },
  { name: 'Higgsfield', icon: 'block', color: '#d9b8ed', url: 'https://higgsfield.ai/academy' },
  { name: 'n8n', icon: 'flag', color: '#f1a5b2', url: 'https://learn.n8n.io/courses' },
  { name: 'Google', icon: 'star', color: '#a5dcf2', url: 'https://www.skills.google/paths/118' },
  { name: 'Microsoft', icon: 'castle', color: '#a9dbbc', url: 'https://learn.microsoft.com/en-us/credentials/' },
];

export const credentials = {
  certificate: 'Abschlusszertifikat',
  badge: 'Lernbadge',
  skill: 'Skill Badge',
  both: 'Abschlusszertifikat + Badge',
  applied: 'Applied Skills',
  certification: 'Formale Zertifizierung',
  learning: 'Lernmaterial',
  unknown: 'Nachweis offen',
};

export const costs = {
  free: 'Kostenlos',
  paid: 'Kostenpflichtig',
  check: 'Zugang / Nachweis prüfen',
};

const [anthropic, openai, higgsfield, n8n, google] = worlds.map(world => world.url);
const applied = 'https://learn.microsoft.com/en-us/credentials/applied-skills/';
const microsoftCerts = 'https://learn.microsoft.com/en-us/credentials/certifications/';

// Stable IDs and world indices preserve progress from the original save format.
// Cost "check" means either current access terms or the named credential could not be verified.
const entries = [
  ['a1', 0, 'AI Fluency: Framework & Foundations', 100, 'certificate', anthropic + 'ai-fluency-framework-foundations', 'Das 4D-Framework für verantwortungsvolle Zusammenarbeit mit KI.'],
  ['o1', 1, 'AI Foundations', 120, 'badge', 'https://academy.openai.com/public/courses/ai-foundations-juzjs', 'KI-Grundlagen, Prompting und Arbeitsaufgaben.'],
  ['h1', 2, 'AI Creation: First Steps', 120, 'certificate', higgsfield, 'Erste Schritte zur Gestaltung von KI-Bildern und Videos.'],
  ['o2', 1, 'Applied AI Foundations', 150, 'badge', openai, 'Wiederholbare Workflows und Qualitätskontrolle.'],
  ['n0', 3, 'Quickstart (qs101)', 80, 'both', n8n, 'Einen ersten Workflow und KI-Agenten erstellen.'],
  ['a2', 0, 'Claude 101', 80, 'certificate', anthropic + 'claude-101', 'Claude im Arbeitsalltag einsetzen.'],
  ['o3', 1, 'Agents and Workflows', 200, 'badge', openai, 'Agenten einsetzen und Aufgaben delegieren.'],
  ['n1', 3, 'Essentials (n8n101)', 120, 'both', n8n, 'Nodes, Trigger und Datenfluss.'],
  ['n2', 3, 'Integrations (n8n102)', 150, 'both', n8n, 'APIs, Webhooks und Fehlerbehandlung.'],
  ['n3', 3, 'In Practice (n8n103)', 200, 'both', n8n, 'KI-Agenten, Tools und Memory.'],
  ['n4', 3, 'Foundations Program', 100, 'both', n8n, 'Programmabschluss nach den drei Foundations-Kursen.', 'check', ['n1', 'n2', 'n3']],
  ['g1', 4, 'Introduction to Generative AI', 60, 'badge', 'https://www.skills.google/course_templates/536', 'Grundlagen generativer KI.'],
  ['g2', 4, 'Introduction to Large Language Models', 60, 'badge', 'https://www.skills.google/course_templates/539', 'LLM-Konzepte und typische Anwendungen.'],
  ['g3', 4, 'Introduction to Responsible AI', 60, 'badge', 'https://www.skills.google/course_templates/554', 'Verantwortungsvolle KI und ihre Prinzipien.'],
  ['g4', 4, 'Generative AI Fundamentals', 90, 'skill', google, 'Sammelnachweis nach den Grundlagen und dem Quiz.', 'check', ['g1', 'g2', 'g3']],
  ['o4', 1, 'AI Leadership', 200, 'badge', openai, 'KI-Strategie, Governance und Adoption.'],
  ['m1', 5, 'Generate reports with AI research agents', 180, 'applied', applied + 'generate-reports-with-ai-research-agents/', 'Recherche und Business-Reports mit KI.'],
  ['m2', 5, 'Build an agent in Microsoft Copilot Studio', 200, 'applied', applied + 'build-an-agent-in-microsoft-copilot-studio/', 'Praktisches Agenten-Assessment.'],
  ['a3', 0, 'Claude Code 101', 150, 'certificate', anthropic + 'claude-code-101', 'KI-gestützte Softwareentwicklung.'],
  ['a4', 0, 'Claude Code in Action', 180, 'unknown', anthropic + 'claude-code-in-action', 'Agentische Coding-Workflows.'],
  ['a5', 0, 'Building with the Claude API', 250, 'unknown', anthropic, 'Technische KI-Anwendungen entwickeln. API-Nutzung kann kostenpflichtig sein.'],
  ['a6', 0, 'Introduction to Model Context Protocol', 200, 'unknown', anthropic + 'introduction-to-model-context-protocol', 'Tools, Ressourcen und MCP-Server.'],
  ['a7', 0, 'Claude Platform 101', 180, 'unknown', anthropic + 'claude-platform-101', 'Agenten und Plattformfunktionen.'],
  ['o5', 1, 'Get Started with Codex', 150, 'badge', openai, 'Agentisches Coding.'],
  ['o6', 1, 'Extend Codex Workflows', 200, 'badge', openai, 'Wiederverwendbare Coding-Workflows.'],
  ['o7', 1, 'Scope AI Solutions', 150, 'badge', openai, 'KI-Lösungen planen.'],
  ['o8', 1, 'Design and Build Agentic Systems', 250, 'badge', openai, 'Agentensysteme entwerfen.'],
  ['o9', 1, 'Build with Retrieval-Augmented Generation', 250, 'badge', openai, 'RAG und Wissensquellen.'],
  ['a8', 0, 'Anthropic Prompt Engineering Tutorial', 90, 'learning', 'https://github.com/anthropics/prompt-eng-interactive-tutorial', 'Übungsnotebooks im öffentlichen Anthropic-Repository. Für API-Aufrufe können Kosten anfallen.', 'free'],
  ['o10', 1, 'OpenAI Cookbook: Praxisprojekt', 150, 'learning', 'https://github.com/openai/openai-cookbook', 'Ein offizielles Beispiel lesen und auf eine eigene Aufgabe übertragen. API-Nutzung kann kostenpflichtig sein.', 'free'],
  ['h2', 2, 'Higgsfield Academy: Videoprojekt', 100, 'learning', higgsfield, 'Praxisquest. Eine Academy-Technik auf ein kurzes eigenes Video anwenden. Generierung kann Credits erfordern.'],
  ['n5', 3, 'Build an AI workflow in n8n', 140, 'learning', 'https://docs.n8n.io/build/integrate-ai/ai-examples', 'Praxisquest. Einen Beispiel-Workflow erstellen und testen. Hosting und Modellaufrufe können Kosten verursachen.', 'free'],
  ['g5', 4, 'Introduction to Vertex AI Studio', 100, 'badge', 'https://www.skills.google/course_templates/552', 'Generative KI in Vertex AI Studio ausprobieren. Für Labs können Credits nötig sein.'],
  ['m3', 5, 'Microsoft Azure AI Fundamentals Exercises', 90, 'learning', 'https://github.com/MicrosoftLearning/mslearn-ai-concepts', 'Öffentliche Microsoft-Übungen zum Kurs AI-901. Für cloudbasierte Labs können Kosten anfallen.', 'free'],
  ['g6', 4, 'Google Cloud Generative AI Leader', 320, 'certification', 'https://cloud.google.com/learn/certification/generative-ai-leader', 'Formale Google-Cloud-Prüfung zu generativer KI und ihren Einsatzmöglichkeiten.', 'paid'],
  ['m4', 5, 'Microsoft 365 Copilot and Agent Administration Fundamentals', 300, 'certification', microsoftCerts + 'microsoft-365-copilot-and-agent-administration-fundamentals/', 'AB-900-Prüfung zur Verwaltung von Copilot und Agenten. Regionale Preise prüfen.', 'paid'],
  ['g7', 4, 'Generative AI on Google Cloud: Praxisprojekt', 150, 'learning', 'https://github.com/GoogleCloudPlatform/generative-ai', 'Ein offizielles Beispiel-Notebook durcharbeiten. Für Vertex AI können Nutzungskosten anfallen.', 'free'],
];

export const catalogue = entries.map(([id, w, title, xp, credential, url, description, cost = 'check', requires = []]) => ({
  id, w, title, xp, credential, url, description, cost, requires,
}));
