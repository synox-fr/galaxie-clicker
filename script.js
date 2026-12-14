const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
var overchargeTimeLeft = 0;
var overchargeCooldown = 0;
var warpCooldown = 0;
var frenzyMult = 7;
var isSpinning = false;
if (!gameState.questLevels) gameState.questLevels = { click: 1, energy: 1, boss: 1 };
if (!gameState.questsDone) gameState.questsDone = 0;
function playSound(freq, type, duration) {
    if (!type) type = 'sine';
    if (!duration) duration = 0.08;
    if (!gameState.soundEnabled) return;
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + duration);
}

function createEl(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
}

function getPrestigeMultiplier() {
    const perMatter = gameState.researches.includes('res_prestige') ? 0.25 : 0.15;
    return 1 + (gameState.darkMatter * perMatter);
}

function getFrenzyMultiplier() { return frenzyTimeLeft > 0 ? frenzyMult : 1; }

function getEnergyPerClick() {
    let base = 1 + ((gameState.upgrades.laser || 0) * 1);
    if (gameState.researches.includes('res_click2')) base *= 2;
    if (gameState.researches.includes('res_click5')) base *= 5;
    if (overchargeTimeLeft > 0) base *= 5;
    return base * getPrestigeMultiplier() * getFrenzyMultiplier();
}

function getEnergyPerSecond() {
    let eps = 0;
    for (let i = 0; i < upgradesConfig.length; i++) {
        if (upgradesConfig[i].type === 'auto') eps += (gameState.upgrades[upgradesConfig[i].id] || 0) * upgradesConfig[i].power;
    }
    if (gameState.researches.includes('res_auto2')) eps *= 2;
    if (gameState.researches.includes('res_auto3')) eps *= 3;
    return eps * getPrestigeMultiplier() * getFrenzyMultiplier();
}

function getBulkCost(upg, qty) {
    const startCount = gameState.upgrades[upg.id] || 0;
    let total = 0;
    for (let i = 0; i < qty; i++) {
        const next = Math.floor(upg.baseCost * Math.pow(1.18, startCount + i));
        if (!isFinite(next)) return Infinity;
        total += next;
    }
    return total;
}

function getMaxAffordable(upg) {
    if (!isFinite(gameState.energy) || isNaN(gameState.energy) || gameState.energy <= 0) {
        return { qty: 0, cost: getBulkCost(upg, 1) };
    }
    let qty = 0;
    let total = 0;
    const startCount = gameState.upgrades[upg.id] || 0;
    while (qty < 500) {
        const nextCost = Math.floor(upg.baseCost * Math.pow(1.18, startCount + qty));
        if (!isFinite(nextCost) || nextCost <= 0) break;
        if (total + nextCost <= gameState.energy) {
            total += nextCost;
            qty++;
        } else {
            break;
        }
    }
    return { qty: qty, cost: total };
}

function formatNumber(num) {
    if (isNaN(num)) return '0';
    if (!isFinite(num)) return '9.99e308';
    if (num === 0) return '0';
    if (num < 1000) return Math.floor(num).toString();
    return num.toExponential(2).replace('+', '');
}

function triggerClick(x, y, isAuto) {
    let gain = getEnergyPerClick();
    const critChance = gameState.researches.includes('res_crit') ? 0.15 : 0.05;
    const critMult = gameState.researches.includes('res_crit') ? 8 : 5;
    const isCrit = !isAuto && Math.random() < critChance;
    if (isCrit) gain *= critMult;
    if (!isAuto) gameState.totalClicks++;

    if (activeBoss) {
        activeBoss.hp -= gain;
        if (!isAuto) {
            playSound(isCrit ? 550 : 260, 'square', 0.06);
            spawnFloatingText(x, y, (isCrit ? 'CRIT -' : '-') + formatNumber(gain) + ' PV', isCrit);
        }
        if (activeBoss.hp <= 0) {
            const crystalsWon = activeBoss.rewardCrystals;
            const energyWon = activeBoss.maxHp * 2;
            gameState.crystals += crystalsWon;
            gameState.energy += energyWon;
            gameState.totalEnergyEarned += energyWon;
            gameState.bossesDefeated++;
            activeBoss = null;
            bossCooldown = 20;
            document.getElementById('boss-ui').classList.add('hidden');
            playSound(780, 'sine', 0.35);
            showToast('🏆 Boss vaincu ! +' + crystalsWon + ' 💎');
            saveGame();
        }
    } else {
        gameState.energy += gain;
        gameState.totalEnergyEarned += gain;
        if (!isAuto) {
            playSound(isCrit ? 600 : 320 + Math.random() * 80, isCrit ? 'sawtooth' : 'triangle', 0.07);
            spawnFloatingText(x, y, (isCrit ? 'CRITIQUE! +' : '+') + formatNumber(gain), isCrit);
        }
    }
    updateUI();
}
document.getElementById('planet-btn').addEventListener('click', function(e) { triggerClick(e.clientX, e.clientY, false); });

