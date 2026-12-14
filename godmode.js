const wondersConfig = [
    { id: 'won_ring', name: '💍 Anneau-Monde', desc: 'x3 Production Globale une fois terminé (3 étapes)', baseEnergy: 1000000, baseCrystals: 30, mult: 3 },
    { id: 'won_brain', name: '🧠 Cerveau Matriochka', desc: 'x5 Clics & Auto une fois terminé (3 étapes)', baseEnergy: 25000000, baseCrystals: 80, mult: 5 },
    { id: 'won_engine', name: '🌟 Moteur Stellaire', desc: 'x10 Production Ultime une fois terminé (3 étapes)', baseEnergy: 500000000, baseCrystals: 200, mult: 10 }
];

const weatherTypes = [
    { id: 'calm', name: 'Ciel Calme (Normal)', epsMult: 1, epcMult: 1 },
    { id: 'meteor_shower', name: '🌠 Pluie d’Étoiles (Auto x2)', epsMult: 2, epcMult: 1 },
    { id: 'solar_storm', name: '☀️ Tempête Solaire (Clics x3)', epsMult: 1, epcMult: 3 },
    { id: 'cosmic_surge', name: '🌌 Alignement Galactique (Tout x2.5)', epsMult: 2.5, epcMult: 2.5 }
];

let currentWeather = weatherTypes[0];
let autoBuyEnabled = false;

if (!gameState.divineEssence) gameState.divineEssence = 0;
if (!gameState.wonders) gameState.wonders = { won_ring: 0, won_brain: 0, won_engine: 0 };

secretCodes['GOD10'] = { crystals: 50, msg: '👑 Code GOD10 : +50 Cristaux 💎 !' };

function getGodMultiplier() {
    let m = Math.pow(5, gameState.divineEssence || 0);
    for (let i = 0; i < wondersConfig.length; i++) {
        const w = wondersConfig[i];
        if ((gameState.wonders[w.id] || 0) >= 3) m *= w.mult;
    }
    return m;
}

const v7GetEPC = getEnergyPerClick;
getEnergyPerClick = function() {
    return v7GetEPC() * getGodMultiplier() * currentWeather.epcMult;
};

const v7GetEPS = getEnergyPerSecond;
getEnergyPerSecond = function() {
    return v7GetEPS() * getGodMultiplier() * currentWeather.epsMult;
};

function buildWonderStep(w) {
    const step = gameState.wonders[w.id] || 0;
    if (step >= 3) return;
    const reqE = w.baseEnergy * Math.pow(4, step);
    const reqC = w.baseCrystals * (step + 1);
    if (gameState.energy >= reqE && gameState.crystals >= reqC) {
        gameState.energy -= reqE;
        gameState.crystals -= reqC;
        gameState.wonders[w.id] = step + 1;
        playSound(860, 'sine', 0.35);
        showToast('🏛️ ' + w.name + ' : Étape ' + (step + 1) + '/3 construite !');
        saveGame();
        updateUI();
    }
}

document.getElementById('ascend-btn').addEventListener('click', function() {
    const gain = Math.floor(gameState.darkMatter / 10);
    if (gain < 1) return;
    if (confirm('Réaliser l’Ascendance Divine pour +' + gain + ' Essence(s) Divine(s) ✨ ? (Chaque Essence multiplie tout par x5 !)')) {
        gameState.divineEssence += gain;
        gameState.darkMatter = 0;
        gameState.energy = 0;
        Object.keys(gameState.upgrades).forEach(function(k) { gameState.upgrades[k] = 0; });
        playSound(950, 'sawtooth', 0.5);
        showToast('🧬 ASCENDANCE RÉUSSIE ! +' + gain + ' Essence Divine ✨ !');
        saveGame();
        updateUI();
    }
});

