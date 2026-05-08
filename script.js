// script.js
class MatchSimulator {
    constructor() {
        this.teams = [
            "BOCA JUNIORS", "RIVER PLATE", "INDEPENDIENTE", "RACING CLUB",
            "SAN LORENZO", "VELEZ SARSFIELD", "HURACAN", "ESTUDIANTES",
            "NEWELL'S OLD BOYS", "ROSARIO CENTRAL", "LANUS", "BANFIELD"
        ];
        
        this.actions = [
            { name: "Corner", type: "corner", isGoal: false, baseWeight: 100 },
            { name: "Tiro libre", type: "freekick", isGoal: false, baseWeight: 100 },
            { name: "Tiro de esquina", type: "corner", isGoal: false, baseWeight: 80 },
            { name: "Remate al arco", type: "shot", isGoal: false, baseWeight: 70 },
            { name: "Penal", type: "penalty", isGoal: true, baseWeight: 15 },
            { name: "Gol", type: "goal", isGoal: true, baseWeight: 25 },
            { name: "Afuera", type: "miss", isGoal: false, baseWeight: 60 }
        ];
        
        this.currentMatch = null;
        this.matchActive = false;
        this.loadTeamsFromStorage();
        this.init();
    }
    
    init() {
        this.populateTeamSelectors();
        this.setupEventListeners();
    }
    
    loadTeamsFromStorage() {
        const savedTeams = localStorage.getItem('footballTeams');
        if (savedTeams) {
            const parsedTeams = JSON.parse(savedTeams);
            if (Array.isArray(parsedTeams) && parsedTeams.length > 0) {
                this.teams = parsedTeams;
            }
        }
    }
    
    saveTeamsToStorage() {
        localStorage.setItem('footballTeams', JSON.stringify(this.teams));
    }
    
    populateTeamSelectors() {
        const localSelect = document.getElementById('localTeam');
        const visitorSelect = document.getElementById('visitorTeam');
        
        if (!localSelect || !visitorSelect) return;
        
        localSelect.innerHTML = '';
        visitorSelect.innerHTML = '';
        
        this.teams.forEach(team => {
            const option1 = document.createElement('option');
            option1.value = team;
            option1.textContent = team;
            localSelect.appendChild(option1);
            
            const option2 = document.createElement('option');
            option2.value = team;
            option2.textContent = team;
            visitorSelect.appendChild(option2);
        });
        
        // Seleccionar valores predeterminados si existen
        if (this.teams.length > 0) {
            localSelect.value = this.teams[0];
            visitorSelect.value = this.teams.length > 1 ? this.teams[1] : this.teams[0];
        }
    }
    
    addTeam(teamName) {
        if (!teamName || teamName.trim() === '') {
            this.showNotification('Por favor ingrese un nombre válido', 'error');
            return false;
        }
        
        const normalizedName = teamName.trim().toUpperCase();
        if (this.teams.includes(normalizedName)) {
            this.showNotification('Este equipo ya existe', 'error');
            return false;
        }
        
        this.teams.push(normalizedName);
        this.saveTeamsToStorage();
        this.populateTeamSelectors();
        this.showNotification(`Equipo ${normalizedName} agregado exitosamente`, 'success');
        return true;
    }
    
    getRandomAction() {
        // Penal errado tiene menos probabilidad
        // Ajustamos pesos para hacer más realista
        const weightedActions = [];
        
        this.actions.forEach(action => {
            let weight = action.baseWeight;
            
            // Reducir probabilidad de penal (solo para que sea más raro)
            if (action.name === "Penal") {
                weight = 8; // Muy baja probabilidad
            }
            // Penal y gol fue combinado en el evento penal
            // Gol normal tiene probabilidad media
            
            for (let i = 0; i < weight; i++) {
                weightedActions.push(action);
            }
        });
        
        const selectedAction = weightedActions[Math.floor(Math.random() * weightedActions.length)];
        
        // Procesar penal
        if (selectedAction.name === "Penal") {
            const golProbabilidad = Math.random() < 0.75; // 75% de convertir penal
            if (golProbabilidad) {
                return { 
                    name: "Penal y Gol", 
                    type: "penalty-goal", 
                    isGoal: true 
                };
            } else {
                return { 
                    name: "Penal y Errado", 
                    type: "penalty-miss", 
                    isGoal: false 
                };
            }
        }
        
        return selectedAction;
    }
    
