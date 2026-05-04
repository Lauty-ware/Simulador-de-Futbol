// Lista de equipos por defecto
const defaultTeams = [
    "Boca Juniors",
    "River Plate",
    "Independiente",
    "Racing Club",
    "San Lorenzo",
    "Huracán",
    "Vélez Sarsfield",
    "Rosario Central",
    "Newell's Old Boys",
    "Estudiantes (LP)"
];

// Posibles acciones del partido
const actions = [
    { name: "Corner", isGoal: false, weight: 25 },
    { name: "Tiro libre", isGoal: false, weight: 20 },
    { name: "Penal y errado", isGoal: false, weight: 5 }, // Peso más bajo para que sea más difícil
    { name: "Penal y gol", isGoal: true, weight: 3 },
    { name: "Gol", isGoal: true, weight: 8 },
    { name: "Afuera", isGoal: false, weight: 39 }
];

// Estado del juego
let gameState = {
    localTeam: "",
    visitorTeam: "",
    localScore: 0,
    visitorScore: 0,
    matchStarted: false,
    currentAttacking: null, // 'local' o 'visitor'
    actionsHistory: [],
    totalActions: 0
};

// Elementos del DOM
const localTeamSelect = document.getElementById("localTeamSelect");
const visitorTeamSelect = document.getElementById("visitorTeamSelect");
const localScoreDisplay = document.getElementById("localScore");
const visitorScoreDisplay = document.getElementById("visitorScore");
const logContainer = document.getElementById("logContainer");
const startMatchBtn = document.getElementById("startMatchBtn");
const resetMatchBtn = document.getElementById("resetMatchBtn");
const simulateActionBtn = document.getElementById("simulateActionBtn");
const localAttackBtn = document.getElementById("localAttackBtn");
const visitorAttackBtn = document.getElementById("visitorAttackBtn");
const addTeamBtn = document.getElementById("addTeamBtn");
const newTeamNameInput = document.getElementById("newTeamName");
const totalGoalsSpan = document.getElementById("totalGoals");
const totalActionsSpan = document.getElementById("totalActions");
const attackingInfoSpan = document.getElementById("attackingInfo");

// Cargar equipos guardados del localStorage
function loadTeams() {
    const savedTeams = localStorage.getItem("footballTeams");
    if (savedTeams) {
        return JSON.parse(savedTeams);
    }
    return [...defaultTeams];
}

// Guardar equipos en localStorage
function saveTeams(teams) {
    localStorage.setItem("footballTeams", JSON.stringify(teams));
}

// Poblar selects con los equipos
function populateTeamSelects() {
    const teams = loadTeams();
    
    // Limpiar selects
    localTeamSelect.innerHTML = "";
    visitorTeamSelect.innerHTML = "";
    
    // Agregar opciones
    teams.forEach(team => {
        const option1 = document.createElement("option");
        option1.value = team;
        option1.textContent = team;
        
        const option2 = document.createElement("option");
        option2.value = team;
        option2.textContent = team;
        
        localTeamSelect.appendChild(option1);
        visitorTeamSelect.appendChild(option2);
    });
    
    // Seleccionar primeros valores por defecto si existen
    if (teams.length > 0) {
        localTeamSelect.value = teams[0];
        visitorTeamSelect.value = teams.length > 1 ? teams[1] : teams[0];
    }
}

// Agregar nuevo equipo
function addNewTeam() {
    const newTeamName = newTeamNameInput.value.trim();
    
    if (!newTeamName) {
        showLogMessage("❌ Por favor ingresa un nombre válido para el equipo", "error");
        return;
    }
    
    const teams = loadTeams();
    
    if (teams.includes(newTeamName)) {
        showLogMessage("❌ Este equipo ya existe", "error");
        return;
    }
    
    teams.push(newTeamName);
    saveTeams(teams);
    populateTeamSelects();
    newTeamNameInput.value = "";
    showLogMessage(`✅ Equipo "${newTeamName}" agregado exitosamente`, "success");
}