document.getElementById('skill-overcharge').addEventListener('click', function() {
    if (overchargeCooldown > 0 || overchargeTimeLeft > 0) return;
    overchargeTimeLeft = 15;
    overchargeCooldown = 60;
    playSound(650, 'sawtooth', 0.25);
    showToast('⚡ Clics x5 activés pendant 15s !');
    updateUI();
});

document.getElementById('skill-warp').addEventListener('click', function() {
    if (warpCooldown > 0) return;
    const gain = Math.max(500, getEnergyPerSecond() * 60);
    gameState.energy += gain;
    gameState.totalEnergyEarned += gain;
    warpCooldown = 90;
    playSound(720, 'sine', 0.3);
    showToast('⏩ Distorsion : +' + formatNumber(gain) + ' Énergie !');
    updateUI();
});

document.getElementById('summon-boss-btn').addEventListener('click', function() {
    if (activeBoss || bossCooldown > 0) return;
    const bossLevel = gameState.bossesDefeated + 1;
    const maxHp = Math.floor(Math.max(150, getEnergyPerClick() * 35) * Math.pow(1.35, bossLevel - 1));
    const names = ['👾 Croiseur Alien', '🐉 Dragon Solaire', '🤖 Titan Mécanique', '🐙 Léviathan du Vide'];
    activeBoss = { name: names[(bossLevel - 1) % names.length] + ' Niv.' + bossLevel, hp: maxHp, maxHp: maxHp, timeLeft: 30, rewardCrystals: 3 + bossLevel };
    document.getElementById('boss-ui').classList.remove('hidden');
    playSound(180, 'sawtooth', 0.3);
    showToast('⚔️ ' + activeBoss.name + ' attaque !');
    updateUI();
});

function buyUpgrade(id) {
    const upg = upgradesConfig.find(function(u) { return u.id === id; });
    if (!upg) return;
    let qty = 1;
    let cost = 0;
    if (buyMultiplier === 'max') {
        const maxInfo = getMaxAffordable(upg);
        qty = maxInfo.qty;
        cost = maxInfo.cost;
    } else {
        qty = buyMultiplier;
        cost = getBulkCost(upg, qty);
    }
    if (qty >= 1 && gameState.energy >= cost && isFinite(cost)) {
        gameState.energy -= cost;
        gameState.upgrades[id] = (gameState.upgrades[id] || 0) + qty;
        playSound(520, 'sine', 0.12);
        updateUI();
        saveGame();
    }
}

function buyResearch(id) {
    if (gameState.researches.includes(id)) return;
    const res = researchConfig.find(function(r) { return r.id === id; });
    if (gameState.energy >= res.cost) {
        gameState.energy -= res.cost;
        gameState.researches.push(id);
        playSound(680, 'sine', 0.2);
        showToast('🔬 Recherche : ' + res.name);
        updateUI();
        saveGame();
    }
}

function getQuestData(type) {
    const lvl = gameState.questLevels[type] || 1;
    if (type === 'click') {
        const target = lvl * 100;
        return { title: '🖱️ Maître du Clic (Niv.' + lvl + ')', desc: 'Atteindre ' + target + ' clics totaux', current: gameState.totalClicks, target: target, reward: 2 + lvl };
    } else if (type === 'energy') {
        const target = Math.floor(1000 * Math.pow(5, lvl - 1));
        return { title: '⚡ Collecteur Cosmique (Niv.' + lvl + ')', desc: 'Générer ' + formatNumber(target) + ' Énergie totale', current: gameState.totalEnergyEarned, target: target, reward: 3 + lvl };
    } else {
        const target = lvl * 2;
        return { title: '⚔️ Chasseur de Boss (Niv.' + lvl + ')', desc: 'Vaincre ' + target + ' Boss Spatiaux', current: gameState.bossesDefeated, target: target, reward: 4 + lvl };
    }
}

