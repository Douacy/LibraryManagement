// genres.js — how each genre LOOKS (SVG icon, theme colour, description).
// The genre descriptions come from my Notion Book Hub.
// The list of VALID genres lives in C++ (ReadingJournal::genres()); this file only decorates them.

const GENRE_STYLE = {
  "Fiction": { color: "#f2c84b",
    text: "Fiction encompasses character-driven, realistic storytelling that explores human experience, personal growth, and social themes without relying on specific genre conventions like fantasy magic, romance plots, or mystery puzzles. It organizes around life focus (coming-of-age, family dynamics, relationship exploration, personal crisis), social themes (cultural identity, economic inequality, mental health, environmental consciousness), narrative approaches (experimental structure, stream of consciousness, social realism), and emotional territory (loss and grief, healing journey, identity formation, creative expression)." },
  "Fantasy": { color: "#e08cff", washOpacity: 0.23, wash: ["#955bc1", "transparent", "#f19ac2"],
    text: "Fantasy creates imaginary worlds where magic, supernatural creatures, and impossible events are normal parts of reality. It organizes into subgenres based on setting (medieval-inspired, contemporary, steampunk), magic systems (elemental powers, divine magic, alchemy), creature types (dragons, elves, vampires), and story focus (romance, adventure, political intrigue, coming-of-age)." },
  "Science Fiction": { color: "#5aa9ff", washOpacity: 0.22, wash: ["#396ea9", "transparent", "#5aa9ff"],
    text: "Science Fiction explores possible futures, alternative realities, and the consequences of scientific and technological advancement on human society. It organizes around scientific focus (hard science with realistic physics versus soft science emphasizing social implications), setting types (near future, far future, space opera, cyberpunk, post-apocalyptic), technological elements (artificial intelligence, genetic engineering, time travel, nanotechnology), and scope (personal stories versus galactic empires)." },
  "Classics": { color: "#d4af37",
    text: "Classics encompasses literature that has endured across generations due to exceptional artistic merit, universal themes, and lasting cultural significance. It organizes around historical periods (Ancient, Medieval, Renaissance, Enlightenment, Victorian, Modernist), national traditions (British, American, French, Russian literature), literary forms (tragedy, comedy, epic poetry, novel, allegory), and thematic focus (social criticism, moral instruction, philosophical exploration, historical documentation)." },
  "History": { color: "#e8c15a",
    text: "History examines real past events, people, and civilizations to understand how human societies developed, changed, and influenced each other across time. The genre reconstructs actual occurrences through evidence-based research, primary sources, and scholarly analysis, ranging from ancient civilizations (Egypt, Rome, Medieval Europe) to modern conflicts (World Wars, Cold War, Civil Rights Movement)." },
  "Romance": { color: "#ff5a6e",
    text: "Romance focuses on relationships between characters and how they connect emotionally. The genre breaks down by character types (single parents, soldiers, celebrities), how they meet (enemies who fall for each other, fake dating, stuck together), what gets in their way (money differences, family problems, past hurt), and where it happens (historical times, small towns, work, fantasy worlds)." },
  "Mystery": { color: "#c3cad4",
    text: "Mystery centers on the intellectual puzzle of uncovering hidden truth through investigation, logical deduction, and careful observation of clues. Subgenres organize around investigator types (amateur sleuth, professional detective, police procedural), crime focus (murder, theft, disappearance, fraud), setting atmosphere (cozy small town, urban noir, historical period, isolated location), and investigation methods (forensic science, psychological profiling, deductive reasoning)." },
  "Thriller": { color: "#ff6b5a", washOpacity: 0.20, wash: ["#6d2928", "transparent", "#4fc47f"],
    text: "Thriller creates intense psychological tension and sustained suspense through characters facing imminent danger, deception, or life-threatening situations. It organizes around threat sources (psychological manipulation, corporate conspiracy, government cover-ups, personal stalking), setting types (domestic, international, cyber, legal, medical), and tension mechanisms (chase sequences, countdown scenarios, identity deception, betrayal revelation)." },
  "Horror": { color: "#a9aeb4",
    text: "Horror creates fear, dread, and suspense through supernatural threats, psychological tension, and disturbing scenarios designed to frighten and unsettle readers. It organizes around fear sources (supernatural entities, human monsters, psychological breakdown, body horror), atmospheric elements (gothic mansions, cosmic dread, folk traditions, domestic nightmares), monster types (vampires, zombies, demons, serial killers), and horror approaches (slow-burn psychological, jump-scare slasher, atmospheric gothic, body transformation)." },
  "Dystopia": { color: "#b382ff", washOpacity: 0.25, wash: ["#6b3bb2", "transparent", "#b382ff"],
    text: "Dystopia explores nightmarish societies where systematic oppression, authoritarian control, and human suffering are normalized through political, technological, or social mechanisms. It organizes around control methods (totalitarian surveillance, corporate dominance, technological dependence, environmental collapse), social structures (caste systems, genetic segregation, economic inequality), resistance forms (underground movements, passive rebellion, information smuggling), and thematic focus (individual versus collective, freedom versus security, truth versus comfort)." },
  "Self Help": { color: "#5fd68f",
    text: "Self-Help & Skill Building focuses on practical personal improvement and actionable strategies for enhancing daily life, career success, and overall well-being. It organizes around personal development (habits, confidence, productivity), relationships, career advancement, financial management (budgeting, investing, wealth building), health and wellness, and practical life skills (home management, technology, organization)." },
  "Non-Fiction": { color: "#4fc47f",
    text: "Non-Fiction presents factual information, real-world analysis, and evidence-based knowledge across all domains of human experience, from personal narratives to academic research, investigative journalism to practical guidance. It organizes around content focus (biography, science, history, politics, culture), narrative approach (memoir, investigative reporting, academic analysis, popular explanation), purpose (education, entertainment, advocacy, documentation), and audience level." },
  "Educational": { color: "#ffd34d",
    text: "Educational prioritizes knowledge acquisition, skill development, and intellectual understanding across academic disciplines and practical life applications, presenting factual information through accessible explanations, examples, and structured learning approaches. It organizes around academic fields (science, history, mathematics, literature), practical skills (financial literacy, digital citizenship, critical thinking), and presentation methods (textbook format, visual learning, hands-on activities, documentary style)." },
  "Action": { color: "#ff3b3b",
    text: "Action emphasizes fast-paced storytelling, physical conflict, high-stakes challenges, and dynamic confrontations where characters overcome dangerous obstacles through courage, skill, and determination. It organizes around conflict types (military warfare, martial arts, espionage, criminal underworld, superhero battles), protagonist types (soldiers, secret agents, vigilantes, mercenaries, unlikely heroes), situational challenges (rescue missions, survival scenarios, heists, revenge quests), and setting environments." },
};