    startMatch(localTeam, visitorTeam) {
        if (localTeam === visitorTeam) {
            this.showNotification('¡Los equipos deben ser diferentes!', 'error');
            return false;
        }
        
        this.currentMatch = {
            localTeam: localTeam,
            visitorTeam: visitorTeam,
            localScore: 0,
            visitorScore: 0,
            minute: 0,
            half: 1,
            actions: [],
            isFinished: false
        };
        
        this.matchActive = true;
        this.updateMatchUI();
        this.addLogMessage(`🏁 ¡COMIENZA EL PARTIDO! ${localTeam} vs ${visitorTeam}`, 'system');
        this.addLogMessage(`⚽ ¡Que comience la acción!`, 'system');
        
        return true;
    }
    
    simulateAction() {
        if (!this.matchActive || !this.currentMatch || this.currentMatch.isFinished) {
            this.showNotification('El partido no está activo o ya finalizó', 'error');
            return;
        }
        
        // Incrementar minuto (entre 1-5 minutos por acción)
        const minuteIncrement = Math.floor(Math.random() * 5) + 1;
        this.currentMatch.minute += minuteIncrement;
        
        // Control de tiempos
        if (this.currentMatch.minute >= 45 && this.currentMatch.half === 1) {
            this.currentMatch.half = 2;
            this.currentMatch.minute = 45;
            this.addLogMessage(`⏰ ¡FIN DEL PRIMER TIEMPO! Descanso.`, 'system');
            this.updateMatchUI();
            return;
        }
        
        if (this.currentMatch.minute >= 90 && this.currentMatch.half === 2) {
            this.endMatch();
            return;
        }
        
        // Obtener acción aleatoria
        const action = this.getRandomAction();
        let actionText = '';
        let scoringTeam = null;
        
        // Determinar qué equipo ataca
        const attackingTeam = Math.random() < 0.5 ? 'local' : 'visitor';
        
        if (action.isGoal) {
            if (attackingTeam === 'local') {
                this.currentMatch.localScore++;
                scoringTeam = this.currentMatch.localTeam;
            } else {
                this.currentMatch.visitorScore++;
                scoringTeam = this.currentMatch.visitorTeam;
            }
            
            actionText = `⚽ ¡GOOOOL! ${scoringTeam} anota un ${action.name} al minuto ${this.currentMatch.minute}'`;
        } else {
            const teamName = attackingTeam === 'local' ? this.currentMatch.localTeam : this.currentMatch.visitorTeam;
            actionText = `📊 ${teamName}: ${action.name} al minuto ${this.currentMatch.minute}'`;
        }
        
        this.currentMatch.actions.push({
            minute: this.currentMatch.minute,
            action: action,
            team: attackingTeam,
            text: actionText
        });
        
        this.addLogMessage(actionText, action.type);
        this.updateMatchUI();
        
        // Verificar si el partido llegó al final
        if (this.currentMatch.minute >= 90 && this.currentMatch.half === 2) {
            this.endMatch();
        }
    }
    
    endMatch() {
        if (!this.currentMatch || this.currentMatch.isFinished) return;
        
        this.currentMatch.isFinished = true;
        this.matchActive = false;
        
        const winner = this.getWinner();
        let endMessage = `🏁 ¡FINAL DEL PARTIDO! `;
        
        if (winner === 'local') {
            endMessage += `${this.currentMatch.localTeam} ${this.currentMatch.localScore} - ${this.currentMatch.visitorScore} ${this.currentMatch.visitorTeam}. ¡Gana ${this.currentMatch.localTeam}!`;
        } else if (winner === 'visitor') {
            endMessage += `${this.currentMatch.localTeam} ${this.currentMatch.localScore} - ${this.currentMatch.visitorScore} ${this.currentMatch.visitorTeam}. ¡Gana ${this.currentMatch.visitorTeam}!`;
        } else {
            endMessage += `${this.currentMatch.localTeam} ${this.currentMatch.localScore} - ${this.currentMatch.visitorScore} ${this.currentMatch.visitorTeam}. ¡EMPATE!`;
        }
        
        this.addLogMessage(endMessage, 'system');
        this.addLogMessage(`📊 TOTAL DE ACCIONES: ${this.currentMatch.actions.length}`, 'system');
        
        const finishBtn = document.getElementById('endMatchBtn');
        const simulateBtn = document.getElementById('simulateActionBtn');
        if (finishBtn) finishBtn.disabled = true;
        if (simulateBtn) simulateBtn.disabled = true;
        
        this.showNotification(endMessage, 'info');
    }
    
    getWinner() {
        if (this.currentMatch.localScore > this.currentMatch.visitorScore) return 'local';
        if (this.currentMatch.visitorScore > this.currentMatch.localScore) return 'visitor';
        return 'draw';
    }
    
