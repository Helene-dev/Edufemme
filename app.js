// ============================================
// EDUGIRL IA – app.js
// Supabase Auth + OpenAI GPT + Full Platform Logic
// ============================================

// ======= CONFIGURATION =======
// ↓ Étape 1 : Créez un projet sur https://supabase.com, puis collez vos clés ici
const SUPABASE_URL = 'https://injmwlxyzfrmnvpfliud.supabase.co';         // ex: https://xxxx.supabase.co
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imluam13bHh5emZybW52cGZsaXVkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzE0MTA5MDcsImV4cCI6MjA4Njk4NjkwN30.8DaOids7Srx-Wjhl6Ri_ON92qKHc8jhjtiIAZz-F4N0'; // clé "anon public" dans Settings > API

// ↓ Étape 2 : Clé API OpenAI — https://platform.openai.com/api-keys
// ATTENTION : en production, cette clé doit être côté serveur (pas exposée dans le navigateur)
const OPENAI_API_KEY = 'VOTRE_OPENAI_API_KEY';

// Modèle GPT à utiliser (gpt-4o recommandé, gpt-3.5-turbo pour réduire les coûts)
const OPENAI_MODEL = 'gpt-4o';

// Init Supabase (automatiquement désactivé si les clés ne sont pas configurées)
let supabaseClient = null;
try {
  if (SUPABASE_URL !== 'VOTRE_SUPABASE_URL') {
    supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    console.log('Supabase connecté.');
  } else {
    console.info('Supabase non configuré — mode démo localStorage actif.');
  }
} catch(e) {
  console.warn('Supabase erreur :', e.message);
}

// ======= DONNÉES : QUESTIONS DU TEST =======
const questions = [
  // Partie 1 – Centres d'intérêt
  {
    part: "Centres d'intérêt",
    text: "Quelle matière te passionne le plus à l'école ?",
    key: "matiere",
    options: [
      { label: "Les mathématiques et la logique", value: "logic" },
      { label: "Les sciences naturelles et la biologie", value: "science" },
      { label: "Le français, les lettres et les arts", value: "creative" },
      { label: "L'économie, la gestion et les sciences sociales", value: "social" }
    ]
  },
  {
    part: "Centres d'intérêt",
    text: "Face à un problème complexe, tu préfères :",
    key: "problem",
    options: [
      { label: "Analyser des données pour trouver la solution optimale", value: "logic" },
      { label: "Expérimenter et observer des phénomènes", value: "science" },
      { label: "Imaginer des solutions créatives et originales", value: "creative" },
      { label: "Comprendre les relations humaines en jeu", value: "social" }
    ]
  },
  {
    part: "Centres d'intérêt",
    text: "Pour un projet scolaire, tu préfères travailler :",
    key: "teamwork",
    options: [
      { label: "Seule, en me concentrant profondément", value: "intro" },
      { label: "En binôme avec une amie de confiance", value: "intro" },
      { label: "En petit groupe avec partage des tâches", value: "extro" },
      { label: "En grande équipe avec animation de groupe", value: "extro" }
    ]
  },
  {
    part: "Centres d'intérêt",
    text: "Ce qui t'attire le plus dans un futur métier :",
    key: "metier_appeal",
    options: [
      { label: "Résoudre des problèmes techniques complexes", value: "logic" },
      { label: "Innover et créer quelque chose de nouveau", value: "creative" },
      { label: "Aider et accompagner d'autres personnes", value: "social" },
      { label: "Diriger des projets et prendre des décisions", value: "leader" }
    ]
  },
  {
    part: "Centres d'intérêt",
    text: "Dans ton temps libre, tu aimes plutôt :",
    key: "hobby",
    options: [
      { label: "Résoudre des puzzles, jouer aux échecs ou coder", value: "logic" },
      { label: "Écrire, dessiner ou créer du contenu", value: "creative" },
      { label: "Lire, apprendre de nouvelles choses", value: "science" },
      { label: "Organiser des activités avec tes ami(e)s", value: "social" }
    ]
  },

  // Partie 2 – Personnalité MBTI simplifié
  {
    part: "Profil de personnalité",
    text: "Après une journée intense, tu te ressources plutôt :",
    key: "ei",
    options: [
      { label: "En étant seule, dans le calme et la réflexion", value: "I" },
      { label: "En discutant avec des amies ou la famille", value: "E" },
      { label: "En faisant une activité créative solitaire", value: "I" },
      { label: "En sortant te changer les idées avec du monde", value: "E" }
    ]
  },
  {
    part: "Profil de personnalité",
    text: "Quand tu prends une décision importante, tu te bases sur :",
    key: "tf",
    options: [
      { label: "Des faits, des données et une analyse logique", value: "T" },
      { label: "Tes valeurs personnelles et l'impact sur les autres", value: "F" },
      { label: "Une combinaison des deux selon la situation", value: "T" },
      { label: "L'avis de personnes en qui tu as confiance", value: "F" }
    ]
  },
  {
    part: "Profil de personnalité",
    text: "Comment tu organises ton travail scolaire ?",
    key: "jp",
    options: [
      { label: "Avec un planning détaillé que je respecte", value: "J" },
      { label: "Au fil de l'inspiration, quand je me sens prête", value: "P" },
      { label: "J'ai une structure globale mais reste flexible", value: "J" },
      { label: "Je m'adapte en fonction des priorités du moment", value: "P" }
    ]
  },
  {
    part: "Profil de personnalité",
    text: "Face à un projet à long terme, ton approche naturelle :",
    key: "sn",
    options: [
      { label: "Je planifie chaque étape concrète et réaliste", value: "S" },
      { label: "Je visualise d'abord la grande vision finale", value: "N" },
      { label: "Je cherche des méthodes éprouvées qui marchent", value: "S" },
      { label: "J'explore des possibilités innovantes", value: "N" }
    ]
  },
  {
    part: "Profil de personnalité",
    text: "Ce que les gens autour de toi remarquent chez toi :",
    key: "strength",
    options: [
      { label: "Ma rigueur, mon organisation et ma fiabilité", value: "J" },
      { label: "Ma créativité et mes idées originales", value: "N" },
      { label: "Mon empathie et ma capacité d'écoute", value: "F" },
      { label: "Ma logique et mon esprit d'analyse", value: "T" }
    ]
  }
];

