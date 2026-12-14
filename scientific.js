if (!gameState.sciExp || isNaN(gameState.sciExp)) gameState.sciExp = 0;

function cleanAllNaN() {
    if (isNaN(gameState.energy)) gameState.energy = 0;
    if (isNaN(gameState.darkMatter)) gameState.darkMatter = 0;
    if (isNaN(buyMultiplier) || (buyMultiplier !== 'max' && typeof buyMultiplier !== 'number')) {
        buyMultiplier = 1;
    }
    upgradesConfig.forEach(function(upg) {
        if (typeof gameState.upgrades[upg.id] !== 'number' || isNaN(gameState.upgrades[upg.id]) || !isFinite(gameState.upgrades[upg.id])) {
            gameState.upgrades[upg.id] = 0;
        }
    });
}

cleanAllNaN();

formatNumber = function(num) {
    if (isNaN(num)) return '0';
    if (!isFinite(num)) {
        const exp = Math.floor(308 + (gameState.sciExp || 1));
        return '9.99e' + exp;
    }
    if (num === 0) return '0';
    if (num < 1000) return Math.floor(num).toString();
    return num.toExponential(2).replace('+', '');
};

const fixShopUpdateUI = updateUI;
updateUI = function() {
    cleanAllNaN();
    fixShopUpdateUI();
    upgradesConfig.forEach(function(upg) {
        const count = gameState.upgrades[upg.id] || 0;
        const qty = buyMultiplier === 'max' ? Math.max(1, getMaxAffordable(upg).qty) : buyMultiplier;
        const cost = getBulkCost(upg, qty);
        const countEl = document.getElementById('upg-count-' + upg.id);
        const costEl = document.getElementById('upg-cost-' + upg.id);
        if (countEl) countEl.textContent = count;
        if (costEl) costEl.textContent = (buyMultiplier !== 1 ? '(x' + qty + ') ' : '') + '⚡ ' + formatNumber(cost);
    });
};

setInterval(function() {
    if (!isFinite(gameState.energy) || gameState.energy >= 1e300) {
        gameState.sciExp = (gameState.sciExp || 0) + 0.5;
        gameState.energy = 1e290;
    }
}, 100);

saveGame();
updateUI();