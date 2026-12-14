let gameState = {
    energy: 0,
    totalEnergyEarned: 0,
    totalClicks: 0,
    cometsCaught: 0,
    bossesDefeated: 0,
    expeditionsDone: 0,
    crystals: 0,
    darkMatter: 0,
    soundEnabled: true,
    lastSaveTime: Date.now(),
    upgrades: { laser: 0, satellite: 0, station: 0, dyson: 0, blackhole: 0, multiverse: 0, architect: 0, matrix: 0},
    researches: [],
    unlockedAchievements: [],
    unlockedSkins: ['auto'],
    equippedSkin: 'auto',
    unlockedThemes: ['theme-default'],
    equippedTheme: 'theme-default',
    activeExpedition: null
};

let buyMultiplier = 1;
let frenzyTimeLeft = 0;
let activeBoss = null;
let bossCooldown = 0;

const planetRanks = [
    { req: 0, emoji: '🪨', name: 'Niveau 1 : Astéroïde Errant' },
    { req: 500, emoji: '🌑', name: 'Niveau 2 : Lune Stérile' },
    { req: 5000, emoji: '🔴', name: 'Niveau 3 : Planète Tellurique' },
    { req: 50000, emoji: '🌍', name: 'Niveau 4 : Monde Habité' },
    { req: 500000, emoji: '🪐', name: 'Niveau 5 : Géante Gazeuse' },
    { req: 5000000, emoji: '☀️', name: 'Niveau 6 : Étoile Brillante' },
    { req: 100000000, emoji: '🌟', name: 'Niveau 7 : Supernova Cosmique' }
];

const upgradesConfig = [
    { id: 'laser', name: '🔫 Laser Minier', desc: '+1 Énergie par clic', baseCost: 15, type: 'click', power: 1 },
    { id: 'satellite', name: '🛰️ Satellite Solaire', desc: '+2 Énergie / sec', baseCost: 50, type: 'auto', power: 2 },
    { id: 'station', name: '🚀 Station Orbitale', desc: '+14 Énergie / sec', baseCost: 300, type: 'auto', power: 14 },
    { id: 'dyson', name: '☀️ Sphère de Dyson', desc: '+95 Énergie / sec', baseCost: 2200, type: 'auto', power: 95 },
    { id: 'blackhole', name: '🌀 Extracteur Quantique', desc: '+650 Énergie / sec', baseCost: 16000, type: 'auto', power: 650 },
    { id: 'multiverse', name: '🌌 Portail Multivers', desc: '+4 500 Énergie / sec', baseCost: 120000, type: 'auto', power: 4500 },
    { id: 'architect', name: '🏛️ Architecte d’Univers', desc: '+2 500 000 Énergie / sec', baseCost: 75000000, type: 'auto', power: 2500000 },
    { id: 'matrix', name: '🧬 Matrice de Réalité', desc: '+25 000 000 Énergie / sec', baseCost: 800000000, type: 'auto', power: 25000000 }


];

const researchConfig = [
    { id: 'res_click2', name: '⚡ Surcharge des Lasers', desc: 'Double la puissance des clics (x2)', cost: 1000 },
    { id: 'res_crit', name: '🎯 Visée Quantique', desc: 'Chance de critique passe à 15% (x8)', cost: 5000 },
    { id: 'res_auto2', name: '🔋 Supraconducteurs', desc: 'Double la production auto (x2)', cost: 25000 },
    { id: 'res_comet', name: '☄️ Aimant à Comètes', desc: 'Comètes 2x plus fréquentes', cost: 75000 },
    { id: 'res_prestige', name: '🕳️ Maîtrise Gravitationnelle', desc: 'Matière Noire donne +25%', cost: 250000 }
];

const expeditionsConfig = [
    { id: 'exp_short', name: '🔭 Patrouille Lunaire', duration: 30, desc: '30 sec • Énergie + 2 💎', crystals: 2, mult: 40 },
    { id: 'exp_med', name: '🛸 Exploration Nébuleuse', duration: 120, desc: '2 min • Gros pactole + 5 💎', crystals: 5, mult: 180 },
    { id: 'exp_long', name: '🌌 Traversée du Vide', duration: 300, desc: '5 min • Énergie massive + 15 💎', crystals: 15, mult: 500 }
];

const planetSkinsConfig = [
    { id: 'auto', name: 'Évolution Auto', icon: '🪐', cost: 0 },
    { id: 'disco', name: 'Boule Disco', icon: '🪩', cost: 10 },
    { id: 'eye', name: 'Œil Cosmique', icon: '👁️', cost: 25 },
    { id: 'brain', name: 'Cerveau Galactique', icon: '🧠', cost: 50 },
    { id: 'crown', name: 'Couronne Stellaire', icon: '👑', cost: 100 }
];

const themesConfig = [
    { id: 'theme-default', name: 'Espace Profond', icon: '🌑', cost: 0 },
    { id: 'theme-nebula', name: 'Nébuleuse Violette', icon: '🟣', cost: 15 },
    { id: 'theme-supernova', name: 'Supernova Rouge', icon: '🔴', cost: 30 },
    { id: 'theme-matrix', name: 'Cyber Galaxie', icon: '🟢', cost: 60 }
];

const achievementsConfig = [
    { id: 'click1', name: 'Premier Pas', desc: 'Cliquer 1 fois', check: function(s) { return s.totalClicks >= 1; } },
    { id: 'click250', name: 'Doigt d’Acier', desc: 'Cliquer 250 fois', check: function(s) { return s.totalClicks >= 250; } },
    { id: 'energy1k', name: 'Batterie Chargée', desc: 'Générer 1 000 Énergies', check: function(s) { return s.totalEnergyEarned >= 1000; } },
    { id: 'energy1m', name: 'Empire Stellaire', desc: 'Générer 1 Million d’Énergies', check: function(s) { return s.totalEnergyEarned >= 1000000; } },
    { id: 'boss1', name: 'Chasseur de Léviathan', desc: 'Vaincre 1 Boss Spatial', check: function(s) { return s.bossesDefeated >= 1; } },
    { id: 'boss5', name: 'Fléau des Aliens', desc: 'Vaincre 5 Boss Spatiaux', check: function(s) { return s.bossesDefeated >= 5; } },
    { id: 'exp1', name: 'Capitaine de Flotte', desc: 'Terminer 1 Expédition', check: function(s) { return s.expeditionsDone >= 1; } },
    { id: 'skin1', name: 'Style Cosmique', desc: 'Acheter 1 Skin ou Thème', check: function(s) { return s.unlockedSkins.length > 1 || s.unlockedThemes.length > 1; } },
    { id: 'comet1', name: 'Chasseur d’Étoiles', desc: 'Attraper 1 Comète Dorée', check: function(s) { return s.cometsCaught >= 1; } },
    { id: 'res3', name: 'Savant Fou', desc: 'Débloquer 3 recherches', check: function(s) { return s.researches.length >= 3; } },
    { id: 'prestige1', name: 'Au-delà de l’Horizon', desc: 'Effectuer 1 Prestige', check: function(s) { return s.darkMatter >= 1; } },
    { id: 'prestige10', name: 'Seigneur du Vide', desc: 'Posséder 10 Matières Noires', check: function(s) { return s.darkMatter >= 10; } }
];