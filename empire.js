const coloniesConfig = [
    { id: 'col_moon', name: '🌑 Base Lunaire', desc: '+0.1 💎/sec & +500 ⚡/sec', costEnergy: 50000, costCrystals: 10, eps: 500, cps: 0.1 },
    { id: 'col_mars', name: '🔴 Dôme Martien', desc: '+0.3 💎/sec & +5 000 ⚡/sec', costEnergy: 500000, costCrystals: 25, eps: 5000, cps: 0.3 },
    { id: 'col_venus', name: '🟡 Station Vénusienne', desc: '+0.8 💎/sec & +45 000 ⚡/sec', costEnergy: 5000000, costCrystals: 60, eps: 45000, cps: 0.8 },
    { id: 'col_jupiter', name: '🟠 Raffinerie Jovienne', desc: '+2.0 💎/sec & +400 000 ⚡/sec', costEnergy: 50000000, costCrystals: 150, eps: 400000, cps: 2.0 },
    { id: 'col_titan', name: '🟣 Citadelle de Titan', desc: '+5.0 💎/sec & +5 000 000 ⚡/sec', costEnergy: 500000000, costCrystals: 400, eps: 5000000, cps: 5.0 }
];

const relicsConfig = [
    { id: 'rel_hourglass', name: '⏳ Sablier d’Éternité', desc: 'Réduit de moitié le temps de recharge des pouvoirs', costEnergy: 250000, costCrystals: 20 },
    { id: 'rel_starheart', name: '💖 Cœur d’Étoile', desc: 'Double toute la production de votre galaxie (x2)', costEnergy: 2500000, costCrystals: 50 },
    { id: 'rel_infinity', name: '♾️ Couronne de l’Infini', desc: 'Triple les clics et les gains de Cristaux (x3)', costEnergy: 25000000, costCrystals: 120 }
];

let clickCombo = 1.0;
let lastClickTimestamp = 0;
let crystalFraction = 0;

if (!gameState.colonies) gameState.colonies = [];
if (!gameState.relics) gameState.relics = [];

const v6GetEPC = getEnergyPerClick;
getEnergyPerClick = function() {
    let val = v6GetEPC() * clickCombo;
    if (gameState.relics.includes('rel_starheart')) val *= 2;
    if (gameState.relics.includes('rel_infinity')) val *= 3;
    return val;
};

const v6GetEPS = getEnergyPerSecond;
getEnergyPerSecond = function() {
    let colEps = 0;
    for (let i = 0; i < coloniesConfig.length; i++) {
        if (gameState.colonies.includes(coloniesConfig[i].id)) colEps += coloniesConfig[i].eps;
    }
    let val = v6GetEPS() + colEps;
    if (gameState.relics.includes('rel_starheart')) val *= 2;
    return val;
};

document.getElementById('planet-btn').addEventListener('click', function() {
    const now = Date.now();
    if (now - lastClickTimestamp < 600) {
        clickCombo = Math.min(3.0, +(clickCombo + 0.1).toFixed(1));
    } else {
        clickCombo = 1.0;
    }
    lastClickTimestamp = now;
});

function colonizePlanet(col) {
    if (gameState.colonies.includes(col.id)) return;
    if (gameState.energy >= col.costEnergy && gameState.crystals >= col.costCrystals) {
        gameState.energy -= col.costEnergy;
        gameState.crystals -= col.costCrystals;
        gameState.colonies.push(col.id);
        playSound(740, 'sine', 0.3);
        showToast('🪐 Planète colonisée : ' + col.name + ' !');
        saveGame();
        updateUI();
    }
}

function forgeRelic(rel) {
    if (gameState.relics.includes(rel.id)) return;
    if (gameState.energy >= rel.costEnergy && gameState.crystals >= rel.costCrystals) {
        gameState.energy -= rel.costEnergy;
        gameState.crystals -= rel.costCrystals;
        gameState.relics.push(rel.id);
        playSound(880, 'sine', 0.35);
        showToast('⚗️ Relique forgée : ' + rel.name + ' !');
        saveGame();
        updateUI();
    }
}

function spawnMysteryPod() {
    const pod = document.getElementById('mystery-pod');
    if (!pod || !pod.classList.contains('hidden')) return;
    pod.style.left = (15 + Math.random() * 70) + 'vw';
    pod.style.top = (20 + Math.random() * 60) + 'vh';
    pod.classList.remove('hidden');
    setTimeout(function() { pod.classList.add('hidden'); }, 7000);
}

