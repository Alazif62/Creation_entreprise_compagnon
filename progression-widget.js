/**
 * WIDGET DE PROGRESSION - Portail Entrepreneuriat
 * Pour intégrer dans n'importe quelle page
 * 
 * Usage :
 * 1. Inclure ce fichier : <script src="progression-widget.js"></script>
 * 2. Ajouter un div : <div id="progress-widget"></div>
 * 3. Initialiser : ProgressWidget.init('progress-widget');
 */

(function(window) {
    'use strict';
    
    const phases = [
        { id: 1, title: 'Idéation & Validation', duration: '3-4 sem' },
        { id: 2, title: 'Étude de Marché', duration: '4-6 sem' },
        { id: 3, title: 'Modèle Économique', duration: '2-3 sem' },
        { id: 4, title: 'Juridique & Admin', duration: '2-3 sem' },
        { id: 5, title: 'Prévisionnel Financier', duration: '3-4 sem' },
        { id: 6, title: 'Lancement & Pilotage', duration: 'Continu' }
    ];
    
    class ProgressWidget {
        constructor() {
            this.loadData();
        }
        
        loadData() {
            const saved = localStorage.getItem('portail_progression');
            this.data = saved ? JSON.parse(saved) : {
                completedPhases: [],
                currentPhase: 1,
                lastUpdate: new Date().toISOString()
            };
        }
        
        saveData() {
            this.data.lastUpdate = new Date().toISOString();
            localStorage.setItem('portail_progression', JSON.stringify(this.data));
        }
        
        markComplete(phaseId) {
            if (!this.data.completedPhases.includes(phaseId)) {
                this.data.completedPhases.push(phaseId);
                if (this.data.currentPhase === phaseId && phaseId < 6) {
                    this.data.currentPhase = phaseId + 1;
                }
                this.saveData();
                return true;
            }
            return false;
        }
        
        getPercentage() {
            return Math.round((this.data.completedPhases.length / phases.length) * 100);
        }
        
        render(containerId, options = {}) {
            const container = document.getElementById(containerId);
            if (!container) return;
            
            const percentage = this.getPercentage();
            const showPhases = options.showPhases !== false;
            const compact = options.compact === true;
            
            let html = `
                <div style="background:${compact ? 'transparent' : 'white'};padding:${compact ? '1rem' : '1.5rem'};border-radius:8px;${compact ? '' : 'box-shadow:0 2px 8px rgba(0,0,0,0.06);'}">
                    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.75rem">
                        <strong style="color:#8B5A3C;font-size:${compact ? '0.95rem' : '1.1rem'}">📊 Votre progression</strong>
                        <span style="font-size:${compact ? '1.25rem' : '1.75rem'};font-weight:700;color:#8B5A3C">${percentage}%</span>
                    </div>
                    
                    <div style="background:#E8DFD0;height:${compact ? '6px' : '10px'};border-radius:10px;overflow:hidden;margin-bottom:${showPhases ? '1rem' : '0.5rem'}">
                        <div style="background:linear-gradient(90deg,#8B5A3C,#C17A3D);height:100%;width:${percentage}%;transition:width 0.6s ease"></div>
                    </div>
                    
                    <div style="font-size:0.875rem;color:#5A534E">
                        Phase <strong>${this.data.currentPhase}</strong> en cours • 
                        <strong>${this.data.completedPhases.length}</strong>/${phases.length} terminées
                    </div>
            `;
            
            if (showPhases) {
                html += '<div style="margin-top:1rem;display:grid;gap:0.5rem">';
                phases.forEach(phase => {
                    const isCompleted = this.data.completedPhases.includes(phase.id);
                    const isCurrent = this.data.currentPhase === phase.id;
                    
                    html += `
                        <div style="display:flex;align-items:center;gap:0.75rem;padding:0.5rem 0.75rem;background:${isCompleted ? '#E6F4EA' : isCurrent ? '#FFF9F0' : '#F5F0E8'};border-radius:6px;border-left:3px solid ${isCompleted ? '#2C4A3E' : isCurrent ? '#8B5A3C' : '#D4C9B8'}">
                            <div style="width:24px;height:24px;border-radius:50%;background:${isCompleted ? '#2C4A3E' : isCurrent ? '#8B5A3C' : 'white'};color:${isCompleted || isCurrent ? 'white' : '#8B837C'};border:2px solid ${isCompleted ? '#2C4A3E' : isCurrent ? '#8B5A3C' : '#D4C9B8'};display:flex;align-items:center;justify-content:center;font-size:0.75rem;font-weight:700;flex-shrink:0">
                                ${isCompleted ? '✓' : phase.id}
                            </div>
                            <div style="flex:1">
                                <div style="font-weight:600;font-size:0.9rem;color:#2A2520">${phase.title}</div>
                                <div style="font-size:0.75rem;color:#8B837C">${phase.duration}</div>
                            </div>
                            <div style="font-size:0.75rem;font-weight:600;color:${isCompleted ? '#2C4A3E' : isCurrent ? '#8B5A3C' : '#8B837C'}">
                                ${isCompleted ? 'Terminée' : isCurrent ? 'En cours' : 'À venir'}
                            </div>
                        </div>
                    `;
                });
                html += '</div>';
            }
            
            html += '</div>';
            container.innerHTML = html;
        }
        
        init(containerId, options = {}) {
            this.render(containerId, options);
        }
    }
    
    // API publique
    window.ProgressWidget = {
        instance: new ProgressWidget(),
        
        init: function(containerId, options) {
            this.instance.init(containerId, options);
        },
        
        markComplete: function(phaseId) {
            const success = this.instance.markComplete(phaseId);
            if (success && this.lastContainerId) {
                this.instance.render(this.lastContainerId, this.lastOptions);
            }
            return success;
        },
        
        getPercentage: function() {
            return this.instance.getPercentage();
        },
        
        reset: function() {
            localStorage.removeItem('portail_progression');
            this.instance = new ProgressWidget();
            if (this.lastContainerId) {
                this.instance.render(this.lastContainerId, this.lastOptions);
            }
        }
    };
    
})(window);

// Auto-initialisation si un élément #progress-widget existe
document.addEventListener('DOMContentLoaded', function() {
    const container = document.getElementById('progress-widget');
    if (container) {
        ProgressWidget.init('progress-widget');
    }
});