function claimQuest(type) {
    const q = getQuestData(type);
    if (q.current >= q.target) {
        gameState.crystals += q.reward;
        gameState.questsDone++;
        gameState.questLevels[type]++;
        playSound(820, 'sine', 0.25);
        showToast('📋 Quête validée ! +' + q.reward + ' 💎');
        saveGame();
        updateUI();
    }
}

document.getElementById('spin-wheel-btn').addEventListener('click', function() {
    if (isSpinning || gameState.crystals < 5) return;
    gameState.crystals -= 5;
    isSpinning = true;
    const icons = ['⚡', '💎', '☄️', '🕳️', '🚀'];
    const display = document.getElementById('wheel-display');
    let ticks = 0;
    const spinInt = setInterval(function() {
        display.textContent = icons[ticks % icons.length];
        playSound(300 + ticks * 25, 'sine', 0.05);
        ticks++;
        if (ticks >= 16) {
            clearInterval(spinInt);
            isSpinning = false;
            const roll = Math.random();
            if (roll < 0.35) {
                const win = Math.max(1000, getEnergyPerSecond() * 120);
                gameState.energy += win;
                gameState.totalEnergyEarned += win;
                display.textContent = '⚡';
                showToast('🎰 Jackpot Énergie : +' + formatNumber(win) + ' !');
            } else if (roll < 0.65) {
                gameState.crystals += 12;
                display.textContent = '💎';
                showToast('🎰 Jackpot Cristaux : +12 💎 !');
            } else if (roll < 0.9) {
                frenzyTimeLeft = 20;
                frenzyMult = 10;
                display.textContent = '☄️';
                showToast('🎰 Méga Frénésie x10 pendant 20s !');
            } else {
                gameState.darkMatter += 1;
                display.textContent = '🕳️';
                showToast('🎰 INCROYABLE ! +1 Matière Noire gratuite !');
            }
            saveGame();
            updateUI();
        }
    }, 80);
});

function startOrClaimExpedition(exp) {
    const now = Date.now();
    if (!gameState.activeExpedition) {
        gameState.activeExpedition = { id: exp.id, endTime: now + (exp.duration * 1000) };
        playSound(440, 'sine', 0.15);
        showToast('🛸 Flotte envoyée en mission !');
        saveGame();
        updateUI();
    } else if (gameState.activeExpedition.id === exp.id && now >= gameState.activeExpedition.endTime) {
        const energyReward = Math.max(250, getEnergyPerSecond() * exp.mult);
        gameState.energy += energyReward;
        gameState.totalEnergyEarned += energyReward;
        gameState.crystals += exp.crystals;
        gameState.expeditionsDone++;
        gameState.activeExpedition = null;
        playSound(800, 'sine', 0.3);
        showToast('🎁 Récolté : +' + formatNumber(energyReward) + ' et +' + exp.crystals + ' 💎');
        saveGame();
        updateUI();
    }
}

function selectSkin(skin) {
    if (gameState.unlockedSkins.includes(skin.id)) { gameState.equippedSkin = skin.id; saveGame(); updateUI(); }
    else if (gameState.crystals >= skin.cost) {
        gameState.crystals -= skin.cost;
        gameState.unlockedSkins.push(skin.id);
        gameState.equippedSkin = skin.id;
        playSound(700, 'sine', 0.2);
        showToast('🎨 Skin équipé : ' + skin.name);
        saveGame();
        updateUI();
    }
}

function selectTheme(theme) {
    if (gameState.unlockedThemes.includes(theme.id)) { gameState.equippedTheme = theme.id; document.body.className = theme.id; saveGame(); updateUI(); }
    else if (gameState.crystals >= theme.cost) {
        gameState.crystals -= theme.cost;
        gameState.unlockedThemes.push(theme.id);
        gameState.equippedTheme = theme.id;
        document.body.className = theme.id;
        playSound(700, 'sine', 0.2);
        showToast('🌌 Thème appliqué : ' + theme.name);
        saveGame();
        updateUI();
    }
}

document.getElementById('prestige-btn').addEventListener('click', function() {
    const potentialGain = Math.floor(gameState.energy / 100000);
    if (potentialGain < 1 || !isFinite(potentialGain)) return;
    if (confirm('Absorber votre galaxie pour gagner ' + formatNumber(potentialGain) + ' Matière(s) Noire(s) ?')) {
        gameState.darkMatter += potentialGain;
        gameState.energy = 0;
        Object.keys(gameState.upgrades).forEach(function(k) { gameState.upgrades[k] = 0; });
        playSound(150, 'sawtooth', 0.4);
        showToast('🌌 Prestige réussi ! +' + formatNumber(potentialGain) + ' Matière(s) Noire(s)');
        updateUI();
        saveGame();
    }
});