// The evaluation questions from my Notion Book Hub (same order as the C++ criteria list).
const CRITERIA_HELP = [
  "Prose, clarity, style. Is the writing clear and engaging for its intended audience? Does the style serve the book's purpose?",
  "Structure, flow, logical progression. Does the book flow well? Can I follow the progression easily? Are ideas presented in the right order?",
  "How captivating it is. Did I want to keep reading? Was I actively engaged or just pushing through? Did the mood draw me in?",
  "Subjective experience and satisfaction. Did I genuinely enjoy reading this book, as entertainment or as an accomplishment?",
  "How meaningful the content is. What did I actually gain? Will it stick with me or change how I think or act? Does it hold together?",
  "Are the characters well-developed? Do they feel real and evolve throughout the story?",
  "Is the plot compelling and well-constructed? Do events make sense and lead to a satisfying resolution?",
  "Can I actually use what I learned? Are there concrete steps I can take?",
  "Does the author go deep enough? Are claims well-supported with examples and evidence?",
];

// Answer scale: 5 green, 4 yellow, 3 orange, 2 red, 1 purple, 0 grey
const SCORE_COLORS = { 5: "#4caf50", 4: "#f2c84b", 3: "#ff9a3c", 2: "#e5484d", 1: "#9b59d0", 0: "#8a8f98" };

