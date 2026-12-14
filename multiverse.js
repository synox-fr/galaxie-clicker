const talentsConfig = [
    { id: 'tal_click', name: '⚔️ Constellation du Guerrier', desc: 'Multiplie la puissance des clics par x4', cost: 10, epcMult: 4, epsMult: 1 },
    { id: 'tal_forge', name: '⚙️ Constellation de l’Artisan', desc: 'Multiplie la production auto par x4', cost: 10, epcMult: 1, epsMult: 4 },
    { id: 'tal_star', name: '🌟 Constellation du Souverain', desc: 'Multiplie toute la galaxie par x6', cost: 25, epcMult: 6, epsMult: 6 },
    { id: 'tal_omega', name: '♾️ Constellation Oméga', desc: 'Multiplie toute la galaxie par x15', cost: 60, epcMult: 15, epsMult: 15 }
];

if (!gameState.starShards) gameState.starShards = 0;
if (!gameState.talents) gameState.talents = [];
if (!gameState.petLevels) gameState.petLevels = {};

secretCodes['MULTIVERSE'] = { crystals: 40, msg: '🌌 Code MULTIVERSE : +40 Cristaux 💎 !' };

function getTalentBonuses() {
    let epc = 1, eps = 1;
    for (let i = 0; i < talentsConfig.length; i++) {
        const t = talentsConfig[i];
        if (gameState.talents.includes(t.id)) {
            epc *= t.epcMult;
            eps *= t.epsMult;
        }
    }
    const petLvl = gameState.equippedPet ? (gameState.petLevels[gameState.equippedPet] || 1) : 1;
    const petBoost = 1 + (petLvl - 1) * 0.25;
    return { epc: epc * petBoost, eps: eps * petBoost };
}

const v10GetEPC = getEnergyPerClick;
getEnergyPerClick = function() {
    return v10GetEPC() * getTalentBonuses().epc;
};

const v10GetEPS = getEnergyPerSecond;
getEnergyPerSecond = function() {
    return v10GetEPS() * getTalentBonuses().eps;
};

function unlockTalent(t) {
    if (gameState.talents.includes(t.id)) return;
    if (gameState.starShards >= t.cost) {
        gameState.starShards -= t.cost;
        gameState.talents.push(t.id);
        playSound(880, 'sine', 0.35);
        showToast('🌌 Constellation activée : ' + t.name + ' !');
        saveGame();
        updateUI();
    }
}

document.getElementById('train-pet-btn').addEventListener('click', function() {
    if (!gameState.equippedPet) {
        showToast('🐾 Équipez d’abord un familier !');
        return;
    }
    const curLvl = gameState.petLevels[gameState.equippedPet] || 1;
    if (curLvl >= 50) return;
    if (gameState.crystals >= 5) {
        gameState.crystals -= 5;
        gameState.petLevels[gameState.equippedPet] = curLvl + 1;
        playSound(760, 'sine', 0.2);
        showToast('🍖 Familier monté au Niveau ' + (curLvl + 1) + ' !');
        saveGame();
        updateUI();
    }
});

// --- MUSIQUE SYNTHWAVE GÉNÉRATIVE ---
let musicPlaying = false;
let musicInterval = null;
const synthNotes = [130.81, 164.81, 196.00, 246.94, 261.63, 246.94, 196.00, 164.81];
let noteStep = 0;

document.getElementById('music-toggle').addEventListener('click', function() {
    musicPlaying = !musicPlaying;
    this.classList.toggle('music-active', musicPlaying);
    if (musicPlaying) {
        if (audioCtx.state === 'suspended') audioCtx.resume();
        showToast('🎵 Musique spatiale activée');
        musicInterval = setInterval(function() {
            if (!gameState.soundEnabled) return;
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(synthNotes[noteStep % synthNotes.length], audioCtx.currentTime);
            gain.gain.setValueAtTime(0.035, audioCtx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.0005, audioCtx.currentTime + 0.45);
            osc.connect(gain);
            gain.connect(audioCtx.destination);
            osc.start();
            osc.stop(audioCtx.currentTime + 0.45);
            noteStep++;
        }, 420);
    } else {
        clearInterval(musicInterval);
        showToast('🔇 Musique coupée');
    }
});

// --- MINI-JEU ARCADE DÉFENSE SPATIALE ---
const arcCanvas = document.getElementById('arcade-canvas');
const arcCtx = arcCanvas.getContext('2d');
let arcadeRunning = false;
let arcadeScore = 0;
let shipX = 210;
let bullets = [];
let enemies = [];
let arcadeLoopId = null;

arcCanvas.addEventListener('mousemove', function(e) {
    const rect = arcCanvas.getBoundingClientRect();
    shipX = Math.max(20, Math.min(arcCanvas.width - 20, (e.clientX - rect.left) * (arcCanvas.width / rect.width)));
});