function spawnFloatingText(x, y, text, isCrit) {
    // Ajoute un "!" sur les coups critiques pour plus d'impact
    const displayText = isCrit ? `${text} !` : text;
    const el = createEl('div', 'floating-text' + (isCrit ? ' crit' : ''), displayText);

    // Dispersion aléatoire (-20px à +20px) pour éviter que les chiffres se superposent
    const offsetX = (Math.random() - 0.5) * 40;
    const offsetY = (Math.random() - 0.5) * 20;
    
    // Légère inclinaison aléatoire (-10° à +10°)
    const randomRotate = (Math.random() - 0.5) * 20;
    el.style.setProperty('--rot', `${randomRotate}deg`);

    el.style.left = (x - 25 + offsetX) + 'px';
    el.style.top = (y - 20 + offsetY) + 'px';

    document.body.appendChild(el);
    setTimeout(() => el.remove(), 900);
}

function showToast(message) {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.classList.add('show');
    setTimeout(function() { toast.classList.remove('show'); }, 3500);
}

function spawnComet() {
    const comet = document.getElementById('golden-comet');
    if (!comet.classList.contains('hidden')) return;
    comet.style.left = (10 + Math.random() * 75) + 'vw';
    comet.style.top = (15 + Math.random() * 65) + 'vh';
    comet.classList.remove('hidden');
    setTimeout(function() { comet.classList.add('hidden'); }, 8000);
}

document.getElementById('golden-comet').addEventListener('click', function() {
    this.classList.add('hidden');
    gameState.cometsCaught++;
    frenzyTimeLeft = 15;
    frenzyMult = 7;
    playSound(880, 'sine', 0.3);
    showToast('☄️ Comète attrapée ! Production x7 pendant 15s !');
    updateUI();
});
function initAllPanels() {
    const shopList = document.getElementById('upgrades-list');
    upgradesConfig.forEach(function(upg) {
        const card = createEl('div', 'upgrade-card locked');
        card.id = 'upg-card-' + upg.id;
        card.addEventListener('click', function() { buyUpgrade(upg.id); });
        const info = createEl('div', 'upgrade-info');
        info.appendChild(createEl('h4', '', upg.name));
        info.appendChild(createEl('p', '', upg.desc));
        const meta = createEl('div', 'upgrade-meta');
        const countSpan = createEl('span', 'upgrade-count', '0');
        countSpan.id = 'upg-count-' + upg.id;
        const costSpan = createEl('span', 'upgrade-cost', '⚡ ' + formatNumber(upg.baseCost));
        costSpan.id = 'upg-cost-' + upg.id;
        meta.appendChild(countSpan);
        meta.appendChild(costSpan);
        card.appendChild(info);
        card.appendChild(meta);
        shopList.appendChild(card);
    });

    const labList = document.getElementById('research-list');
    researchConfig.forEach(function(res) {
        const card = createEl('div', 'upgrade-card locked');
        card.id = 'res-card-' + res.id;
        card.addEventListener('click', function() { buyResearch(res.id); });
        const info = createEl('div', 'upgrade-info');
        info.appendChild(createEl('h4', '', res.name));
        info.appendChild(createEl('p', '', res.desc));
        const meta = createEl('div', 'upgrade-meta');
        const costSpan = createEl('span', 'upgrade-cost', '⚡ ' + formatNumber(res.cost));
        costSpan.id = 'res-cost-' + res.id;
        meta.appendChild(costSpan);
        card.appendChild(info);
        card.appendChild(meta);
        labList.appendChild(card);
    });

    const questsList = document.getElementById('quests-list');
    const questTypes = ['click', 'energy', 'boss'];
    for (let i = 0; i < questTypes.length; i++) {
        const type = questTypes[i];
        const card = createEl('div', 'upgrade-card');
        const info = createEl('div', 'upgrade-info');
        const title = createEl('h4', '', '');
        title.id = 'quest-title-' + type;
        const desc = createEl('p', '', '');
        desc.id = 'quest-desc-' + type;
        info.appendChild(title);
        info.appendChild(desc);
        const btn = createEl('button', 'exp-btn', 'En cours');
        btn.id = 'quest-btn-' + type;
        btn.addEventListener('click', function() { claimQuest(type); });
        card.appendChild(info);
        card.appendChild(btn);
        questsList.appendChild(card);
    }

    const expList = document.getElementById('expeditions-list');
    expeditionsConfig.forEach(function(exp) {
        const card = createEl('div', 'upgrade-card');
        const info = createEl('div', 'upgrade-info');
        info.appendChild(createEl('h4', '', exp.name));
        info.appendChild(createEl('p', '', exp.desc));
        const btn = createEl('button', 'exp-btn', 'Lancer');
        btn.id = 'exp-btn-' + exp.id;
        btn.addEventListener('click', function() { startOrClaimExpedition(exp); });
        card.appendChild(info);
        card.appendChild(btn);
        expList.appendChild(card);
    });

    const skinsList = document.getElementById('planet-skins-list');
    planetSkinsConfig.forEach(function(skin) {
        const card = createEl('div', 'skin-card');
        card.id = 'skin-card-' + skin.id;
        card.addEventListener('click', function() { selectSkin(skin); });
        card.appendChild(createEl('span', 'skin-icon', skin.icon));
        card.appendChild(createEl('span', 'skin-name', skin.name));
        const p = createEl('span', 'skin-price', skin.cost + ' 💎');
        p.id = 'skin-price-' + skin.id;
        card.appendChild(p);
        skinsList.appendChild(card);
    });

    const themesList = document.getElementById('themes-list');
    themesConfig.forEach(function(theme) {
        const card = createEl('div', 'skin-card');
        card.id = 'theme-card-' + theme.id;
        card.addEventListener('click', function() { selectTheme(theme); });
        card.appendChild(createEl('span', 'skin-icon', theme.icon));
        card.appendChild(createEl('span', 'skin-name', theme.name));
        const p = createEl('span', 'skin-price', theme.cost + ' 💎');
        p.id = 'theme-price-' + theme.id;
        card.appendChild(p);
        themesList.appendChild(card);
    });

    const achList = document.getElementById('achievements-list');
    achievementsConfig.forEach(function(ach) {
        const card = createEl('div', 'ach-card');
        card.id = 'ach-card-' + ach.id;
        const title = createEl('strong', '', '🔒 ' + ach.name);
        title.id = 'ach-title-' + ach.id;
        card.appendChild(title);
        card.appendChild(createEl('p', '', ach.desc));
        achList.appendChild(card);
    });
}