const mPod = document.getElementById('mystery-pod');
if (mPod) {
    mPod.addEventListener('click', function() {
        this.classList.add('hidden');
        const r = Math.random();
        playSound(850, 'sine', 0.3);
        if (r < 0.4) {
            const bonus = Math.max(1000, gameState.energy * 0.25);
            gameState.energy += bonus;
            gameState.totalEnergyEarned += bonus;
            showToast('🛸 Capsule Mystère : +25% d’Énergie (+' + formatNumber(bonus) + ') !');
        } else if (r < 0.75) {
            gameState.crystals += 8;
            showToast('🛸 Capsule Mystère : +8 Cristaux 💎 !');
        } else {
            overchargeCooldown = 0;
            warpCooldown = 0;
            bossCooldown = 0;
            showToast('🛸 Capsule Mystère : Tous vos pouvoirs sont rechargés !');
        }
        updateUI();
    });
}

function initV7Panels() {
    const colList = document.getElementById('colonies-list');
    if (colList) {
        coloniesConfig.forEach(function(col) {
            const card = createEl('div', 'upgrade-card locked');
            card.id = 'col-card-' + col.id;
            card.addEventListener('click', function() { colonizePlanet(col); });
            const info = createEl('div', 'upgrade-info');
            info.appendChild(createEl('h4', '', col.name));
            info.appendChild(createEl('p', '', col.desc));
            const meta = createEl('div', 'upgrade-meta');
            const costSpan = createEl('span', 'upgrade-cost', formatNumber(col.costEnergy) + ' ⚡ + ' + col.costCrystals + ' 💎');
            costSpan.id = 'col-cost-' + col.id;
            meta.appendChild(costSpan);
            card.appendChild(info);
            card.appendChild(meta);
            colList.appendChild(card);
        });
    }

    const relList = document.getElementById('relics-list');
    if (relList) {
        relicsConfig.forEach(function(rel) {
            const card = createEl('div', 'upgrade-card locked');
            card.id = 'rel-card-' + rel.id;
            card.addEventListener('click', function() { forgeRelic(rel); });
            const info = createEl('div', 'upgrade-info');
            info.appendChild(createEl('h4', '', rel.name));
            info.appendChild(createEl('p', '', rel.desc));
            const meta = createEl('div', 'upgrade-meta');
            const costSpan = createEl('span', 'upgrade-cost', formatNumber(rel.costEnergy) + ' ⚡ + ' + rel.costCrystals + ' 💎');
            costSpan.id = 'rel-cost-' + rel.id;
            meta.appendChild(costSpan);
            card.appendChild(info);
            card.appendChild(meta);
            relList.appendChild(card);
        });
    }
}

const v6UpdateUI = updateUI;
updateUI = function() {
    v6UpdateUI();
    const comboEl = document.getElementById('combo-display');
    if (comboEl) comboEl.textContent = '🔥 Combo : x' + clickCombo.toFixed(1);

    coloniesConfig.forEach(function(col) {
        const card = document.getElementById('col-card-' + col.id);
        if (!card) return;
        if (gameState.colonies.includes(col.id)) {
            card.className = 'upgrade-card colony-active';
            document.getElementById('col-cost-' + col.id).textContent = '✅ Colonisée';
        } else if (gameState.energy >= col.costEnergy && gameState.crystals >= col.costCrystals) {
            card.classList.remove('locked');
        } else {
            card.classList.add('locked');
        }
    });

    relicsConfig.forEach(function(rel) {
        const card = document.getElementById('rel-card-' + rel.id);
        if (!card) return;
        if (gameState.relics.includes(rel.id)) {
            card.className = 'upgrade-card purchased';
            document.getElementById('rel-cost-' + rel.id).textContent = '🏺 Forgée';
        } else if (gameState.energy >= rel.costEnergy && gameState.crystals >= rel.costCrystals) {
            card.classList.remove('locked');
        } else {
            card.classList.add('locked');
        }
    });
};

setInterval(function() {
    if (Date.now() - lastClickTimestamp > 1200 && clickCombo > 1.0) {
        clickCombo = Math.max(1.0, +(clickCombo - 0.2).toFixed(1));
    }

    let cps = 0;
    for (let i = 0; i < coloniesConfig.length; i++) {
        if (gameState.colonies.includes(coloniesConfig[i].id)) cps += coloniesConfig[i].cps;
    }
    if (gameState.relics.includes('rel_infinity')) cps *= 3;
    if (cps > 0) {
        crystalFraction += cps;
        if (crystalFraction >= 1) {
            const whole = Math.floor(crystalFraction);
            gameState.crystals += whole;
            crystalFraction -= whole;
        }
    }

    if (gameState.relics.includes('rel_hourglass')) {
        if (overchargeCooldown > 1) overchargeCooldown--;
        if (warpCooldown > 1) warpCooldown--;
    }

    if (Math.random() < 0.03) spawnMysteryPod();
}, 1000);

initV7Panels();
updateUI();