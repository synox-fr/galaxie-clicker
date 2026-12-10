// État complet du jeu regroupé dans un seul objet (pratique pour la sauvegarde !)
let jeu = {
  score: 0,
  pointsParClic: 1,
  pointsParSeconde: 0,
  ameliorations: {
    clic:     { prix: 15,   gain: 1,   quantite: 0, multiplicateur: 1.3  },
    auto:     { prix: 50,   gain: 1,   quantite: 0, multiplicateur: 1.2  },
    station:  { prix: 300,  gain: 10,  quantite: 0, multiplicateur: 1.25 },
    trouNoir: { prix: 1500, gain: 50,  quantite: 0, multiplicateur: 1.3  },
    etoile:   { prix: 8000, gain: 250, quantite: 0, multiplicateur: 1.35 }
  }
};

// 1. Charger la sauvegarde au démarrage si elle existe
function chargerPartie() {
  const sauvegarde = localStorage.getItem("galaxieClickerSave");
  if (sauvegarde) {
    jeu = JSON.parse(sauvegarde);
  }
}

// 2. Sauvegarder la partie dans le navigateur
function sauvegarderPartie() {
  localStorage.setItem("galaxieClickerSave", JSON.stringify(jeu));
}

// 3. Clic sur la planète
function cliquer(event) {
  jeu.score += jeu.pointsParClic;
  creerTexteFlottant(event.clientX, event.clientY, "+" + jeu.pointsParClic + " ✨");
  mettreAJour();
}

// 4. Fonction unique pour acheter n'importe quelle amélioration
function acheter(type) {
  const item = jeu.ameliorations[type];
  
  if (jeu.score >= item.prix) {
    jeu.score -= item.prix;
    item.quantite += 1;
    item.prix = Math.round(item.prix * item.multiplicateur);

    if (type === "clic") {
      jeu.pointsParClic += item.gain;
    } else {
      jeu.pointsParSeconde += item.gain;
    }

    mettreAJour();
    sauvegarderPartie();
  }
}

// 5. Effet visuel du texte qui s'envole
function creerTexteFlottant(x, y, message, couleur = "#fde047") {
  const texte = document.createElement("span");
  texte.innerText = message;
  texte.classList.add("texte-flottant");
  texte.style.color = couleur;
  texte.style.left = x + "px";
  texte.style.top = y + "px";
  document.body.appendChild(texte);

  setTimeout(() => texte.remove(), 800);
}

// 6. Événement aléatoire : Météorite dorée bonus
function faireApparaitreMeteorite() {
  const meteo = document.createElement("div");
  meteo.innerText = "☄️";
  meteo.classList.add("meteorite");
  
  // Position aléatoire sur l'écran
  meteo.style.left = Math.random() * (window.innerWidth - 80) + "px";
  meteo.style.top = Math.random() * (window.innerHeight - 80) + "px";

  meteo.onclick = function(event) {
    // Le bonus rapporte 15 secondes de production (ou minimum 50 points)
    const bonus = Math.max(50, jeu.pointsParSeconde * 15);
    jeu.score += bonus;
    creerTexteFlottant(event.clientX, event.clientY, "BONUS +" + bonus + " ✨!", "#38bdf8");
    meteo.remove();
    mettreAJour();
  };

  document.body.appendChild(meteo);

  // Disparaît après 6 secondes si on ne clique pas dessus
  setTimeout(() => {
    if (meteo.parentNode) meteo.remove();
  }, 6000);
}

// Lancer une météorite toutes les 25 secondes
setInterval(faireApparaitreMeteorite, 25000);

// 7. Calcul du grade spatial selon le score
function obtenirGrade(score) {
  if (score >= 100000) return "👑 Empereur Galactique";
  if (score >= 20000)  return "🌌 Maître des Constellations";
  if (score >= 5000)   return "🚀 Commandant Stellaire";
  if (score >= 500)    return "👨‍🚀 Pilote Confirmé";
  return "🔭 Explorateur Débutant";
}

// 8. Boucle automatique (chaque seconde) + Sauvegarde
setInterval(function() {
  if (jeu.pointsParSeconde > 0) {
    jeu.score += jeu.pointsParSeconde;
    mettreAJour();
  }
  sauvegarderPartie();
}, 1000);

// 9. Mise à jour complète de l'interface
function mettreAJour() {
  document.getElementById("score").innerText = Math.floor(jeu.score).toLocaleString("fr-FR");
  document.getElementById("pps").innerText = jeu.pointsParSeconde.toLocaleString("fr-FR");
  document.getElementById("puissance-clic").innerText = jeu.pointsParClic.toLocaleString("fr-FR");
  document.getElementById("grade").innerText = obtenirGrade(jeu.score);

  // Mise à jour des 5 boutons de la boutique
  const listeBoutons = {
    clic: "btn-clic-plus",
    auto: "btn-auto",
    station: "btn-station",
    trouNoir: "btn-trou-noir",
    etoile: "btn-etoile"
  };

  for (let cle in jeu.ameliorations) {
    const item = jeu.ameliorations[cle];
    document.getElementById("prix-" + cle).innerText = item.prix.toLocaleString("fr-FR");
    document.getElementById("qte-" + cle).innerText = item.quantite;
    document.getElementById(listeBoutons[cle]).disabled = (jeu.score < item.prix);
  }
}

// 10. Bouton pour remettre le jeu à zéro
function reinitialiser() {
  if (confirm("Veux-tu vraiment effacer ta sauvegarde et recommencer à zéro ?")) {
    localStorage.removeItem("galaxieClickerSave");
    location.reload();
  }
}

// Lancement du jeu
chargerPartie();
mettreAJour();