function updateUI() {
    document.getElementById('score').textContent = formatNumber(gameState.energy) + ' Énergie';
    document.getElementById('eps').textContent = formatNumber(getEnergyPerSecond()) + ' Énergie / sec';
    document.getElementById('epc').textContent = formatNumber(getEnergyPerClick()) + ' Énergie / clic';
    document.getElementById('crystals-count').textContent = gameState.crystals;
    document.getElementById('dm-count').textContent = formatNumber(gameState.darkMatter);

    let currentRank = planetRanks[0];
    for (let i = 0; i < planetRanks.length; i++) {
        if (gameState.totalEnergyEarned >= planetRanks[i].req) currentRank = planetRanks[i];
    }
    document.getElementById('planet-rank').textContent = currentRank.name;

    const planetBtn = document.getElementById('planet-btn');
    if (activeBoss) {
        planetBtn.textContent = '👾';
        document.getElementById('boss-name').textContent = activeBoss.name;
        document.getElementById('boss-timer').textContent = '⏱️ ' + activeBoss.timeLeft + 's';
        document.getElementById('boss-hp-fill').style.width = Math.max(0, (activeBoss.hp / activeBoss.maxHp) * 100) + '%';
        document.getElementById('boss-hp-text').textContent = formatNumber(Math.max(0, activeBoss.hp)) + ' / ' + formatNumber(activeBoss.maxHp) + ' PV';
    } else if (gameState.equippedSkin === 'auto') {
        planetBtn.textContent = currentRank.emoji;
    } else {
        const sk = planetSkinsConfig.find(function(s) { return s.id === gameState.equippedSkin; });
        planetBtn.textContent = sk ? sk.icon : currentRank.emoji;
    }

    const ocBtn = document.getElementById('skill-overcharge');
    if (overchargeTimeLeft > 0) { ocBtn.disabled = true; ocBtn.textContent = '⚡ Actif (' + overchargeTimeLeft + 's)'; }
    else if (overchargeCooldown > 0) { ocBtn.disabled = true; ocBtn.textContent = '⚡ ' + overchargeCooldown + 's'; }
    else { ocBtn.disabled = false; ocBtn.textContent = '⚡ Clics x5'; }

    const warpBtn = document.getElementById('skill-warp');
    if (warpCooldown > 0) { warpBtn.disabled = true; warpBtn.textContent = '⏩ ' + warpCooldown + 's'; }
    else { warpBtn.disabled = false; warpBtn.textContent = '⏩ Distorsion'; }

    const bossBtn = document.getElementById('summon-boss-btn');
    if (activeBoss) { bossBtn.disabled = true; bossBtn.textContent = '⚔️ Combat !'; }
    else if (bossCooldown > 0) { bossBtn.disabled = true; bossBtn.textContent = '⏳ ' + bossCooldown + 's'; }
    else { bossBtn.disabled = false; bossBtn.textContent = '⚔️ Boss (💎)'; }

    const wheelBtn = document.getElementById('spin-wheel-btn');
    wheelBtn.disabled = isSpinning || gameState.crystals < 5;

    const perMatter = gameState.researches.includes('res_prestige') ? 25 : 15;
    const prestigeEl = document.getElementById('prestige-bonus');
    if (gameState.darkMatter > 0) {
        prestigeEl.classList.remove('hidden');
        prestigeEl.textContent = 'Bonus Prestige : +' + formatNumber(gameState.darkMatter * perMatter) + '%';
    }

    const prestigeGain = Math.floor(gameState.energy / 100000);
    document.getElementById('prestige-gain').textContent = formatNumber(prestigeGain);
    const prestigeBtn = document.getElementById('prestige-btn');
    prestigeBtn.disabled = prestigeGain < 1 || !isFinite(prestigeGain);
    prestigeBtn.textContent = (prestigeGain >= 1 && isFinite(prestigeGain)) ? 'Activer le Trou Noir (+' + formatNumber(prestigeGain) + ' Matière Noire)' : 'Activer le Trou Noir (Req: 100 k)';

    upgradesConfig.forEach(function(upg) {
        const card = document.getElementById('upg-card-' + upg.id);
        const costEl = document.getElementById('upg-cost-' + upg.id);
        document.getElementById('upg-count-' + upg.id).textContent = gameState.upgrades[upg.id] || 0;
        if (buyMultiplier === 'max') {
            const maxInfo = getMaxAffordable(upg);
            const displayQty = Math.max(1, maxInfo.qty);
            const displayCost = maxInfo.qty > 0 ? maxInfo.cost : getBulkCost(upg, 1);
            costEl.textContent = '(x' + displayQty + ') ⚡ ' + formatNumber(displayCost);
            card.classList.toggle('locked', maxInfo.qty < 1);
        } else {
            const cost = getBulkCost(upg, buyMultiplier);
            costEl.textContent = (buyMultiplier > 1 ? '(x' + buyMultiplier + ') ' : '') + '⚡ ' + formatNumber(cost);
            card.classList.toggle('locked', gameState.energy < cost);
        }
    });

    researchConfig.forEach(function(res) {
        const card = document.getElementById('res-card-' + res.id);
        if (gameState.researches.includes(res.id)) { card.className = 'upgrade-card purchased'; document.getElementById('res-cost-' + res.id).textContent = '✅ Acquis'; }
        else if (gameState.energy >= res.cost) card.classList.remove('locked');
        else card.classList.add('locked');
    });

    const qTypes = ['click', 'energy', 'boss'];
    for (let i = 0; i < qTypes.length; i++) {
        const type = qTypes[i];
        const q = getQuestData(type);
        document.getElementById('quest-title-' + type).textContent = q.title;
        document.getElementById('quest-desc-' + type).textContent = q.desc + ' (' + formatNumber(Math.min(q.current, q.target)) + '/' + formatNumber(q.target) + ')';
        const btn = document.getElementById('quest-btn-' + type);
        if (q.current >= q.target) { btn.disabled = false; btn.className = 'exp-btn ready'; btn.textContent = 'Réclamer +' + q.reward + ' 💎'; }
        else { btn.disabled = true; btn.className = 'exp-btn'; btn.textContent = 'En cours'; }
    }

    const now = Date.now();
    expeditionsConfig.forEach(function(exp) {
        const btn = document.getElementById('exp-btn-' + exp.id);
        if (!gameState.activeExpedition) { btn.disabled = false; btn.className = 'exp-btn'; btn.textContent = 'Lancer'; }
        else if (gameState.activeExpedition.id === exp.id) {
            const rem = Math.ceil((gameState.activeExpedition.endTime - now) / 1000);
            if (rem <= 0) { btn.disabled = false; btn.className = 'exp-btn ready'; btn.textContent = '🎁 Récolter !'; }
            else { btn.disabled = true; btn.className = 'exp-btn'; btn.textContent = '⏳ ' + rem + 's'; }
        } else { btn.disabled = true; btn.className = 'exp-btn'; btn.textContent = 'Occupé'; }
    });

    planetSkinsConfig.forEach(function(skin) {
        const card = document.getElementById('skin-card-' + skin.id);
        const priceEl = document.getElementById('skin-price-' + skin.id);
        card.classList.toggle('equipped', gameState.equippedSkin === skin.id);
        if (gameState.equippedSkin === skin.id) priceEl.textContent = 'Équipé';
        else if (gameState.unlockedSkins.includes(skin.id)) priceEl.textContent = 'Équiper';
        else priceEl.textContent = skin.cost + ' 💎';
    });

    themesConfig.forEach(function(theme) {
        const card = document.getElementById('theme-card-' + theme.id);
        const priceEl = document.getElementById('theme-price-' + theme.id);
        card.classList.toggle('equipped', gameState.equippedTheme === theme.id);
        if (gameState.equippedTheme === theme.id) priceEl.textContent = 'Équipé';
        else if (gameState.unlockedThemes.includes(theme.id)) priceEl.textContent = 'Équiper';
        else priceEl.textContent = theme.cost + ' 💎';
    });

    achievementsConfig.forEach(function(ach) {
        if (!gameState.unlockedAchievements.includes(ach.id) && ach.check(gameState)) {
            gameState.unlockedAchievements.push(ach.id);
            playSound(750, 'sine', 0.25);
            showToast('🏆 Succès : ' + ach.name);
        }
        const card = document.getElementById('ach-card-' + ach.id);
        if (gameState.unlockedAchievements.includes(ach.id) && !card.classList.contains('unlocked')) {
            card.classList.add('unlocked');
            document.getElementById('ach-title-' + ach.id).textContent = '🏆 ' + ach.name;
        }
    });
    document.getElementById('ach-count').textContent = gameState.unlockedAchievements.length;

    document.getElementById('stat-total-energy').textContent = formatNumber(gameState.totalEnergyEarned);
    document.getElementById('stat-total-clicks').textContent = gameState.totalClicks.toLocaleString('fr-FR');
    document.getElementById('stat-bosses').textContent = gameState.bossesDefeated;
    document.getElementById('stat-expeditions').textContent = gameState.expeditionsDone;
    document.getElementById('stat-quests').textContent = gameState.questsDone;
    document.getElementById('stat-comets').textContent = gameState.cometsCaught;
    document.getElementById('stat-crit').textContent = gameState.researches.includes('res_crit') ? '15% (x8)' : '5% (x5)';
}
document.querySelectorAll('.tab-btn').forEach(function(btn) {
    btn.addEventListener('click', function() {
        document.querySelectorAll('.tab-btn, .tab-content').forEach(function(el) { el.classList.remove('active'); });
        btn.classList.add('active');
        document.getElementById(btn.dataset.tab).classList.add('active');
    });
});