// ======= DONNÉES : PROFILS =======
const profiles = {
  "Stratège Visionnaire": {
    trigger: q => q.sn === 'N' && q.tf === 'T',
    desc: "Tu combines une vision d'avenir claire avec une pensée analytique rigoureuse. Tu vois les opportunités là où les autres voient des obstacles. Leader naturelle, tu excelles dans les rôles qui demandent innovation et prise de décision.",
    filieres: ["Sciences et Technologies du Numérique", "Management et Innovation", "Intelligence Artificielle", "Génie Logiciel"],
    metiers: ["Ingénieure en IA", "CTO / Directrice Technique", "Data Scientist", "Product Manager Tech"],
    boost: "Tu es une architrice du futur. Le numérique africain a besoin de ton intelligence stratégique et de ta vision. Chaque algorithme que tu écris peut changer des milliers de vies."
  },
  "Innovatrice Créative": {
    trigger: q => q.sn === 'N' && q.matiere === 'creative',
    desc: "Tu fusionnes créativité et technologie de façon naturelle. Tu penses différemment, explores des chemins inédits et transformes chaque contrainte en opportunité artistique et numérique.",
    filieres: ["Design Numérique", "Communication Digitale", "Arts et Technologies", "Architecture"],
    metiers: ["UX/UI Designer", "Créatrice de Contenu Digital", "Architecte Numérique", "Directrice Artistique Tech"],
    boost: "Ta créativité est une force révolutionnaire. Dans un monde saturé de techniciens, les âmes créatrices comme toi qui maîtrisent le numérique sont les plus précieuses."
  },
  "Analyste Rigoureuse": {
    trigger: q => q.tf === 'T' && q.jp === 'J',
    desc: "Méthodique, précise et profondément analytique. Tu ne laisses rien au hasard. Ton cerveau excelle dans la détection de patterns, l'analyse de données et la résolution de problèmes complexes.",
    filieres: ["Statistiques et Data Science", "Économie Appliquée", "Informatique", "Ingénierie des Systèmes"],
    metiers: ["Data Analyst", "Ingénieure Systèmes", "Auditrice Informatique", "Chercheuse en IA"],
    boost: "Ta rigueur est ton super-pouvoir. Dans un monde de données, les esprits analytiques comme le tien sont ceux qui révèlent les vérités cachées et guident les grandes décisions."
  },
  "Leader Empathique": {
    trigger: q => q.tf === 'F' && q.ei === 'E',
    desc: "Tu combines une intelligence émotionnelle exceptionnelle avec une énergie communicative contagieuse. Tu fédères naturellement les équipes et tu comprends profondément les besoins humains.",
    filieres: ["Management des Ressources Humaines", "Psychologie Sociale", "Sciences de l'Éducation", "Santé Publique"],
    metiers: ["Directrice des Ressources Humaines", "Coach en Leadership", "Entrepreneuse Sociale", "Responsable ONG Tech"],
    boost: "Ton intelligence humaine est rare et précieuse. Les organisations qui réussissent ont besoin de leaders comme toi qui comprennent à la fois les équipes et les enjeux sociaux."
  },
  "Exploratrice Scientifique": {
    trigger: q => q.matiere === 'science' || q.problem === 'science',
    desc: "Curieuse, rigoureuse et passionnée par la découverte du monde. Tu poses les bonnes questions et tu poursuis les réponses avec persévérance. La science est ta façon de comprendre et d'améliorer le monde.",
    filieres: ["Biologie et Sciences de la Vie", "Chimie et Biotechnologie", "Médecine", "Sciences de l'Environnement"],
    metiers: ["Biologiste et Biotech", "Médecin ou Chercheuse", "Ingénieure GreenTech", "Spécialiste AgriTech"],
    boost: "La science a besoin de femmes comme toi. Chaque découverte que tu feras pourra sauver des vies, nourrir des familles et construire un monde meilleur pour l'Afrique et au-delà."
  },
  "Bâtisseuse Engagée": {
    trigger: q => q.metier_appeal === 'leader' || q.jp === 'J',
    desc: "Organisée, ambitieuse et profondément engagée à construire quelque chose de durable. Tu es une entrepreneuse en devenir, capable de transformer des idées en réalités concrètes avec méthode.",
    filieres: ["Entrepreneuriat et Innovation", "Gestion de Projets", "Commerce International", "Droit des Affaires"],
    metiers: ["Entrepreneuse Tech", "Cheffe de Projet Digital", "Consultante en Innovation", "Directrice de Startup"],
    boost: "Tu es née pour bâtir. L'Afrique a besoin d'entrepreneuses qui pensent grand, agissent avec méthode et créent des emplois. Ton prochain projet peut transformer une nation."
  }
};