// Mostrar mensaje en el log
function showLogMessage(message, type = "normal") {
    const logEntry = document.createElement("div");
    logEntry.className = "log-message";
    
    let icon = "";
    if (type === "goal") icon = "⚽ ";
    else if (type === "error") icon = "⚠️ ";
    else if (type === "success") icon = "✅ ";
    
    logEntry.textContent = icon + message;
    logContainer.appendChild(logEntry);
    logEntry.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

// Seleccionar acción basada en pesos
function getRandomAction() {
    const totalWeight = actions.reduce((sum, action) => sum + action.weight, 0);
    let random = Math.random() * totalWeight;
    
    for (const action of actions) {
        if (random < action.weight) {
            return action;
        }
        random -= action.weight;
    }
    
    return actions[0]; // Fallback
}

// Simular una acción para un equipo atacante
function simulateAction(attackingTeam) {
    if (!gameState.matchStarted) {
        showLogMessage("⚠️ El partido no ha comenzado. Presiona 'Iniciar Partido'", "error");
        return false;
    }
    
    const action = getRandomAction();
    const attacker = attackingTeam === 'local' ? gameState.localTeam : gameState.visitorTeam;
    const defender = attackingTeam === 'local' ? gameState.visitorTeam : gameState.localTeam;
    
    let message = `${attacker} ataca → `;
    let isGoal = false;
    
    switch(action.name) {
        case "Corner":
            message += `¡Córner! ${attacker} tiene un tiro de esquina.`;
            break;
        case "Tiro libre":
            message += `¡Tiro libre a favor de ${attacker}!`;
            break;
        case "Penal y errado":
            message += `¡PENAL para ${attacker}!... ¡Lo erró! Increíble fallo.`;
            break;
        case "Penal y gol":
            message += `¡PENAL para ${attacker}!... ¡GOOOOOL! ${attacker} convierte desde los 12 pasos.`;
            isGoal = true;
            break;
        case "Gol":
            message += `¡GOOOOOLAZO! ${attacker} marca un gol espectacular.`;
            isGoal = true;
            break;
        case "Afuera":
            message += `${attacker} remata... ¡Afuera por poco!`;
            break;
    }
    
    // Actualizar marcador si es gol
    if (isGoal) {
        if (attackingTeam === 'local') {
            gameState.localScore++;
            localScoreDisplay.textContent = gameState.localScore;
        } else {
            gameState.visitorScore++;
            visitorScoreDisplay.textContent = gameState.visitorScore;
        }
        message += ` ⚽ Gol número ${gameState.localScore + gameState.visitorScore} del partido.`;
        showLogMessage(message, "goal");
    } else {
        showLogMessage(message);
    }
    
    // Actualizar estadísticas
    gameState.totalActions++;
    totalActionsSpan.textContent = gameState.totalActions;
    totalGoalsSpan.textContent = gameState.localScore + gameState.visitorScore;
    
    // Guardar en historial
    gameState.actionsHistory.push({
        action: action.name,
        attacker: attackingTeam,
        minute: gameState.totalActions,
        isGoal: isGoal
    });
    
    return true;
}

// Simular acción aleatoria (elige quién ataca aleatoriamente)
function simulateRandomAction() {
    if (!gameState.matchStarted) {
        showLogMessage("⚠️ El partido no ha comenzado. Presiona 'Iniciar Partido'", "error");
        return;
    }
    
    const attacker = Math.random() < 0.5 ? 'local' : 'visitor';
    gameState.currentAttacking = attacker;
    updateAttackingInfo();
    simulateAction(attacker);
}

// Actualizar información de quién ataca
function updateAttackingInfo() {
    if (gameState.currentAttacking === 'local') {
        attackingInfoSpan.innerHTML = `⚽ Ataca: ${gameState.localTeam} 🏠`;
    } else if (gameState.currentAttacking === 'visitor') {
        attackingInfoSpan.innerHTML = `⚽ Ataca: ${gameState.visitorTeam} ✈️`;
    } else {
        attackingInfoSpan.innerHTML = `⚽ Selecciona quién ataca o usa acción aleatoria`;
    }
}

// Iniciar partido
function startMatch() {
    const localTeam = localTeamSelect.value;
    const visitorTeam = visitorTeamSelect.value;
    
    if (!localTeam || !visitorTeam) {
        showLogMessage("❌ Por favor selecciona ambos equipos", "error");
        return;
    }
    
    if (localTeam === visitorTeam) {
        showLogMessage("❌ Los equipos deben ser diferentes", "error");
        return;
    }
    
    // Reiniciar estado del partido
    gameState = {
        localTeam: localTeam,
        visitorTeam: visitorTeam,
        localScore: 0,
        visitorScore: 0,
        matchStarted: true,
        currentAttacking: null,
        actionsHistory: [],
        totalActions: 0
    };
    
    // Actualizar displays
    localScoreDisplay.textContent = "0";
    visitorScoreDisplay.textContent = "0";
    totalGoalsSpan.textContent = "0";
    totalActionsSpan.textContent = "0";
    
    // Limpiar log
    logContainer.innerHTML = "";
    
    showLogMessage(`🏁 ¡COMIENZA EL PARTIDO! ${localTeam} vs ${visitorTeam}`, "success");
    showLogMessage(`⚽ ${localTeam} (Local) - ${visitorTeam} (Visitante)`);
    showLogMessage(`🎮 Usa los botones para simular acciones del partido`);
    
    updateAttackingInfo();
}

// Reiniciar partido
function resetMatch() {
    if (gameState.matchStarted) {
        showLogMessage(`🔄 Partido reiniciado. ${gameState.localTeam} vs ${gameState.visitorTeam} se cancela.`);
    }
    
    gameState = {
        localTeam: "",
        visitorTeam: "",
        localScore: 0,
        visitorScore: 0,
        matchStarted: false,
        currentAttacking: null,
        actionsHistory: [],
        totalActions: 0
    };
    
    localScoreDisplay.textContent = "0";
    visitorScoreDisplay.textContent = "0";
    totalGoalsSpan.textContent = "0";
    totalActionsSpan.textContent = "0";
    logContainer.innerHTML = "";
    attackingInfoSpan.innerHTML = "⚽ ¿Quién ataca?";
    
    showLogMessage("🔄 Juego reiniciado. Selecciona equipos y presiona 'Iniciar Partido'");
}

// Event listeners
startMatchBtn.addEventListener("click", startMatch);
resetMatchBtn.addEventListener("click", resetMatch);
simulateActionBtn.addEventListener("click", simulateRandomAction);
localAttackBtn.addEventListener("click", () => {
    if (gameState.matchStarted) {
        gameState.currentAttacking = 'local';
        updateAttackingInfo();
        simulateAction('local');
    } else {
        showLogMessage("⚠️ Inicia el partido primero", "error");
    }
});
visitorAttackBtn.addEventListener("click", () => {
    if (gameState.matchStarted) {
        gameState.currentAttacking = 'visitor';
        updateAttackingInfo();
        simulateAction('visitor');
    } else {
        showLogMessage("⚠️ Inicia el partido primero", "error");
    }
});
addTeamBtn.addEventListener("click", addNewTeam);
newTeamNameInput.addEventListener("keypress", (e) => {
    if (e.key === "Enter") addNewTeam();
});

// Inicializar
populateTeamSelects();
showLogMessage("🎮 Simulador de Fútbol listo. Agrega equipos o selecciona los existentes.", "success");
showLogMessage("⚽ Los penales errados son poco frecuentes, ¡como en la vida real!");