document.getElementById('roll-dice-btn').addEventListener('click', function() {
    if (gameState.crystals < 10) return;
    gameState.crystals -= 10;
    const d1 = Math.floor(Math.random() * 6) + 1;
    const d2 = Math.floor(Math.random() * 6) + 1;
    const disp = document.getElementById('dice-display');
    disp.textContent = '🎲 ' + d1 + ' & ' + d2;
    if (d1 === 6 && d2 === 6) {
        gameState.crystals += 50;
        playSound(900, 'sine', 0.3);
        showToast('🎲 DOUBLE 6 ! Jackpot de +50 Cristaux 💎 !');
    } else if (d1 + d2 >= 8) {
        gameState.crystals += 20;
        playSound(720, 'sine', 0.2);
        showToast('🎲 Gagné (' + (d1 + d2) + ') ! +20 Cristaux 💎 !');
    } else {
        playSound(200, 'sawtooth', 0.2);
        showToast('🎲 Perdu (' + (d1 + d2) + ')... Retentez votre chance !');
    }
    saveGame();
    updateUI();
});

document.getElementById('autobuy-toggle').addEventListener('click', function() {
    autoBuyEnabled = !autoBuyEnabled;
    this.textContent = autoBuyEnabled ? '🤖 Auto: ON' : '🤖 Auto: OFF';
    this.classList.toggle('autobuy-on', autoBuyEnabled);
});

function initV10Panels() {
    const wList = document.getElementById('wonders-list');
    wondersConfig.forEach(function(w) {
        const card = createEl('div', 'upgrade-card locked');
        card.id = 'won-card-' + w.id;
        card.addEventListener('click', function() { buildWonderStep(w); });
        const info = createEl('div', 'upgrade-info');
        info.appendChild(createEl('h4', '', w.name));
        info.appendChild(createEl('p', '', w.desc));
        const meta = createEl('div', 'upgrade-meta');
        const stepSpan = createEl('span', 'upgrade-count', '0/3');
        stepSpan.id = 'won-step-' + w.id;
        const costSpan = createEl('span', 'upgrade-cost', '');
        costSpan.id = 'won-cost-' + w.id;
        meta.appendChild(stepSpan);
        meta.appendChild(costSpan);
        card.appendChild(info);
        card.appendChild(meta);
        wList.appendChild(card);
    });
}

const v7UpdateUI = updateUI;
updateUI = function() {
    v7UpdateUI();
    document.getElementById('divine-count').textContent = gameState.divineEssence || 0;
    document.getElementById('divine-current').textContent = gameState.divineEssence || 0;
    document.getElementById('divine-mult').textContent = 'x' + formatNumber(Math.pow(5, gameState.divineEssence || 0));

    const divGain = Math.floor(gameState.darkMatter / 10);
    document.getElementById('divine-gain').textContent = divGain;
    const ascBtn = document.getElementById('ascend-btn');
    ascBtn.disabled = divGain < 1;

    document.getElementById('roll-dice-btn').disabled = gameState.crystals < 10;

    wondersConfig.forEach(function(w) {
        const step = gameState.wonders[w.id] || 0;
        const card = document.getElementById('won-card-' + w.id);
        if (!card) return;
        document.getElementById('won-step-' + w.id).textContent = step + '/3';
        if (step >= 3) {
            card.className = 'upgrade-card purchased';
            document.getElementById('won-cost-' + w.id).textContent = '🏛️ Achevée';
        } else {
            const reqE = w.baseEnergy * Math.pow(4, step);
            const reqC = w.baseCrystals * (step + 1);
            document.getElementById('won-cost-' + w.id).textContent = formatNumber(reqE) + ' ⚡ + ' + reqC + ' 💎';
            if (gameState.energy >= reqE && gameState.crystals >= reqC) card.classList.remove('locked');
            else card.classList.add('locked');
        }
    });
};

setInterval(function() {
    if (autoBuyEnabled && isFinite(gameState.energy)) {
        for (let i = 0; i < upgradesConfig.length; i++) {
            const upg = upgradesConfig[i];
            const cost = getBulkCost(upg, 1);
            if (isFinite(cost) && gameState.energy >= cost) {
                gameState.energy -= cost;
                gameState.upgrades[upg.id] = (gameState.upgrades[upg.id] || 0) + 1;
            }
        }
    }
}, 500);

setInterval(function() {
    currentWeather = weatherTypes[Math.floor(Math.random() * weatherTypes.length)];
    document.getElementById('weather-name').textContent = currentWeather.name;
    showToast('🌦️ Météo : ' + currentWeather.name);
}, 45000);

initV10Panels();
updateUI();