// ======= DONNÉES : MÉTIERS =======
const metiersData = [
  {
    icon: "◈",
    title: "Intelligence Artificielle",
    tagline: "Enseigner aux machines à penser",
    desc: "L'IA consiste à créer des systèmes capables d'apprendre, de raisonner et de résoudre des problèmes. Moteurs de recherche, assistants vocaux, diagnostic médical — l'IA transforme chaque secteur.",
    competences: ["Mathématiques (algèbre linéaire, statistiques)", "Programmation Python/R", "Machine Learning", "Pensée analytique"],
    parcours: "Licence en Informatique ou Mathématiques → Master en Intelligence Artificielle ou Data Science → Spécialisation en Deep Learning",
    pourquoi: "Les femmes apportent des perspectives essentielles pour créer des IA éthiques et inclusives. En Afrique, les IA développées par des femmes reflèteront mieux les réalités du continent."
  },
  {
    icon: "◉",
    title: "Data Science",
    tagline: "Transformer les données en décisions",
    desc: "Le data scientist collecte, analyse et interprète des données massives pour aider les organisations à prendre de meilleures décisions. C'est le métier le plus demandé du XXIe siècle.",
    competences: ["Statistiques et probabilités", "Python, SQL, R", "Visualisation de données", "Curiosité intellectuelle"],
    parcours: "Licence en Statistiques, Mathématiques ou Informatique → Master en Data Science → Portfolio de projets sur Kaggle",
    pourquoi: "Les femmes data scientists posent des questions différentes et détectent des biais que les équipes homogènes ignorent. La diversité améliore la qualité des analyses."
  },
  {
    icon: "◆",
    title: "Cybersécurité",
    tagline: "Protéger le monde numérique",
    desc: "La cybersécurité protège les systèmes informatiques, réseaux et données contre les attaques. Avec la digitalisation de l'Afrique, les experts sont en demande critique.",
    competences: ["Réseaux et protocoles", "Systèmes Linux", "Cryptographie", "Pensée stratégique"],
    parcours: "Licence en Informatique → Certifications (CompTIA Security+, CEH) → Master en Cybersécurité ou parcours autodidacte",
    pourquoi: "La cybersécurité est un domaine où l'intelligence et la rigueur priment sur les stéréotypes. Les femmes y apportent une approche analytique unique."
  },
  {
    icon: "○",
    title: "UX/UI Design",
    tagline: "Créer des expériences qui ont du sens",
    desc: "L'UX Designer crée des interfaces numériques intuitives et agréables. Elle comprend les utilisateurs, imagine des parcours fluides et traduit les besoins en solutions visuelles.",
    competences: ["Empathie utilisateur", "Figma, Adobe XD", "Design thinking", "Créativité et logique"],
    parcours: "Formation en Design Graphique ou Multimédia → Apprentissage Figma et outils UX → Portfolio de projets → Emplois en agences ou startups",
    pourquoi: "Les femmes excellent en UX grâce à leur intelligence émotionnelle et leur capacité à comprendre les besoins des utilisateurs. C'est un domaine créatif et technique à la fois."
  },
  {
    icon: "◇",
    title: "GreenTech",
    tagline: "Technologie pour la planète",
    desc: "La GreenTech utilise l'innovation technologique pour résoudre les défis environnementaux : énergie solaire, gestion des déchets, eau propre. L'Afrique est en première ligne du changement climatique.",
    competences: ["Génie de l'environnement", "Énergies renouvelables", "Gestion de projets", "Sciences appliquées"],
    parcours: "Licence en Génie Civil, Environnement ou Sciences → Master GreenTech ou Énergies Renouvelables → Travail avec ONG ou startups vertes",
    pourquoi: "Les communautés africaines — souvent dirigées par des femmes — sont les premières touchées par la crise climatique. Les femmes GreenTech construisent des solutions pour leur propre avenir."
  },
  {
    icon: "◐",
    title: "AgriTech",
    tagline: "Nourrir l'Afrique par l'innovation",
    desc: "L'AgriTech combine technologie et agriculture pour améliorer les rendements, réduire les pertes et connecter les agriculteurs aux marchés. Un secteur stratégique pour l'Afrique.",
    competences: ["Sciences agronomiques", "IoT et capteurs", "Analyse de données", "Connaissance du terrain"],
    parcours: "Licence en Agronomie ou Biologie → Spécialisation en Technologies Agricoles → Projets pilotes en zones rurales → Innovation locale",
    pourquoi: "En Afrique, 60% des petits agriculteurs sont des femmes. Les ingénieures AgriTech qui comprennent ces réalités créent des solutions vraiment adaptées."
  }
];

