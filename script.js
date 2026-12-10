:root {
    --bg-color: #090a0f;
    --panel-bg: rgba(20, 24, 40, 0.85);
    --accent: #6c5ce7;
    --accent-hover: #a29bfe;
    --gold: #fdcb6e;
    --text: #dfe6e9;
    --border: rgba(255, 255, 255, 0.1);
}

* {
    box-sizing: border-box;
    margin: 0;
    padding: 0;
    user-select: none;
}

body {
    font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
    background: radial-gradient(ellipse at bottom, #1b2735 0%, #090a0f 100%);
    color: var(--text);
    min-height: 100vh;
    overflow-x: hidden;
}

header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 15px 30px;
    background: rgba(0, 0, 0, 0.4);
    border-bottom: 1px solid var(--border);
}

.controls button {
    background: var(--panel-bg);
    border: 1px solid var(--border);
    color: white;
    font-size: 1.2rem;
    padding: 8px 12px;
    border-radius: 8px;
    cursor: pointer;
    margin-left: 8px;
    transition: 0.2s;
}

.controls button:hover {
    background: var(--accent);
}

.game-container {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 25px;
    max-width: 1100px;
    margin: 30px auto;
    padding: 0 20px;
}

@media (max-width: 768px) {
    .game-container {
        grid-template-columns: 1fr;
    }
}

.click-zone, .side-panel {
    background: var(--panel-bg);
    border: 1px solid var(--border);
    border-radius: 16px;
    padding: 25px;
    backdrop-filter: blur(10px);
    box-shadow: 0 10px 30px rgba(0, 0, 0, 0.5);
}

.stats {
    text-align: center;
    margin-bottom: 20px;
}

#score {
    font-size: 2.5rem;
    color: var(--gold);
    text-shadow: 0 0 15px rgba(253, 203, 110, 0.4);
}

#eps, #epc {
    color: #b2bec3;
    margin-top: 5px;
}

#prestige-bonus {
    color: #a29bfe;
    font-weight: bold;
    margin-top: 5px;
}

.hidden {
    display: none;
}

.planet-wrapper {
    display: flex;
    justify-content: center;
    align-items: center;
    height: 240px;
    position: relative;
}

#planet-btn {
    font-size: 110px;
    background: none;
    border: none;
    cursor: pointer;
    transition: transform 0.08s cubic-bezier(0.175, 0.885, 0.32, 1.275);
    filter: drop-shadow(0 0 25px rgba(108, 92, 231, 0.6));
}

#planet-btn:hover {
    transform: scale(1.06);
}

#planet-btn:active {
    transform: scale(0.92);
}

/* Chiffres flottants au clic */
.floating-text {
    position: fixed;
    pointer-events: none;
    font-weight: bold;
    font-size: 1.3rem;
    color: var(--gold);
    text-shadow: 0 2px 4px rgba(0,0,0,0.8);
    animation: floatUp 0.9s ease-out forwards;
    z-index: 100;
}

@keyframes floatUp {
    0% { opacity: 1; transform: translateY(0) scale(1); }
    100% { opacity: 0; transform: translateY(-70px) scale(1.2); }
}

/* Prestige */
.prestige-box {
    margin-top: 20px;
    padding: 15px;
    background: rgba(108, 92, 231, 0.15);
    border: 1px solid var(--accent);
    border-radius: 12px;
    text-align: center;
}

.prestige-box h3 {
    margin-bottom: 8px;
    color: var(--accent-hover);
}

.prestige-box p {
    font-size: 0.9rem;
    margin-bottom: 8px;
}

#prestige-btn {
    background: var(--accent);
    color: white;
    border: none;
    padding: 10px 16px;
    border-radius: 8px;
    font-weight: bold;
    cursor: pointer;
    transition: 0.2s;
}

#prestige-btn:disabled {
    background: #2d3436;
    color: #636e72;
    cursor: not-allowed;
}

#prestige-btn:not(:disabled):hover {
    background: var(--accent-hover);
    color: #090a0f;
}

/* Onglets Boutique & Succès */
.tabs {
    display: flex;
    gap: 10px;
    margin-bottom: 15px;
}

.tab-btn {
    flex: 1;
    padding: 10px;
    background: rgba(255, 255, 255, 0.05);
    border: 1px solid var(--border);
    color: var(--text);
    border-radius: 8px;
    cursor: pointer;
    font-weight: bold;
}

.tab-btn.active {
    background: var(--accent);
    border-color: var(--accent);
}

.tab-content {
    display: none;
    max-height: 450px;
    overflow-y: auto;
    padding-right: 5px;
}

.tab-content.active {
    display: block;
}

/* Cartes d'amélioration */
.upgrade-card {
    display: flex;
    justify-content: space-between;
    align-items: center;
    background: rgba(255, 255, 255, 0.04);
    border: 1px solid var(--border);
    padding: 12px 15px;
    border-radius: 10px;
    margin-bottom: 10px;
    cursor: pointer;
    transition: 0.2s;
}

.upgrade-card:hover:not(.locked) {
    background: rgba(108, 92, 231, 0.2);
    border-color: var(--accent);
}

.upgrade-card.locked {
    opacity: 0.5;
    cursor: not-allowed;
}

.upgrade-info h4 {
    font-size: 1.05rem;
    margin-bottom: 4px;
}

.upgrade-info p {
    font-size: 0.85rem;
    color: #b2bec3;
}

.upgrade-meta {
    text-align: right;
}

.upgrade-cost {
    display: block;
    color: var(--gold);
    font-weight: bold;
}

.upgrade-count {
    font-size: 1.3rem;
    font-weight: bold;
    color: var(--accent-hover);
}

/* Succès */
.ach-card {
    padding: 12px;
    border-radius: 10px;
    background: rgba(255, 255, 255, 0.03);
    border: 1px solid var(--border);
    margin-bottom: 8px;
    opacity: 0.4;
}

.ach-card.unlocked {
    opacity: 1;
    border-color: var(--gold);
    background: rgba(253, 203, 110, 0.1);
}

/* Notification Toast */
.toast {
    position: fixed;
    bottom: 20px;
    right: 20px;
    background: var(--gold);
    color: #090a0f;
    padding: 12px 20px;
    border-radius: 8px;
    font-weight: bold;
    transform: translateY(100px);
    opacity: 0;
    transition: 0.3s ease;
    z-index: 200;
}

.toast.show {
    transform: translateY(0);
    opacity: 1;
}
