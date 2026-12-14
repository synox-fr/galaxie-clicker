let mirrorDimension = false;
let oracleCooldown = 0;

if (!gameState.antimatter) gameState.antimatter = 0;
if (!gameState.guildMembers) gameState.guildMembers = 1;

secretCodes['OMEGA'] = { crystals: 100, msg: '👑 Code OMEGA : +100 Cristaux 💎 !' };

function getOmegaMultiplier() {
    const amBonus = 1 + (gameState.antimatter * 0.5);
    const guildBonus = 1 + ((gameState.guildMembers - 1) * 0.25);
    return amBonus * guildBonus;
}

const sciGetEPC = getEnergyPerClick;
getEnergyPerClick = function() {
    return sciGetEPC() * getOmegaMultiplier();
};

const sciGetEPS = getEnergyPerSecond;
getEnergyPerSecond = function() {
    return sciGetEPS() * getOmegaMultiplier();
};

document.getElementById('switch-dim-btn').addEventListener('click', function() {
    mirrorDimension = !mirrorDimension;
    document.body.style.filter = mirrorDimension ? 'hue-rotate(140deg)' : 'none';
    playSound(500, 'sawtooth', 0.3);
    showToast(mirrorDimension ? '🌀 Entrée dans l’Univers Miroir (Gain d’Antimatière ⚛️) !' : '🌌 Retour dans l’Univers Normal !');
    updateUI();
});

document.getElementById('oracle-btn').addEventListener('click', function() {
    if (oracleCooldown > 0) return;
    oracleCooldown = 90;
    const cards = [
        { name: '🌞 Le Soleil : +50 Cristaux 💎 !', fn: function() { gameState.crystals += 50; } },
        { name: '⚡ La Foudre : Surtension x25 pendant 25s !', fn: function() { frenzyTimeLeft = 25; frenzyMult = 25; } },
        { name: '🕳️ Le Néant : +5 Matières Noires !', fn: function() { gameState.darkMatter += 5; } },
        { name: '⚛️ L’Infini : +100 Antimatières ⚛️ !', fn: function() { gameState.antimatter += 100; } }
    ];
    const picked = cards[Math.floor(Math.random() * cards.length)];
    picked.fn();
    document.getElementById('oracle-card-text').textContent = picked.name;
    playSound(880, 'sine', 0.4);
    showToast('🔮 Prophétie : ' + picked.name);
    saveGame();
    updateUI();
});

document.getElementById('recruit-guild-btn').addEventListener('click', function() {
    if (gameState.guildMembers >= 20 || gameState.crystals < 25) return;
    gameState.crystals -= 25;
    gameState.guildMembers++;
    playSound(750, 'sine', 0.25);
    showToast('🛡️ Nouveau membre recruté (' + gameState.guildMembers + '/20) !');
    saveGame();
    updateUI();
});

const sciUpdateUI = updateUI;
updateUI = function() {
    sciUpdateUI();
    document.getElementById('dim-name').textContent = mirrorDimension ? 'Univers Miroir 🌀' : 'Univers Normal 🌌';
    document.getElementById('am-count').textContent = formatNumber(gameState.antimatter || 0);
    document.getElementById('am-mult').textContent = 'x' + formatNumber(getOmegaMultiplier());
    document.getElementById('guild-members').textContent = gameState.guildMembers || 1;
    document.getElementById('recruit-guild-btn').disabled = gameState.guildMembers >= 20 || gameState.crystals < 25;

    const oBtn = document.getElementById('oracle-btn');
    if (oracleCooldown > 0) {
        oBtn.disabled = true;
        oBtn.textContent = '⏳ Recharge (' + oracleCooldown + 's)';
    } else {
        oBtn.disabled = false;
        oBtn.textContent = '🃏 Tirer une Carte';
    }
};

setInterval(function() {
    if (oracleCooldown > 0) oracleCooldown--;
    if (mirrorDimension) {
        gameState.antimatter = (gameState.antimatter || 0) + ((gameState.guildMembers || 1) * 0.5);
    }
}, 1000);
// --- REPARATION DU CLIC SUR LA PLANETE ---
const oldPlanetBtn = document.getElementById('planet-btn');
const newPlanetBtn = oldPlanetBtn.cloneNode(true);
oldPlanetBtn.parentNode.replaceChild(newPlanetBtn, oldPlanetBtn);