document.querySelectorAll('.mult-btn').forEach(function(btn) {
    if (btn.id === 'autobuy-toggle') return;
    btn.addEventListener('click', function() {
        document.querySelectorAll('.mult-btn').forEach(function(b) { if (b.id !== 'autobuy-toggle') b.classList.remove('active'); });
        btn.classList.add('active');
        buyMultiplier = btn.dataset.mult === 'max' ? 'max' : parseInt(btn.dataset.mult, 10);
        updateUI();
    });
});

document.getElementById('sound-toggle').addEventListener('click', function(e) {
    gameState.soundEnabled = !gameState.soundEnabled;
    e.target.textContent = gameState.soundEnabled ? '🔊' : '🔇';
    saveGame();
});

document.getElementById('export-btn').addEventListener('click', function() {
    navigator.clipboard.writeText(btoa(JSON.stringify(gameState)));
    showToast('💾 Code de sauvegarde copié !');
});

document.getElementById('import-btn').addEventListener('click', function() {
    const code = prompt('Collez votre code de sauvegarde ici :');
    if (code) {
        try {
            const parsed = JSON.parse(atob(code.trim()));
            const defUpg = Object.assign({}, gameState.upgrades);
            Object.assign(gameState, parsed);
            gameState.upgrades = Object.assign(defUpg, parsed.upgrades || {});
            document.body.className = gameState.equippedTheme || 'theme-default';
            saveGame();
            updateUI();
            showToast('📥 Sauvegarde importée !');
        } catch (err) { alert('Code invalide.'); }
    }
});

