const petsConfig = [
    { id: 'pet_drone', name: '🤖 Mini-Drone', icon: '🤖', desc: '+25% Énergie / sec', cost: 15, epsMult: 1.25, epcMult: 1 },
    { id: 'pet_cat', name: '🐱 Chat Cosmique', icon: '🐱', desc: '+50% Énergie / clic', cost: 30, epsMult: 1, epcMult: 1.5 },
    { id: 'pet_phoenix', name: '🦅 Phénix Solaire', icon: '🦅', desc: '+60% Énergie / sec', cost: 65, epsMult: 1.6, epcMult: 1 },
    { id: 'pet_dragon', name: '🐲 Dragon du Vide', icon: '🐲', desc: 'x2 Clics & x2 Auto', cost: 150, epsMult: 2, epcMult: 2 }
];

const rivalsConfig = [
    { name: 'Empereur Zorg', score: 1e13 },
    { name: 'Reine Nébula', score: 5e11 },
    { name: 'Amiral Nova', score: 2e10 },
    { name: 'Commandant Rex', score: 1e9 },
    { name: 'Baron Astéro', score: 5e7 },
    { name: 'Pilote Vega', score: 2e6 },
    { name: 'Éclaireur Sol', score: 1e5 },
    { name: 'Cadet Luna', score: 5000 },
    { name: 'Recrue Mars', score: 500 }
];

const secretCodes = {
    'GALAXIE6': { crystals: 20, msg: '🎟️ Code GALAXIE6 : +20 Cristaux 💎 !' },
    'TIGRE': { crystals: 30, msg: '🐅 Code TIGRE : +30 Cristaux 💎 !' },
    'COSMOS': { crystals: 15, msg: '🌌 Code COSMOS : +15 Cristaux 💎 !' }
};

let coinPrice = 100;
let coinTrend = '➡️';

if (!gameState.unlockedPets) gameState.unlockedPets = [];
if (!gameState.equippedPet) gameState.equippedPet = null;
if (!gameState.astroCoins) gameState.astroCoins = 0;
if (!gameState.usedCodes) gameState.usedCodes = [];
if (!gameState.lastDailyClaim) gameState.lastDailyClaim = 0;

function getPetBonuses() {
    if (!gameState.equippedPet) return { epsMult: 1, epcMult: 1, label: 'Aucun' };
    const p = petsConfig.find(function(x) { return x.id === gameState.equippedPet; });
    return p ? { epsMult: p.epsMult, epcMult: p.epcMult, label: p.icon + ' ' + p.name } : { epsMult: 1, epcMult: 1, label: 'Aucun' };
}

const baseGetEPC = getEnergyPerClick;
getEnergyPerClick = function() {
    return baseGetEPC() * getPetBonuses().epcMult;
};

const baseGetEPS = getEnergyPerSecond;
getEnergyPerSecond = function() {
    return baseGetEPS() * getPetBonuses().epsMult;
};

function selectPet(pet) {
    if (gameState.unlockedPets.includes(pet.id)) {
        gameState.equippedPet = pet.id;
        saveGame();
        updateUI();
    } else if (gameState.crystals >= pet.cost) {
        gameState.crystals -= pet.cost;
        gameState.unlockedPets.push(pet.id);
        gameState.equippedPet = pet.id;
        playSound(760, 'sine', 0.25);
        showToast('🐾 Familier adopté : ' + pet.name);
        saveGame();
        updateUI();
    }
}

function initV6Features() {
    const petsList = document.getElementById('pets-list');
    petsConfig.forEach(function(pet) {
        const card = createEl('div', 'skin-card');
        card.id = 'pet-card-' + pet.id;
        card.addEventListener('click', function() { selectPet(pet); });
        card.appendChild(createEl('span', 'skin-icon', pet.icon));
        card.appendChild(createEl('span', 'skin-name', pet.name));
        card.appendChild(createEl('p', 'tab-desc', pet.desc));
        const p = createEl('span', 'skin-price', pet.cost + ' 💎');
        p.id = 'pet-price-' + pet.id;
        card.appendChild(p);
        petsList.appendChild(card);
    });
}

document.getElementById('buy-coin-1').addEventListener('click', function() {
    if (gameState.energy >= coinPrice) {
        gameState.energy -= coinPrice;
        gameState.astroCoins++;
        playSound(500, 'sine', 0.08);
        updateUI();
    }
});

document.getElementById('buy-coin-max').addEventListener('click', function() {
    const qty = Math.floor(gameState.energy / coinPrice);
    if (qty > 0) {
        gameState.energy -= qty * coinPrice;
        gameState.astroCoins += qty;
        playSound(560, 'sine', 0.12);
        updateUI();
    }
});