document.getElementById('start-arcade-btn').addEventListener('click', function() {
    if (arcadeRunning) return;
    arcadeRunning = true;
    arcadeScore = 0;
    bullets = [];
    enemies = [];
    this.disabled = true;
    this.textContent = '🚀 Patrouille en cours (20s)...';
    let timeLeft = 20;

    const shootInt = setInterval(function() {
        bullets.push({ x: shipX, y: arcCanvas.height - 30 });
        if (Math.random() < 0.45) enemies.push({ x: 20 + Math.random() * (arcCanvas.width - 40), y: 0, s: 2 + Math.random() * 2 });
    }, 280);

    const timerInt = setInterval(function() {
        timeLeft--;
        if (timeLeft <= 0) {
            clearInterval(shootInt);
            clearInterval(timerInt);
            cancelAnimationFrame(arcadeLoopId);
            arcadeRunning = false;
            const btn = document.getElementById('start-arcade-btn');
            btn.disabled = false;
            btn.textContent = '▶️ Lancer la Patrouille';
            const shardsWon = Math.max(1, Math.floor(arcadeScore / 3));
            gameState.starShards += shardsWon;
            playSound(850, 'sine', 0.35);
            showToast('🌟 Patrouille terminée : +' + shardsWon + ' Fragment(s) d’Étoile !');
            saveGame();
            updateUI();
        }
    }, 1000);

    function drawArcade() {
        if (!arcadeRunning) return;
        arcCtx.clearRect(0, 0, arcCanvas.width, arcCanvas.height);
        arcCtx.font = '24px sans-serif';
        arcCtx.textAlign = 'center';
        arcCtx.fillText('🚀', shipX, arcCanvas.height - 12);

        arcCtx.fillStyle = '#55efc4';
        for (let i = bullets.length - 1; i >= 0; i--) {
            bullets[i].y -= 6;
            arcCtx.fillRect(bullets[i].x - 2, bullets[i].y, 4, 10);
            if (bullets[i].y < 0) bullets.splice(i, 1);
        }

        for (let j = enemies.length - 1; j >= 0; j--) {
            const en = enemies[j];
            en.y += en.s;
            arcCtx.fillText('☄️', en.x, en.y);
            let hit = false;
            for (let b = bullets.length - 1; b >= 0; b--) {
                if (Math.abs(bullets[b].x - en.x) < 18 && Math.abs(bullets[b].y - en.y) < 18) {
                    bullets.splice(b, 1);
                    hit = true;
                    arcadeScore++;
                    document.getElementById('arcade-score').textContent = arcadeScore;
                    break;
                }
            }
            if (hit || en.y > arcCanvas.height) enemies.splice(j, 1);
        }
        arcadeLoopId = requestAnimationFrame(drawArcade);
    }
    drawArcade();
});

function initV11Panels() {
    const tList = document.getElementById('talents-list');
    talentsConfig.forEach(function(t) {
        const card = createEl('div', 'upgrade-card locked');
        card.id = 'tal-card-' + t.id;
        card.addEventListener('click', function() { unlockTalent(t); });
        const info = createEl('div', 'upgrade-info');
        info.appendChild(createEl('h4', '', t.name));
        info.appendChild(createEl('p', '', t.desc));
        const meta = createEl('div', 'upgrade-meta');
        const costSpan = createEl('span', 'upgrade-cost', t.cost + ' 🌟');
        costSpan.id = 'tal-cost-' + t.id;
        meta.appendChild(costSpan);
        card.appendChild(info);
        card.appendChild(meta);
        tList.appendChild(card);
    });
}

const v10UpdateUI = updateUI;
updateUI = function() {
    v10UpdateUI();
    document.getElementById('shards-count').textContent = gameState.starShards || 0;

    const petLvl = gameState.equippedPet ? (gameState.petLevels[gameState.equippedPet] || 1) : 1;
    document.getElementById('pet-level-display').textContent = gameState.equippedPet ? ('Niv. ' + petLvl + ' (+' + ((petLvl - 1) * 25) + '%)') : 'Aucun équipé';
    document.getElementById('train-pet-btn').disabled = !gameState.equippedPet || gameState.crystals < 5 || petLvl >= 50;

    talentsConfig.forEach(function(t) {
        const card = document.getElementById('tal-card-' + t.id);
        if (!card) return;
        if (gameState.talents.includes(t.id)) {
            card.className = 'upgrade-card purchased';
            document.getElementById('tal-cost-' + t.id).textContent = '🌟 Activée';
        } else if ((gameState.starShards || 0) >= t.cost) {
            card.classList.remove('locked');
        } else {
            card.classList.add('locked');
        }
    });
};

initV11Panels();
updateUI();
getMaxAffordable = function(upg) {
    if (!isFinite(gameState.energy) || isNaN(gameState.energy)) return { qty: 1, cost: 0 };
    let qty = 0;
    let total = 0;
    const startCount = gameState.upgrades[upg.id] || 0;
    while (qty < 1000) {
        const nextCost = Math.floor(upg.baseCost * Math.pow(1.18, startCount + qty));
        if (!isFinite(nextCost)) break;
        if (total + nextCost <= gameState.energy) {
            total += nextCost;
            qty++;
        } else {
            break;
        }
    }
    return { qty: qty, cost: total };
};
document.getElementById('autobuy-toggle').classList.remove('mult-btn');
buyMultiplier = 1;