// ======= DONNÉES : FEMMES INSPIRANTES =======
const femmesInspirantes = [
  {
    nom: "Fatoumata Kouyaté",
    domaine: "Intelligence Artificielle",
    photo: null, // Remplacez par le chemin de la photo
    initiale: "F",
    citation: "L'IA africaine doit être créée par des Africains, pour les Africains. Chaque ligne de code que j'écris porte l'espoir de milliers de femmes."
  },
  {
    nom: "Aïcha Kaboré",
    domaine: "Entrepreneuriat Tech",
    photo: null,
    initiale: "A",
    citation: "On m'a dit que l'informatique n'était pas pour les filles. J'ai créé une startup qui emploie 200 personnes. Les barrières existent pour être brisées."
  },
  {
    nom: "Rosine Gbéha",
    domaine: "Santé Numérique",
    photo: null,
    initiale: "R",
    citation: "La technologie médicale peut sauver des millions de vies en Afrique. Je me suis donné pour mission d'être le pont entre la médecine et le numérique au Bénin."
  },
  {
    nom: "Mariama Diallo",
    domaine: "Cybersécurité",
    photo: null,
    initiale: "M",
    citation: "Protéger les données de nos institutions africaines est un acte de souveraineté. Je me bats chaque jour pour un cyberespace africain sécurisé."
  },
  {
    nom: "Esther Amoussou",
    domaine: "GreenTech & Environnement",
    photo: null,
    initiale: "E",
    citation: "Mon village subissait les inondations chaque année. Aujourd'hui, mes solutions technologiques protègent 40 communautés rurales au Bénin."
  },
  {
    nom: "Christelle Houngbédji",
    domaine: "Design & Innovation",
    photo: null,
    initiale: "C",
    citation: "Le design africain a une identité puissante. Ma mission est de créer des interfaces numériques qui parlent vraiment à nos utilisateurs, dans nos langues et nos codes."
  },
  {
    nom: "Aminata Sow",
    domaine: "Data Science & Finance",
    photo: null,
    initiale: "A",
    citation: "Les données ne mentent pas. En analysant les marchés africains avec des yeux africains, j'ai aidé des centaines de PME à prendre de meilleures décisions."
  },
  {
    nom: "Béatrice Dossou",
    domaine: "AgriTech & Agriculture",
    photo: null,
    initiale: "B",
    citation: "Ma mère est agricultrice. Je suis ingénieure. Ensemble, nous avons transformé son exploitation grâce aux capteurs IoT. C'est ça, l'innovation qui a du sens."
  }
];

// ======= ÉTAT DE L'APPLICATION =======
let currentQuestion = 0;
let answers = {};
let currentUser = null;
let userProfile = null;
let currentMetier = null;

// ======= INITIALISATION =======
document.addEventListener('DOMContentLoaded', () => {
  renderQuestions();
  renderMetiers();
  renderInspirantes();
  setupNavbar();
  checkExistingSession();

  document.getElementById('openLogin').addEventListener('click', (e) => {
    e.preventDefault();
    openModal('login');
  });

  document.getElementById('hamburger').addEventListener('click', () => {
    document.getElementById('navLinks').classList.toggle('open');
  });
});

