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
        this.penaltyShootout = null;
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
        const weightedActions = [];
        
        this.actions.forEach(action => {
            let weight = action.baseWeight;
            
            if (action.name === "Penal") {
                weight = 8;
            }
            
            for (let i = 0; i < weight; i++) {
                weightedActions.push(action);
            }
        });
        
        const selectedAction = weightedActions[Math.floor(Math.random() * weightedActions.length)];
        
        if (selectedAction.name === "Penal") {
            const golProbabilidad = Math.random() < 0.75;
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
            isFinished: false,
            isPenaltyShootout: false,
            overtime: false
        };
        
        this.matchActive = true;
        this.hidePenaltyPanel();
        this.updateMatchUI();
        this.addLogMessage(`🏁 ¡COMIENZA EL PARTIDO! ${localTeam} vs ${visitorTeam}`, 'system');
        this.addLogMessage(`⚽ ¡Que comience la acción!`, 'system');
        
        // Habilitar botones
        const simulateBtn = document.getElementById('simulateActionBtn');
        const endMatchBtn = document.getElementById('endMatchBtn');
        if (simulateBtn) simulateBtn.disabled = false;
        if (endMatchBtn) endMatchBtn.disabled = false;
        
        return true;
    }
    
    simulateAction() {
        if (!this.matchActive || !this.currentMatch || this.currentMatch.isFinished) {
            this.showNotification('El partido no está activo o ya finalizó', 'error');
            return;
        }
        
        if (this.currentMatch.isPenaltyShootout) {
            this.simulatePenalty();
            return;
        }
        
        const minuteIncrement = Math.floor(Math.random() * 5) + 1;
        this.currentMatch.minute += minuteIncrement;
        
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
        
        const action = this.getRandomAction();
        let actionText = '';
        let scoringTeam = null;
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
        
        if (this.currentMatch.minute >= 90 && this.currentMatch.half === 2) {
            this.endMatch();
        }
    }
    
    endMatch() {
        if (!this.currentMatch || this.currentMatch.isFinished) return;
        
        const isDraw = this.currentMatch.localScore === this.currentMatch.visitorScore;
        
        if (isDraw && !this.currentMatch.isPenaltyShootout) {
            this.addLogMessage(`🤝 ¡EMPATE! ${this.currentMatch.localScore} - ${this.currentMatch.visitorScore}`, 'system');
            this.addLogMessage(`⚽ Se requiere definición por penales`, 'system');
            this.showPenaltyPanel();
            return;
        }
        
        this.finishMatch();
    }
    
    showPenaltyPanel() {
        const penaltyPanel = document.getElementById('penaltyPanel');
        const penaltyBtn = document.getElementById('goToPenaltiesBtn');
        const simulateOnlyPenaltiesBtn = document.getElementById('simulateOnlyPenaltiesBtn');
        
        if (penaltyPanel) penaltyPanel.style.display = 'block';
        if (penaltyBtn) penaltyBtn.disabled = false;
        if (simulateOnlyPenaltiesBtn) simulateOnlyPenaltiesBtn.disabled = false;
        
        // Deshabilitar botones de simulación normal
        const simulateBtn = document.getElementById('simulateActionBtn');
        const endMatchBtn = document.getElementById('endMatchBtn');
        if (simulateBtn) simulateBtn.disabled = true;
        if (endMatchBtn) endMatchBtn.disabled = true;
        
        this.addLogMessage(`🎯 Se activó la instancia de penales. ¡Presiona "Ir a Penales" para comenzar!`, 'system');
    }
    
    hidePenaltyPanel() {
        const penaltyPanel = document.getElementById('penaltyPanel');
        if (penaltyPanel) penaltyPanel.style.display = 'none';
    }
    
    startPenaltyShootout() {
        if (!this.currentMatch) return;
        
        this.currentMatch.isPenaltyShootout = true;
        this.currentMatch.penaltyShootout = {
            localScore: 0,
            visitorScore: 0,
            round: 0,
            totalRounds: 5,
            isFinished: false,
            penalties: []
        };
        
        this.hidePenaltyPanel();
        this.addLogMessage(`🎯 ¡COMIENZA LA DEFINICIÓN POR PENALES!`, 'system');
        this.addLogMessage(`📋 Serán 5 rondas. Si persiste el empate, se definirá en muerte súbita`, 'system');
        
        // Habilitar simulación para penales
        const simulateBtn = document.getElementById('simulateActionBtn');
        if (simulateBtn) {
            simulateBtn.disabled = false;
            simulateBtn.textContent = '🎯 SIMULAR PENAL';
        }
        
        this.updatePenaltyUI();
    }
    
    simulatePenalty() {
        if (!this.currentMatch || !this.currentMatch.penaltyShootout) return;
        
        const ps = this.currentMatch.penaltyShootout;
        
        if (ps.isFinished) {
            this.addLogMessage(`🏆 La definición por penales ya finalizó`, 'system');
            return;
        }
        
        // Determinar qué equipo patea (local primero)
        const isLocalTurn = ps.round % 2 === 0;
        const currentTeam = isLocalTurn ? this.currentMatch.localTeam : this.currentMatch.visitorTeam;
        
        // Probabilidad de gol: 75%
        const isGoal = Math.random() < 0.75;
        
        if (isGoal) {
            if (isLocalTurn) {
                ps.localScore++;
            } else {
                ps.visitorScore++;
            }
            this.addLogMessage(`🎯 ¡GOOOOOOL! ${currentTeam} anota el penal`, 'penalty-goal');
        } else {
            this.addLogMessage(`❌ ${currentTeam} falla el penal!`, 'penalty-miss');
        }
        
        ps.penalties.push({
            round: Math.floor(ps.round / 2) + 1,
            team: currentTeam,
            goal: isGoal
        });
        
        ps.round++;
        
        this.updatePenaltyUI();
        
        // Verificar si terminaron las 5 rondas
        if (ps.round >= 10) { // 5 rondas = 10 penales (5 cada uno)
            if (ps.localScore !== ps.visitorScore) {
                this.finishPenaltyShootout();
            } else {
                // Muerte súbita
                this.addLogMessage(`⚡ ¡EMPATE EN PENALES! Continuamos con muerte súbita...`, 'system');
                ps.totalRounds++;
            }
        }
    }
    
    finishPenaltyShootout() {
        const ps = this.currentMatch.penaltyShootout;
        ps.isFinished = true;
        this.currentMatch.isFinished = true;
        this.matchActive = false;
        
        const winner = ps.localScore > ps.visitorScore ? 'local' : 'visitor';
        const winnerName = winner === 'local' ? this.currentMatch.localTeam : this.currentMatch.visitorTeam;
        const loserName = winner === 'local' ? this.currentMatch.visitorTeam : this.currentMatch.localTeam;
        
        this.addLogMessage(`🏆 ¡DEFINICIÓN POR PENALES FINALIZADA!`, 'system');
        this.addLogMessage(`📊 Marcador final: ${this.currentMatch.localTeam} ${ps.localScore} - ${ps.visitorScore} ${this.currentMatch.visitorTeam}`, 'system');
        this.addLogMessage(`🏆 ¡${winnerName} GANA POR PENALES!`, 'system');
        
        // Deshabilitar botones
        const simulateBtn = document.getElementById('simulateActionBtn');
        const endMatchBtn = document.getElementById('endMatchBtn');
        if (simulateBtn) simulateBtn.disabled = true;
        if (endMatchBtn) endMatchBtn.disabled = true;
        
        this.updatePenaltyUI(true);
    }
    
    updatePenaltyUI(finished = false) {
        const ps = this.currentMatch?.penaltyShootout;
        if (!ps) return;
        
        const penaltyScoreElement = document.getElementById('penaltyScore');
        if (penaltyScoreElement) {
            penaltyScoreElement.textContent = `${ps.localScore} - ${ps.visitorScore}`;
        }
        
        const penaltyRoundElement = document.getElementById('penaltyRound');
        if (penaltyRoundElement) {
            if (finished) {
                penaltyRoundElement.textContent = 'FINALIZADO';
            } else {
                const currentRound = Math.floor(ps.round / 2) + 1;
                penaltyRoundElement.textContent = `${currentRound} / ${ps.totalRounds}`;
            }
        }
    }
    
    finishMatch() {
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
    
    simulateOnlyPenalties() {
        // Seleccionar equipos actuales o usar los seleccionados
        const localSelect = document.getElementById('localTeam');
        const visitorSelect = document.getElementById('visitorTeam');
        
        if (localSelect && visitorSelect) {
            this.currentMatch = {
                localTeam: localSelect.value,
                visitorTeam: visitorSelect.value,
                localScore: 0,
                visitorScore: 0,
                minute: 0,
                half: 1,
                actions: [],
                isFinished: false,
                isPenaltyShootout: false
            };
            
            this.matchActive = true;
            this.updateMatchUI();
            document.getElementById('matchPanel').style.display = 'block';
            
            this.addLogMessage(`🎯 MODO SOLO PENALES`, 'system');
            this.addLogMessage(`🏆 ${this.currentMatch.localTeam} vs ${this.currentMatch.visitorTeam}`, 'system');
            
            this.startPenaltyShootout();
        }
    }
    
    getWinner() {
        if (this.currentMatch.localScore > this.currentMatch.visitorScore) return 'local';
        if (this.currentMatch.visitorScore > this.currentMatch.localScore) return 'visitor';
        return 'draw';
    }
    
    resetMatch() {
        this.currentMatch = null;
        this.matchActive = false;
        this.penaltyShootout = null;
        
        const matchPanel = document.getElementById('matchPanel');
        if (matchPanel) matchPanel.style.display = 'none';
        
        const startBtn = document.getElementById('startMatchBtn');
        if (startBtn) startBtn.disabled = false;
        
        const simulateBtn = document.getElementById('simulateActionBtn');
        if (simulateBtn) {
            simulateBtn.disabled = false;
            simulateBtn.textContent = '🎲 SIMULAR ACCIÓN';
        }
        
        this.hidePenaltyPanel();
        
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
        const seconds = Math.floor(Math.random() * 60);
        document.getElementById('matchTime').textContent = `${displayMinutes}:${seconds.toString().padStart(2, '0')}`;
        
        const halfText = this.currentMatch.half === 1 ? 'Primer Tiempo' : 'Segundo Tiempo';
        if (this.currentMatch.isPenaltyShootout) {
            document.getElementById('halfInfo').textContent = 'DEFINICIÓN POR PENALES';
        } else if (this.currentMatch.minute >= 90 && this.currentMatch.half === 2) {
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
        
        logContainer.scrollTop = logContainer.scrollHeight;
        
        while (logContainer.children.length > 100) {
            logContainer.removeChild(logContainer.firstChild);
        }
    }
    
    showNotification(message, type) {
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
        const goToPenaltiesBtn = document.getElementById('goToPenaltiesBtn');
        const simulateOnlyPenaltiesBtn = document.getElementById('simulateOnlyPenaltiesBtn');
        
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
        
        if (goToPenaltiesBtn) {
            goToPenaltiesBtn.addEventListener('click', () => this.startPenaltyShootout());
        }
        
        if (simulateOnlyPenaltiesBtn) {
            simulateOnlyPenaltiesBtn.addEventListener('click', () => this.simulateOnlyPenalties());
        }
        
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

document.addEventListener('DOMContentLoaded', () => {
    new MatchSimulator();
});