document.getElementById('sell-coin-all').addEventListener('click', function() {
    if (gameState.astroCoins > 0) {
        const gain = gameState.astroCoins * coinPrice;
        gameState.energy += gain;
        gameState.totalEnergyEarned += gain;
        gameState.astroCoins = 0;
        playSound(680, 'sine', 0.15);
        showToast('📈 Vendu pour +' + formatNumber(gain) + ' Énergie !');
        updateUI();
    }
});

document.getElementById('daily-btn').addEventListener('click', function() {
    const now = Date.now();
    const dayMs = 24 * 60 * 60 * 1000;
    if (now - gameState.lastDailyClaim >= dayMs) {
        gameState.lastDailyClaim = now;
        gameState.crystals += 10;
        playSound(820, 'sine', 0.3);
        showToast('🎁 Coffre quotidien ouvert : +10 Cristaux 💎 !');
        saveGame();
        updateUI();
    } else {
        const hrs = Math.ceil((dayMs - (now - gameState.lastDailyClaim)) / 3600000);
        showToast('⏳ Prochain coffre dans ' + hrs + 'h !');
    }
});

document.getElementById('code-btn').addEventListener('click', function() {
    const input = prompt('Entrez un code secret (ex: TIGRE, GALAXIE6, COSMOS) :');
    if (!input) return;
    const code = input.trim().toUpperCase();
    if (gameState.usedCodes.includes(code)) {
        showToast('❌ Code déjà utilisé !');
    } else if (secretCodes[code]) {
        gameState.usedCodes.push(code);
        gameState.crystals += secretCodes[code].crystals;
        playSound(880, 'sine', 0.3);
        showToast(secretCodes[code].msg);
        saveGame();
        updateUI();
    } else {
        showToast('❌ Code invalide.');
    }
});

function spawnMeteor() {
    const meteor = document.getElementById('danger-meteor');
    if (!meteor.classList.contains('hidden')) return;
    meteor.style.left = (15 + Math.random() * 70) + 'vw';
    meteor.style.top = (20 + Math.random() * 60) + 'vh';
    meteor.classList.remove('hidden');
    setTimeout(function() { meteor.classList.add('hidden'); }, 6000);
}

document.getElementById('danger-meteor').addEventListener('click', function() {
    this.classList.add('hidden');
    const bonus = Math.max(300, getEnergyPerSecond() * 25);
    gameState.energy += bonus;
    gameState.totalEnergyEarned += bonus;
    gameState.crystals += 1;
    playSound(700, 'triangle', 0.2);
    showToast('🛡️ Météorite détruite ! +' + formatNumber(bonus) + ' Énergie & +1 💎 !');
    updateUI();
});

const baseUpdateUI = updateUI;
updateUI = function() {
    baseUpdateUI();
    document.getElementById('pet-bonus').textContent = '🐾 Familier : ' + getPetBonuses().label;
    document.getElementById('coin-price').textContent = formatNumber(coinPrice);
    document.getElementById('coin-trend').textContent = coinTrend;
    document.getElementById('coin-owned').textContent = gameState.astroCoins;

    petsConfig.forEach(function(pet) {
        const card = document.getElementById('pet-card-' + pet.id);
        const priceEl = document.getElementById('pet-price-' + pet.id);
        if (!card) return;
        card.classList.toggle('equipped', gameState.equippedPet === pet.id);
        if (gameState.equippedPet === pet.id) priceEl.textContent = 'Équipé';
        else if (gameState.unlockedPets.includes(pet.id)) priceEl.textContent = 'Équiper';
        else priceEl.textContent = pet.cost + ' 💎';
    });

    const allPlayers = rivalsConfig.concat([{ name: 'Vous (Synox)', score: gameState.totalEnergyEarned, isPlayer: true }]);
    allPlayers.sort(function(a, b) { return b.score - a.score; });
    const lbList = document.getElementById('leaderboard-list');
    lbList.innerHTML = '';
    allPlayers.forEach(function(p, idx) {
        if (p.isPlayer) document.getElementById('rank-pos').textContent = idx + 1;
        const row = createEl('div', 'rank-row' + (p.isPlayer ? ' player' : ''));
        row.appendChild(createEl('span', '', '#' + (idx + 1) + ' ' + p.name));
        row.appendChild(createEl('span', '', formatNumber(p.score) + ' ⚡'));
        lbList.appendChild(row);
    });
};

setInterval(function() {
    const baseVal = Math.max(100, Math.floor(getEnergyPerSecond() * 5 + 100));
    const factor = 0.4 + Math.random() * 1.8;
    const newPrice = Math.max(20, Math.floor(baseVal * factor));
    coinTrend = newPrice > coinPrice ? '📈' : (newPrice < coinPrice ? '📉' : '➡️');
    coinPrice = newPrice;
    if (Math.random() < 0.08) spawnMeteor();
}, 5000);

initV6Features();
updateUI();