document.getElementById('reset-btn').addEventListener('click', function() {
    if (confirm('Effacer toute votre sauvegarde définitivement ?')) {
        localStorage.clear();
        location.reload();
    }
});

const canvas = document.getElementById('starfield');
const ctx = canvas.getContext('2d');
let stars = [];
function resizeCanvas() { canvas.width = window.innerWidth; canvas.height = window.innerHeight; }
window.addEventListener('resize', resizeCanvas);
resizeCanvas();
for (let i = 0; i < 90; i++) stars.push({ x: Math.random() * canvas.width, y: Math.random() * canvas.height, r: Math.random() * 1.8 + 0.5, s: Math.random() * 0.6 + 0.2 });
function animateStars() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
    const speedMult = frenzyTimeLeft > 0 ? 6 : 1;
    for (let i = 0; i < stars.length; i++) {
        const st = stars[i];
        st.y += st.s * speedMult;
        if (st.y > canvas.height) { st.y = 0; st.x = Math.random() * canvas.width; }
        ctx.beginPath();
        ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
        ctx.fill();
    }
    requestAnimationFrame(animateStars);
}
animateStars();

function saveGame() {
    gameState.lastSaveTime = Date.now();
    localStorage.setItem('galaxieClickerSaveV5', JSON.stringify(gameState));
}