// ======= NAVBAR =======
function setupNavbar() {
  window.addEventListener('scroll', () => {
    const nav = document.getElementById('navbar');
    nav.classList.toggle('scrolled', window.scrollY > 20);
  });
}

// ======= TEST =======
function renderQuestions() {
  const wrapper = document.getElementById('questionsWrapper');
  wrapper.innerHTML = questions.map((q, i) => `
    <div class="question-block ${i === 0 ? '' : 'hidden'}" id="q-${i}">
      <div class="question-part">${q.part} – Question ${i + 1}</div>
      <h3>${q.text}</h3>
      <div class="options-grid">
        ${q.options.map((opt, j) => `
          <button class="option-btn" id="opt-${i}-${j}" onclick="selectOption(${i}, '${opt.value}', this)">
            ${opt.label}
          </button>
        `).join('')}
      </div>
    </div>
  `).join('');
  updateProgress();
}

function selectOption(qIndex, value, btn) {
  const key = questions[qIndex].key;
  answers[key] = value;

  // Reset all options in this question
  document.querySelectorAll(`[id^="opt-${qIndex}-"]`).forEach(b => b.classList.remove('selected'));
  btn.classList.add('selected');
  document.getElementById('nextBtn').disabled = false;
}

function updateProgress() {
  const fill = document.getElementById('progressFill');
  const text = document.getElementById('progressText');
  const pct = ((currentQuestion + 1) / questions.length) * 100;
  fill.style.width = pct + '%';
  text.textContent = `Question ${currentQuestion + 1} / ${questions.length}`;
}

function nextQuestion() {
  const key = questions[currentQuestion].key;
  if (!answers[key]) {
    showToast('Merci de sélectionner une réponse pour continuer.');
    return;
  }

  if (currentQuestion < questions.length - 1) {
    document.getElementById(`q-${currentQuestion}`).classList.add('hidden');
    currentQuestion++;
    document.getElementById(`q-${currentQuestion}`).classList.remove('hidden');
    document.getElementById('prevBtn').disabled = false;
    document.getElementById('nextBtn').textContent = currentQuestion === questions.length - 1 ? 'Voir mes résultats' : 'Suivant';
    updateProgress();
    // Reset next button until new answer selected
    const nextKey = questions[currentQuestion].key;
    document.getElementById('nextBtn').disabled = !answers[nextKey];
  } else {
    submitTest();
  }
}

function prevQuestion() {
  if (currentQuestion > 0) {
    document.getElementById(`q-${currentQuestion}`).classList.add('hidden');
    currentQuestion--;
    document.getElementById(`q-${currentQuestion}`).classList.remove('hidden');
    if (currentQuestion === 0) document.getElementById('prevBtn').disabled = true;
    document.getElementById('nextBtn').textContent = 'Suivant';
    document.getElementById('nextBtn').disabled = false;
    updateProgress();
  }
}

async function submitTest() {
  document.getElementById('testContainer').classList.add('hidden');
  document.getElementById('aiLoading').classList.remove('hidden');

  try {
    if (OPENAI_API_KEY !== 'VOTRE_OPENAI_API_KEY') {
      await generateAIResults();
    } else {
      // Mode démo — OpenAI non configuré, on utilise les profils prédéfinis
      await new Promise(r => setTimeout(r, 2000));
      showResults(detectProfile());
    }
  } catch(e) {
    console.error('Erreur IA :', e.message);
    // Fallback : affichage du profil prédéfini en cas d'erreur
    await new Promise(r => setTimeout(r, 800));
    showResults(detectProfile());
  }
}