newPlanetBtn.addEventListener('click', function(e) {
    let gain = getEnergyPerClick();
    if (!isFinite(gain) || isNaN(gain) || gain < 1) gain = 1;

    gameState.totalClicks = (gameState.totalClicks || 0) + 1;

    if (activeBoss) {
        activeBoss.hp -= gain;
        playSound(260, 'square', 0.06);
        spawnFloatingText(e.clientX, e.clientY, '-' + formatNumber(gain) + ' PV', false);
        if (activeBoss.hp <= 0) {
            gameState.crystals = (gameState.crystals || 0) + activeBoss.rewardCrystals;
            gameState.energy = (gameState.energy || 0) + (activeBoss.maxHp * 2);
            gameState.totalEnergyEarned = (gameState.totalEnergyEarned || 0) + (activeBoss.maxHp * 2);
            gameState.bossesDefeated = (gameState.bossesDefeated || 0) + 1;
            activeBoss = null;
            bossCooldown = 20;
            document.getElementById('boss-ui').classList.add('hidden');
            showToast('🏆 Boss vaincu !');
        }
    } else {
        if (mirrorDimension) {
            gameState.antimatter = (gameState.antimatter || 0) + (gameState.guildMembers || 1);
        }
        gameState.energy = (gameState.energy || 0) + gain;
        gameState.totalEnergyEarned = (gameState.totalEnergyEarned || 0) + gain;
        playSound(340, 'triangle', 0.07);
        spawnFloatingText(e.clientX, e.clientY, '+' + formatNumber(gain), false);
    }
    updateUI();
});

// --- CORRECTIF ISOLE ET INFAILLIBLE DU BOUTON MAX ---
(function() {
    let customMode = 1;

    function calcMax(upg) {
        const count = Number(gameState.upgrades[upg.id]) || 0;
        const base = Number(upg.baseCost) || 15;
        const energy = Number(gameState.energy) || 0;
        let qty = 0;
        let total = 0;

        while (qty < 10000) {
            const price = Math.floor(base * Math.pow(1.18, count + qty));
            if (!isFinite(price) || price <= 0) break;
            if (total + price <= energy) {
                total += price;
                qty++;
            } else {
                break;
            }
        }
        return {
            qty: qty,
            cost: qty > 0 ? total : Math.floor(base * Math.pow(1.18, count))
        };
    }

    function calcBulk(upg, qty) {
        const count = Number(gameState.upgrades[upg.id]) || 0;
        const base = Number(upg.baseCost) || 15;
        let total = 0;
        for (let i = 0; i < qty; i++) {
            const price = Math.floor(base * Math.pow(1.18, count + i));
            if (!isFinite(price)) return Infinity;
            total += price;
        }
        return total;
    }

    document.querySelectorAll('.mult-btn').forEach(function(btn) {
        if (btn.id === 'autobuy-toggle') return;
        const cleanBtn = btn.cloneNode(true);
        btn.parentNode.replaceChild(cleanBtn, btn);

        cleanBtn.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            document.querySelectorAll('.mult-btn').forEach(function(b) {
                if (b.id !== 'autobuy-toggle') b.classList.remove('active');
            });
            cleanBtn.classList.add('active');
            customMode = cleanBtn.dataset.mult === 'max' ? 'max' : parseInt(cleanBtn.dataset.mult, 10);
            buyMultiplier = customMode;
            renderCleanShop();
        });
    });

    upgradesConfig.forEach(function(upg) {
        const oldCard = document.getElementById('upg-card-' + upg.id);
        if (!oldCard) return;
        const cleanCard = oldCard.cloneNode(true);
        oldCard.parentNode.replaceChild(cleanCard, oldCard);

        cleanCard.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            let qty = 1;
            let cost = 0;

            if (customMode === 'max') {
                const info = calcMax(upg);
                qty = info.qty;
                cost = info.cost;
            } else {
                qty = customMode;
                cost = calcBulk(upg, qty);
            }

            if (qty >= 1 && gameState.energy >= cost && isFinite(cost)) {
                gameState.energy -= cost;
                gameState.upgrades[upg.id] = (Number(gameState.upgrades[upg.id]) || 0) + qty;
                playSound(520, 'sine', 0.12);
                renderCleanShop();
                updateUI();
                saveGame();
            }
        });
    });

    function renderCleanShop() {
        upgradesConfig.forEach(function(upg) {
            const card = document.getElementById('upg-card-' + upg.id);
            const costEl = document.getElementById('upg-cost-' + upg.id);
            const countEl = document.getElementById('upg-count-' + upg.id);
            if (!card || !costEl || !countEl) return;

            countEl.textContent = Number(gameState.upgrades[upg.id]) || 0;

            if (customMode === 'max') {
                const info = calcMax(upg);
                const showQty = Math.max(1, info.qty);
                costEl.textContent = '(x' + showQty + ') ⚡ ' + formatNumber(info.cost);
                card.classList.toggle('locked', info.qty < 1);
            } else {
                const cost = calcBulk(upg, customMode);
                costEl.textContent = (customMode > 1 ? '(x' + customMode + ') ' : '') + '⚡ ' + formatNumber(cost);
                card.classList.toggle('locked', gameState.energy < cost);
            }
        });
    }

    setInterval(renderCleanShop, 100);
})();

saveGame();
updateUI();