let reactorHeat = 20;
let reactorActive = true;
let officerXp = 0;

if (!gameState.officerLevel) gameState.officerLevel = 1;
secretCodes['SINGULARITY'] = { crystals: 60, msg: '⚛️ Code SINGULARITY : +60 Cristaux 💎 !' };

function getOfficerMultiplier() {
    const levelBonus = 1 + ((gameState.officerLevel - 1) * 0.15);
    const reactorBonus = reactorActive ? 3 : 1;
    return levelBonus * reactorBonus;
}

const v11GetEPC = getEnergyPerClick;
getEnergyPerClick = function() {
    return v11GetEPC() * getOfficerMultiplier();
};

const v11GetEPS = getEnergyPerSecond;
getEnergyPerSecond = function() {
    return v11GetEPS() * getOfficerMultiplier();
};

document.getElementById('planet-btn').addEventListener('click', function() {
    officerXp += 2;
    checkOfficerLevelUp();
});

function checkOfficerLevelUp() {
    const reqXp = gameState.officerLevel * 50;
    if (officerXp >= reqXp) {
        officerXp -= reqXp;
        gameState.officerLevel++;
        playSound(820, 'sine', 0.25);
        showToast('🎖️ Promotion : Grade Niveau ' + gameState.officerLevel + ' (+15% permanent) !');
    }
}

document.getElementById('cool-reactor-btn').addEventListener('click', function() {
    reactorHeat = Math.max(0, reactorHeat - 25);
    if (reactorHeat < 80) reactorActive = true;
    playSound(600, 'triangle', 0.1);
    updateUI();
});

document.getElementById('blackmarket-btn').addEventListener('click', function() {
    if ((gameState.starShards || 0) < 15) return;
    gameState.starShards -= 15;
    frenzyTimeLeft = 20;
    frenzyMult = 20;
    playSound(920, 'sawtooth', 0.35);
    showToast('🏴‍☠️ Marché Noir : SURTENSION x20 pendant 20 secondes !');
    saveGame();
    updateUI();
});

const v11UpdateUI = updateUI;
updateUI = function() {
    v11UpdateUI();
    const titles = ['Cadet Spatial', 'Lieutenant Stellaire', 'Capitaine de Flotte', 'Amiral Cosmique', 'Seigneur de la Galaxie'];
    const titleName = titles[Math.min(titles.length - 1, Math.floor((gameState.officerLevel - 1) / 3))];
    document.getElementById('officer-rank').textContent = titleName + ' (Niv. ' + gameState.officerLevel + ')';

    const fill = document.getElementById('reactor-heat-fill');
    fill.style.width = reactorHeat + '%';
    fill.style.background = reactorHeat > 75 ? '#ff4757' : '#00cec9';
    document.getElementById('reactor-status').textContent = 'Chaleur : ' + Math.floor(reactorHeat) + '% • ' + (reactorActive ? 'Bonus x3 ACTIF' : 'SURCHAUFFE (Bonus coupé)');
    document.getElementById('blackmarket-btn').disabled = (gameState.starShards || 0) < 15;
};

setInterval(function() {
    reactorHeat = Math.min(100, reactorHeat + 3);
    if (reactorHeat >= 100 && reactorActive) {
        reactorActive = false;
        showToast('⚠️ Surchauffe du Réacteur ! Refroidissez-le vite !');
    }
    officerXp += 1;
    checkOfficerLevelUp();
}, 1000);

updateUI();