    resetMatch() {
        this.currentMatch = null;
        this.matchActive = false;
        
        const matchPanel = document.getElementById('matchPanel');
        if (matchPanel) matchPanel.style.display = 'none';
        
        const startBtn = document.getElementById('startMatchBtn');
        if (startBtn) startBtn.disabled = false;
        
        // Limpiar logs
        const logContainer = document.getElementById('logContainer');
        if (logContainer) {
            logContainer.innerHTML = '<div class="log-message system">⚽ Selecciona equipos y comienza un nuevo partido</div>';
        }
        
        this.showNotification('Partido reiniciado', 'info');
    }
    
    updateMatchUI() {
        if (!this.currentMatch) return;
        
        document.getElementById('localTeamName').textContent = this.currentMatch.localTeam;
        document.getElementById('visitorTeamName').textContent = this.currentMatch.visitorTeam;
        document.getElementById('localScore').textContent = this.currentMatch.localScore;
        document.getElementById('visitorScore').textContent = this.currentMatch.visitorScore;
        
        const minutes = this.currentMatch.minute;
        const displayMinutes = Math.min(minutes, 90);
        document.getElementById('matchTime').textContent = `${displayMinutes}:${Math.floor(Math.random() * 60)}`;
        
        const halfText = this.currentMatch.half === 1 ? 'Primer Tiempo' : 'Segundo Tiempo';
        if (this.currentMatch.minute >= 90 && this.currentMatch.half === 2) {
            document.getElementById('halfInfo').textContent = 'Finalizado';
        } else {
            document.getElementById('halfInfo').textContent = halfText;
        }
    }
    
    addLogMessage(message, type) {
        const logContainer = document.getElementById('logContainer');
        if (!logContainer) return;
        
        const logEntry = document.createElement('div');
        logEntry.className = `log-message ${type}`;
        logEntry.innerHTML = message;
        logContainer.appendChild(logEntry);
        
        // Auto-scroll al último mensaje
        logContainer.scrollTop = logContainer.scrollHeight;
        
        // Limitar logs antiguos (mantener últimos 100)
        while (logContainer.children.length > 100) {
            logContainer.removeChild(logContainer.firstChild);
        }
    }
    
    showNotification(message, type) {
        // Crear notificación temporal
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.textContent = message;
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            padding: 15px 20px;
            background: ${type === 'success' ? '#28a745' : type === 'error' ? '#dc3545' : '#17a2b8'};
            color: white;
            border-radius: 10px;
            z-index: 1000;
            animation: slideInRight 0.3s ease-out;
            box-shadow: 0 5px 15px rgba(0,0,0,0.3);
        `;
        
        document.body.appendChild(notification);
        
        setTimeout(() => {
            notification.style.animation = 'slideOutRight 0.3s ease-out';
            setTimeout(() => notification.remove(), 300);
        }, 3000);
    }
    
    setupEventListeners() {
        const addTeamBtn = document.getElementById('addTeamBtn');
        const startMatchBtn = document.getElementById('startMatchBtn');
        const resetMatchBtn = document.getElementById('resetMatchBtn');
        const simulateActionBtn = document.getElementById('simulateActionBtn');
        const endMatchBtn = document.getElementById('endMatchBtn');
        
        if (addTeamBtn) {
            addTeamBtn.addEventListener('click', () => {
                const input = document.getElementById('newTeamName');
                if (input) {
                    this.addTeam(input.value);
                    input.value = '';
                }
            });
        }
        
        if (startMatchBtn) {
            startMatchBtn.addEventListener('click', () => {
                const localSelect = document.getElementById('localTeam');
                const visitorSelect = document.getElementById('visitorTeam');
                
                if (localSelect && visitorSelect) {
                    const success = this.startMatch(localSelect.value, visitorSelect.value);
                    if (success) {
                        document.getElementById('matchPanel').style.display = 'block';
                        startMatchBtn.disabled = true;
                        
                        const finishBtn = document.getElementById('endMatchBtn');
                        const simulateBtn = document.getElementById('simulateActionBtn');
                        if (finishBtn) finishBtn.disabled = false;
                        if (simulateBtn) simulateBtn.disabled = false;
                    }
                }
            });
        }
        
        if (resetMatchBtn) {
            resetMatchBtn.addEventListener('click', () => this.resetMatch());
        }
        
        if (simulateActionBtn) {
            simulateActionBtn.addEventListener('click', () => this.simulateAction());
        }
        
        if (endMatchBtn) {
            endMatchBtn.addEventListener('click', () => this.endMatch());
        }
        
        // Enter key para añadir equipo
        const teamInput = document.getElementById('newTeamName');
        if (teamInput) {
            teamInput.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') {
                    this.addTeam(teamInput.value);
                    teamInput.value = '';
                }
            });
        }
    }
}

// Inicializar el simulador cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', () => {
    new MatchSimulator();
});