function loadGame() {
    const saved = localStorage.getItem('galaxieClickerSaveV5');
    if (saved) {
        const parsed = JSON.parse(saved);
        const defUpg = Object.assign({}, gameState.upgrades);
        const defQuests = Object.assign({}, gameState.questLevels);
        Object.assign(gameState, parsed);
        gameState.upgrades = Object.assign(defUpg, parsed.upgrades || {});
        gameState.questLevels = Object.assign(defQuests, parsed.questLevels || {});
        Object.keys(gameState.upgrades).forEach(function(k) {
            if (!isFinite(gameState.upgrades[k]) || isNaN(gameState.upgrades[k])) gameState.upgrades[k] = 0;
        });
        if (!isFinite(gameState.energy) || isNaN(gameState.energy)) gameState.energy = 0;
        if (!isFinite(gameState.darkMatter) || isNaN(gameState.darkMatter)) gameState.darkMatter = 0;
        document.body.className = gameState.equippedTheme || 'theme-default';
        document.getElementById('sound-toggle').textContent = gameState.soundEnabled ? '🔊' : '🔇';
    }
}

setInterval(function() {
    const eps = getEnergyPerSecond();
    if (eps > 0 && isFinite(eps)) {
        const tickGain = eps / 10;
        gameState.energy += tickGain;
        gameState.totalEnergyEarned += tickGain;
    }
    updateUI();
}, 100);

setInterval(function() {
    if (gameState.researches.includes('res_autoclick')) triggerClick(0, 0, true);
}, 500);

setInterval(function() {
    if (frenzyTimeLeft > 0) {
        frenzyTimeLeft--;
        document.getElementById('frenzy-banner').classList.remove('hidden');
        document.getElementById('frenzy-mult').textContent = frenzyMult;
        document.getElementById('frenzy-timer').textContent = frenzyTimeLeft;
        if (frenzyTimeLeft === 0) document.getElementById('frenzy-banner').classList.add('hidden');
    }
    if (overchargeTimeLeft > 0) overchargeTimeLeft--;
    if (overchargeCooldown > 0) overchargeCooldown--;
    if (warpCooldown > 0) warpCooldown--;
    if (bossCooldown > 0) bossCooldown--;
    if (activeBoss) {
        activeBoss.timeLeft--;
        if (activeBoss.timeLeft <= 0) {
            activeBoss = null;
            bossCooldown = 15;
            document.getElementById('boss-ui').classList.add('hidden');
            showToast('💨 Le Boss s’est enfui !');
        }
    }
    const cometChance = gameState.researches.includes('res_comet') ? 0.05 : 0.025;
    if (Math.random() < cometChance) spawnComet();
}, 1000);

setInterval(saveGame, 10000);

loadGame();
initAllPanels();
updateUI();