async function generateAIResults() {
  const profileName = detectProfile();
  const profileData = profiles[profileName];

  const systemPrompt = `Tu es une experte bienveillante en orientation scolaire et professionnelle pour les jeunes filles africaines, spécialisée dans le contexte béninois et ouest-africain. Tu t'exprimes en français, avec un ton chaleureux, inspirant et ambitieux. Tu utilises toujours "tu" pour parler à l'utilisatrice.`;

  const userPrompt = `Analyse ce profil issu d'un test de personnalité et génère des recommandations personnalisées.

Profil détecté : ${profileName}
Description du profil : ${profileData.desc}
Réponses au test : ${JSON.stringify(answers, null, 2)}

Génère UNIQUEMENT un objet JSON valide (sans balises markdown, sans texte autour) avec cette structure exacte :
{
  "boostMessage": "Un message de motivation personnalisé, inspirant et puissant de 2-3 phrases pour cette jeune fille. Utilise 'tu'. Fais référence à son profil et à l'Afrique.",
  "challenge": "Un défi concret, précis et réalisable pour cette semaine. 1 phrase actionnable.",
  "competencesCles": ["compétence 1 spécifique à son profil", "compétence 2", "compétence 3"],
  "actionsImmédiates": ["action concrète et précise 1 réalisable cette semaine", "action 2", "action 3"]
}`;

  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${OPENAI_API_KEY}`
    },
    body: JSON.stringify({
      model: OPENAI_MODEL,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ],
      temperature: 0.8,
      max_tokens: 600,
      response_format: { type: 'json_object' }
    })
  });

  if (!response.ok) {
    const err = await response.json();
    throw new Error(err.error?.message || 'Erreur OpenAI');
  }

  const data = await response.json();
  const raw = data.choices?.[0]?.message?.content || '{}';
  let aiData = null;

  try {
    aiData = JSON.parse(raw);
  } catch(e) {
    // Si le JSON est malformé, on utilise le fallback des profils prédéfinis
    console.warn('Parsing JSON OpenAI échoué, fallback profil.');
  }

  showResults(profileName, aiData);
}

function detectProfile() {
  // Find matching profile
  for (const [name, data] of Object.entries(profiles)) {
    if (data.trigger(answers)) return name;
  }
  // Default
  const keys = Object.keys(profiles);
  const idx = Object.values(answers).reduce((s, v) => s + v.charCodeAt(0), 0) % keys.length;
  return keys[idx];
}

function showResults(profileName, aiData = null) {
  document.getElementById('aiLoading').classList.add('hidden');
  const p = profiles[profileName];
  userProfile = { name: profileName, ...p };

  document.getElementById('resultBadge').textContent = profileName;
  document.getElementById('resultTitle').textContent = profileName;
  document.getElementById('resultDesc').textContent = p.desc;

  document.getElementById('filieresList').innerHTML = p.filieres.map(f => `<li>${f}</li>`).join('');
  document.getElementById('metiersList').innerHTML = p.metiers.map(m => `<li>${m}</li>`).join('');

  const boost = aiData?.boostMessage || p.boost;
  document.getElementById('boostMessage').textContent = `"${boost}"`;

  document.getElementById('resultsContainer').classList.remove('hidden');

  if (currentUser) {
    document.getElementById('lockedSection').classList.add('hidden');
    saveUserResults(profileName, aiData);
    updateDashboard(aiData);
  }

  localStorage.setItem('edugirl_profile', JSON.stringify({ name: profileName, aiData }));
}

function restartTest() {
  currentQuestion = 0;
  answers = {};
  document.getElementById('resultsContainer').classList.add('hidden');
  document.getElementById('testContainer').classList.remove('hidden');
  document.getElementById('prevBtn').disabled = true;
  document.getElementById('nextBtn').textContent = 'Suivant';
  document.querySelectorAll('.option-btn').forEach(b => b.classList.remove('selected'));
  renderQuestions();
}

// ======= MÉTIERS =======
function renderMetiers() {
  const grid = document.getElementById('metiersGrid');
  grid.innerHTML = metiersData.map((m, i) => `
    <div class="metier-card" onclick="openMetierModal(${i})">
      <div class="metier-icon">${m.icon}</div>
      <h3>${m.title}</h3>
      <p>${m.tagline}</p>
      <span class="metier-tag">Explorer ce domaine</span>
    </div>
  `).join('');
}

function openMetierModal(idx) {
  const m = metiersData[idx];
  document.getElementById('metierModalContent').innerHTML = `
    <div class="metier-modal-header">
      <div class="metier-modal-icon">${m.icon}</div>
      <h3>${m.title}</h3>
      <p>${m.desc}</p>
    </div>
    <div class="metier-section-label">Compétences clés</div>
    <div class="metier-tags">
      ${m.competences.map(c => `<span class="metier-tag-item">${c}</span>`).join('')}
    </div>
    <div class="metier-section-label">Chemin d'apprentissage</div>
    <p class="metier-path">${m.parcours}</p>
    <div class="metier-section-label">Pourquoi les filles ont leur place ici</div>
    <div class="metier-why">${m.pourquoi}</div>
  `;
  document.getElementById('metierModal').classList.remove('hidden');
  document.body.style.overflow = 'hidden';
}

function closeMetierModal() {
  document.getElementById('metierModal').classList.add('hidden');
  document.body.style.overflow = '';
}

// ======= INSPIRANTES =======
function renderInspirantes() {
  const grid = document.getElementById('inspirantesGrid');
  grid.innerHTML = femmesInspirantes.map(f => `
    <div class="inspirante-card">
      <div class="inspirante-photo">
        ${f.photo
          ? `<img src="${f.photo}" alt="${f.nom}" />`
          : `<span>${f.initiale}</span>`
        }
      </div>
      <div class="inspirante-body">
        <div class="inspirante-domain">${f.domaine}</div>
        <div class="inspirante-name">${f.nom}</div>
        <div class="inspirante-quote">${f.citation}</div>
      </div>
    </div>
  `).join('');
}

// ======= AUTH =======
function openModal(tab = 'login') {
  document.getElementById('authModal').classList.remove('hidden');
  document.body.style.overflow = 'hidden';
  switchTab(tab);
}

function closeModal() {
  document.getElementById('authModal').classList.add('hidden');
  document.body.style.overflow = '';
}

function switchTab(tab) {
  document.getElementById('loginForm').classList.toggle('hidden', tab !== 'login');
  document.getElementById('registerForm').classList.toggle('hidden', tab !== 'register');
  document.getElementById('loginTab').classList.toggle('active', tab === 'login');
  document.getElementById('registerTab').classList.toggle('active', tab === 'register');
}

async function login() {
  const email = document.getElementById('loginEmail').value.trim();
  const password = document.getElementById('loginPassword').value;
  const errEl = document.getElementById('loginError');
  errEl.classList.add('hidden');

  if (!email || !password) {
    errEl.textContent = 'Merci de remplir tous les champs.';
    errEl.classList.remove('hidden');
    return;
  }

  try {
    let user = null;
    if (supabaseClient) {
      const { data, error } = await supabaseClient.auth.signInWithPassword({ email, password });
      if (error) throw error;
      user = { email: data.user.email, name: data.user.user_metadata?.name || email.split('@')[0] };
    } else {
      // Mode démo
      const stored = JSON.parse(localStorage.getItem('edugirl_users') || '{}');
      if (!stored[email] || stored[email].password !== password) throw new Error('Email ou mot de passe incorrect.');
      user = { email, name: stored[email].name };
    }

    onLoginSuccess(user);
  } catch(e) {
    errEl.textContent = e.message || 'Erreur de connexion.';
    errEl.classList.remove('hidden');
  }
}

async function register() {
  const name = document.getElementById('regName').value.trim();
  const email = document.getElementById('regEmail').value.trim();
  const password = document.getElementById('regPassword').value;
  const level = document.getElementById('regLevel').value;
  const errEl = document.getElementById('registerError');
  errEl.classList.add('hidden');

  if (!name || !email || !password || !level) {
    errEl.textContent = 'Merci de remplir tous les champs.';
    errEl.classList.remove('hidden');
    return;
  }
  if (password.length < 6) {
    errEl.textContent = 'Le mot de passe doit contenir au moins 6 caractères.';
    errEl.classList.remove('hidden');
    return;
  }

  try {
    let user = null;
    if (supabaseClient) {
      const { data, error } = await supabaseClient.auth.signUp({
        email, password,
        options: { data: { name, level } }
      });
      if (error) throw error;
      user = { email: data.user.email, name };
    } else {
      const stored = JSON.parse(localStorage.getItem('edugirl_users') || '{}');
      if (stored[email]) throw new Error('Un compte avec cet email existe déjà.');
      stored[email] = { name, password, level };
      localStorage.setItem('edugirl_users', JSON.stringify(stored));
      user = { email, name };
    }

    onLoginSuccess(user);
  } catch(e) {
    errEl.textContent = e.message || 'Erreur lors de la création du compte.';
    errEl.classList.remove('hidden');
  }
}

function onLoginSuccess(user) {
  currentUser = user;
  localStorage.setItem('edugirl_session', JSON.stringify(user));
  closeModal();
  showToast(`Bienvenue, ${user.name} !`);
  updateNavForUser(user);
  document.getElementById('dashboardSection').classList.remove('hidden');
  document.getElementById('dashUserName').textContent = user.name;

  const savedProfile = JSON.parse(localStorage.getItem('edugirl_profile') || 'null');
  if (savedProfile) {
    if (document.getElementById('lockedSection')) {
      document.getElementById('lockedSection').classList.add('hidden');
    }
    updateDashboard(savedProfile.aiData);
  }
}

async function logout() {
  if (supabaseClient) await supabaseClient.auth.signOut();
  currentUser = null;
  localStorage.removeItem('edugirl_session');
  document.getElementById('dashboardSection').classList.add('hidden');
  updateNavForUser(null);
  showToast('Tu es déconnectée.');
}

function checkExistingSession() {
  const saved = localStorage.getItem('edugirl_session');
  if (saved) {
    try {
      const user = JSON.parse(saved);
      onLoginSuccess(user);
    } catch(e) {}
  }
}

function updateNavForUser(user) {
  const loginBtn = document.getElementById('openLogin');
  if (user) {
    loginBtn.textContent = user.name;
    loginBtn.onclick = () => document.getElementById('dashboardSection').scrollIntoView({ behavior: 'smooth' });
  } else {
    loginBtn.textContent = 'Connexion';
    loginBtn.onclick = (e) => { e.preventDefault(); openModal('login'); };
  }
}

// ======= DASHBOARD =======
function updateDashboard(aiData = null) {
  const profile = JSON.parse(localStorage.getItem('edugirl_profile') || 'null');
  const profileData = profile ? profiles[profile.name] : null;

  // Objectifs
  const defaultActions = profileData
    ? [`Explorer une introduction au domaine "${profileData.metiers[0]}"`, `Rejoindre un club scientifique ou numérique`, `Lire le parcours d'une femme leader tech africaine`]
    : [`Découvrir un nouveau métier du futur`, `Regarder une vidéo de motivation`, `Partager EduGirl IA avec une amie`];

  const actions = aiData?.actionsImmédiates || defaultActions;
  const objectivesEl = document.getElementById('objectivesList');
  const saved = JSON.parse(localStorage.getItem('edugirl_objectives') || '{}');

  objectivesEl.innerHTML = actions.map((a, i) => `
    <li class="objective-item ${saved[i] ? 'done' : ''}" onclick="toggleObjective(${i}, this)">
      <input type="checkbox" ${saved[i] ? 'checked' : ''} />
      <span>${a}</span>
    </li>
  `).join('');

  // Challenge
  const challenge = aiData?.challenge || "Cette semaine, identifie une femme africaine inspirante dans le domaine qui t'intéresse et rédige 5 choses que tu peux apprendre de son parcours.";
  document.getElementById('challengeText').textContent = challenge;

  // Badges
  const badges = [
    { icon: "◈", label: "Test réalisé", earned: !!profile },
    { icon: "◉", label: "Profil défini", earned: !!profile },
    { icon: "◆", label: "1er objectif", earned: Object.values(saved).some(v => v) },
    { icon: "○", label: "Explorer", earned: false },
    { icon: "◇", label: "Ambitieuse", earned: false },
    { icon: "◐", label: "Leader", earned: false }
  ];
  document.getElementById('badgesGrid').innerHTML = badges.map(b => `
    <div class="badge-item ${b.earned ? 'earned' : 'locked'}">
      <span class="badge-icon">${b.icon}</span>
      <span>${b.label}</span>
    </div>
  `).join('');

  // Points
  const points = Object.values(saved).filter(v => v).length * 150 + (profile ? 250 : 0);
  document.getElementById('levelFill').style.width = Math.min((points / 1000) * 100, 100) + '%';
  document.getElementById('levelPoints').textContent = `${points} / 1000 pts`;

  let levelName = 'Exploratrice';
  if (points >= 700) levelName = 'Leader en devenir';
  else if (points >= 400) levelName = 'Ambitieuse';
  document.getElementById('levelBadge').textContent = levelName;
}