// Small local vector drawings: no icon font, download or C++ dependency.
const GENRE_ICONS = {
  "Action": "<path d=\"m13 2-9 12h7l-1 8 10-13h-7z\"/>",
  "Classics": "<path d=\"m3 8 9-5 9 5M3 9h18M5 10v9m5-9v9m4-9v9m5-9v9M3 21h18\"/>",
  "Dystopia": "<path d=\"M3 21V10h5v11m0 0V3h8v18m0 0V8h5v13M2 21h20M11 7h2m-2 4h2m-2 4h2M4 3l2 3m14-3-2 3\"/>",
  "Educational": "<path d=\"m2 9 10-5 10 5-10 5zM6 11v6c3 3 9 3 12 0v-6m4-2v8\"/>",
  "Fantasy": "<path d=\"m4 20 12-12m-5-3 8 8M18 2v3m-1.5-1.5h3M5 4v4M3 6h4m12 11v4m-2-2h4M4 20l2-5 3 3z\"/>",
  "Fiction": "<path d=\"m3 11 9-8 9 8M5 10v11h14V10M9 21v-7h6v7\"/>",
  "History": "<path d=\"M7 3h12c3 0 3 5 0 5H7m0-5C4 3 4 6 4 8v10m3-15v15m0 0H4c-3 0-3 3 0 3h13c3 0 3-3 3-5V8M10 11h6m-6 3h6\"/>",
  "Horror": "<path d=\"M5 21V10a7 7 0 0 1 14 0v11l-3-2-4 2-4-2z\"/><circle cx=\"9\" cy=\"10\" r=\"1\"/><circle cx=\"15\" cy=\"10\" r=\"1\"/><path d=\"M10 15h4\"/>",
  "Mystery": "<circle cx=\"10\" cy=\"10\" r=\"7\"/><path d=\"m15 15 6 6M8 8a2 2 0 1 1 3 2c-1 0-1 1-1 2m0 2h.01\"/>",
  "Non-Fiction": "<path d=\"M4 3h12v18H4zM16 7h4v12c0 3-4 3-4 0M7 7h6M7 11h6m-6 4h6\"/>",
  "Romance": "<path d=\"M12 21 3.5 13C-3 6 6 0 12 7c6-7 15-1 8.5 6z\"/>",
  "Science Fiction": "<circle cx=\"12\" cy=\"12\" r=\"6\"/><ellipse cx=\"12\" cy=\"12\" rx=\"11\" ry=\"3\" transform=\"rotate(-28 12 12)\"/><path d=\"M19 3v3m-1.5-1.5h3\"/>",
  "Self Help": "<path d=\"M12 22V10M12 16C4 16 2 12 3 5c7 0 10 4 9 11zm0-4c0-7 3-10 9-10 0 7-3 10-9 10\"/>",
  "Thriller": "<ellipse cx=\"12\" cy=\"14\" rx=\"3\" ry=\"4\"/><circle cx=\"12\" cy=\"8\" r=\"2\"/><path d=\"M10 7 8 4m6 3 2-3M9 11 5 8 2 9m7 4-5-1-2 2m7 2-5 2-1 3m6-3-2 3v2m8-12 4-3 3 1m-7 4 5-1 2 2m-7 2 5 2 1 3m-6-3 2 3v2\"/>"
};

function genreIcon(genre) {
  const drawing = GENRE_ICONS[genre] || '<path d="M3 4h7l2 2 2-2h7v16h-7l-2 2-2-2H3zM12 6v16"/>';
  return `<svg class="genre-icon" style="${genre === "Thriller" ? "color:#ef4545" : ""}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${drawing}</svg>`;
}

// Sidebar symbols are independent of the title SVG drawings.
const GENRE_EMOJI = {
  "Action": "💥",
  "Classics": "🏛️",
  "Dystopia": "🏙️",
  "Educational": "🎓",
  "Fantasy": "🐉",
  "Fiction": "🏡",
  "History": "📜",
  "Horror": "👻",
  "Mystery": "🔍",
  "Non-Fiction": "📰",
  "Romance": "💌",
  "Science Fiction": "🪐",
  "Self Help": "🌱",
  "Thriller": "🕷️"
};