function toggleObjective(i, el) {
  const saved = JSON.parse(localStorage.getItem('edugirl_objectives') || '{}');
  saved[i] = !saved[i];
  localStorage.setItem('edugirl_objectives', JSON.stringify(saved));
  el.classList.toggle('done', saved[i]);
  el.querySelector('input').checked = saved[i];
  updateDashboard();
  if (saved[i]) showToast('Objectif accompli ! +150 points');
}

function completeChallenge() {
  const saved = JSON.parse(localStorage.getItem('edugirl_objectives') || '{}');
  saved['challenge'] = true;
  localStorage.setItem('edugirl_objectives', JSON.stringify(saved));
  showToast('Challenge accompli ! Bravo, tu avances !');
  updateDashboard();
}

async function saveUserResults(profileName, aiData) {
  if (!supabaseClient || !currentUser) return;
  try {
    await supabaseClient.from('user_profiles').upsert({
      email: currentUser.email,
      profile_name: profileName,
      answers: JSON.stringify(answers),
      ai_data: JSON.stringify(aiData),
      updated_at: new Date().toISOString()
    });
  } catch(e) { console.warn('Sauvegarde Supabase:', e.message); }
}

// ======= UTILS =======
function showToast(msg) {
  const toast = document.getElementById('toast');
  toast.textContent = msg;
  toast.classList.remove('hidden');
  setTimeout(() => toast.classList.add('hidden'), 3500);
}

// Close modals on overlay click
document.addEventListener('click', (e) => {
  if (e.target.id === 'authModal') closeModal();
  if (e.target.id === 'metierModal') closeMetierModal();
});

// Close nav on link click (mobile)
document.querySelectorAll('.nav-links a').forEach(link => {
  link.addEventListener('click', () => {
    document.getElementById('navLinks').classList.remove('open');
  });
});
