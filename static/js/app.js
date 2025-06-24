// Main application JavaScript
class TaskSchedulerApp {
    constructor() {
        this.currentAlgorithm = 'priority';
        this.tasks = [];
        this.chart = null;
        this.init();
    }

    init() {
        this.bindEvents();
        this.loadTasks();
        this.updateQuantumVisibility();
    }

    bindEvents() {
        // Task form submission
        document.getElementById('task-form').addEventListener('submit', (e) => {
            e.preventDefault();
            this.addTask();
        });

        // Edit task form submission
        document.getElementById('edit-task-form').addEventListener('submit', (e) => {
            e.preventDefault();
            this.updateTask();
        });

        // Algorithm selection
        document.querySelectorAll('input[name="algorithm"]').forEach(radio => {
            radio.addEventListener('change', (e) => {
                this.currentAlgorithm = e.target.value;
                this.updateQuantumVisibility();
                this.renderTaskList(); // Re-render task list based on selected algorithm
            });
        });

        // Quantum input visibility
        document.getElementById('quantum-input').addEventListener('change', () => {
            if (this.currentAlgorithm === 'round_robin') {
                generateSchedule();
            }
        });
    }

    updateQuantumVisibility() {
        const quantumGroup = document.getElementById('quantum-input').parentElement;
        quantumGroup.style.display = this.currentAlgorithm === 'round_robin' ? 'flex' : 'none';
    }

    async addTask() {
        const formData = {
            name: document.getElementById('task-name').value,
            priority: parseInt(document.getElementById('task-priority').value),
            duration: parseInt(document.getElementById('task-duration').value),
            arrival_time: 0
        };

        try {
            const response = await fetch('/api/tasks', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(formData)
            });

            const result = await response.json();

            if (result.success) {
                this.showAlert('Task added successfully', 'success');
                document.getElementById('task-form').reset();
                this.loadTasks();
            } else {
                this.showAlert(result.error, 'danger');
            }
        } catch (error) {
            this.showAlert('Failed to add task', 'danger');
            console.error('Error adding task:', error);
        }
    }

    async loadTasks() {
        try {
            const response = await fetch('/api/tasks');
            const result = await response.json();

            if (result.success) {
                this.tasks = result.tasks;
                this.renderTaskList();
            } else {
                this.showAlert(result.error, 'danger');
            }
        } catch (error) {
            this.showAlert('Failed to load tasks', 'danger');
            console.error('Error loading tasks:', error);
        }
    }

    renderTaskList() {
        const taskList = document.getElementById('task-list');
        
        if (this.tasks.length === 0) {
            taskList.innerHTML = `
                <div class="empty-state">
                    <div class="empty-state-icon">
                        <i class="fas fa-inbox"></i>
                    </div>
                    <p>No tasks available. Add your first task to get started!</p>
                </div>
            `;
            return;
        }

        // Sort tasks based on current algorithm
        let sortedTasks = [...this.tasks];
        
        switch(this.currentAlgorithm) {
            case 'priority':
                sortedTasks.sort((a, b) => {
                    if (a.status !== b.status) {
                        const statusOrder = { 'pending': 0, 'executing': 1, 'completed': 2 };
                        return statusOrder[a.status] - statusOrder[b.status];
                    }
                    return a.priority - b.priority;
                });
                break;
            case 'fcfs':
                sortedTasks.sort((a, b) => {
                    if (a.status !== b.status) {
                        const statusOrder = { 'pending': 0, 'executing': 1, 'completed': 2 };
                        return statusOrder[a.status] - statusOrder[b.status];
                    }
                    return new Date(a.created_at) - new Date(b.created_at);
                });
                break;
            case 'sjf':
                sortedTasks.sort((a, b) => {
                    if (a.status !== b.status) {
                        const statusOrder = { 'pending': 0, 'executing': 1, 'completed': 2 };
                        return statusOrder[a.status] - statusOrder[b.status];
                    }
                    return a.duration - b.duration;
                });
                break;
            case 'round_robin':
                sortedTasks.sort((a, b) => {
                    if (a.status !== b.status) {
                        const statusOrder = { 'pending': 0, 'executing': 1, 'completed': 2 };
                        return statusOrder[a.status] - statusOrder[b.status];
                    }
                    return new Date(a.created_at) - new Date(b.created_at);
                });
                break;
            default:
                sortedTasks.sort((a, b) => {
                    if (a.status !== b.status) {
                        const statusOrder = { 'pending': 0, 'executing': 1, 'completed': 2 };
                        return statusOrder[a.status] - statusOrder[b.status];
                    }
                    return a.priority - b.priority;
                });
        }

        taskList.innerHTML = sortedTasks.map(task => `
            <div class="task-item card mb-2 priority-${task.priority}">
                <div class="card-body py-2">
                    <div class="d-flex justify-content-between align-items-center">
                        <div class="flex-grow-1">
                            <h6 class="card-title mb-1">${this.escapeHtml(task.name)}</h6>
                            <small class="text-muted">
                                Priority: ${task.priority} | 
                                Duration: ${task.duration} hrs
                            </small>
                        </div>
                        <div class="d-flex align-items-center gap-2">
                            <span class="badge status-badge ${this.getStatusBadgeClass(task.status)}">
                                ${task.status.charAt(0).toUpperCase() + task.status.slice(1)}
                            </span>
                            <div class="task-actions">
                                <button class="btn btn-sm btn-outline-primary" onclick="app.editTask(${task.id})">
                                    <i class="fas fa-edit"></i>
                                </button>
                                <button class="btn btn-sm btn-outline-success" onclick="app.completeTask(${task.id})" 
                                        ${task.status !== 'executing' ? 'disabled' : ''}>
                                    <i class="fas fa-check"></i>
                                </button>
                                <button class="btn btn-sm btn-outline-danger" onclick="app.deleteTask(${task.id})">
                                    <i class="fas fa-trash"></i>
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `).join('');
    }

    getStatusBadgeClass(status) {
        const classes = {
            'pending': 'bg-secondary',
            'executing': 'bg-warning text-dark',
            'completed': 'bg-success'
        };
        return classes[status] || 'bg-secondary';
    }

    editTask(taskId) {
        const task = this.tasks.find(t => t.id === taskId);
        if (!task) return;

        document.getElementById('edit-task-id').value = task.id;
        document.getElementById('edit-task-name').value = task.name;
        document.getElementById('edit-task-priority').value = task.priority;
        document.getElementById('edit-task-duration').value = task.duration;

        const modal = new bootstrap.Modal(document.getElementById('task-modal'));
        modal.show();
    }

    async updateTask() {
        const taskId = document.getElementById('edit-task-id').value;
        const formData = {
            name: document.getElementById('edit-task-name').value,
            priority: parseInt(document.getElementById('edit-task-priority').value),
            duration: parseInt(document.getElementById('edit-task-duration').value),
            arrival_time: 0
        };

        try {
            const response = await fetch(`/api/tasks/${taskId}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(formData)
            });

            const result = await response.json();

            if (result.success) {
                this.showAlert('Task updated successfully', 'success');
                const modal = bootstrap.Modal.getInstance(document.getElementById('task-modal'));
                modal.hide();
                this.loadTasks();
            } else {
                this.showAlert(result.error, 'danger');
            }
        } catch (error) {
            this.showAlert('Failed to update task', 'danger');
            console.error('Error updating task:', error);
        }
    }

    async deleteTask(taskId) {
        if (!confirm('Are you sure you want to delete this task?')) return;

        try {
            const response = await fetch(`/api/tasks/${taskId}`, {
                method: 'DELETE'
            });

            const result = await response.json();

            if (result.success) {
                this.showAlert('Task deleted successfully', 'success');
                this.loadTasks();
            } else {
                this.showAlert(result.error, 'danger');
            }
        } catch (error) {
            this.showAlert('Failed to delete task', 'danger');
            console.error('Error deleting task:', error);
        }
    }

    async completeTask(taskId) {
        try {
            const response = await fetch(`/api/complete-task/${taskId}`);
            const result = await response.json();

            if (result.success) {
                this.showAlert(result.message, 'success');
                this.loadTasks();
            } else {
                this.showAlert(result.error, 'danger');
            }
        } catch (error) {
            this.showAlert('Failed to complete task', 'danger');
            console.error('Error completing task:', error);
        }
    }

    showAlert(message, type) {
        const alertContainer = document.getElementById('alert-container');
        const alert = document.createElement('div');
        alert.className = `alert alert-${type} alert-dismissible fade show`;
        alert.innerHTML = `
            ${message}
            <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
        `;
        
        alertContainer.appendChild(alert);
        
        // Auto-dismiss after 5 seconds
        setTimeout(() => {
            if (alert.parentNode) {
                alert.remove();
            }
        }, 5000);
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

// Global functions for event handlers
async function generateSchedule() {
    const quantum = document.getElementById('quantum-input').value;
    const url = `/api/schedule/${app.currentAlgorithm}?quantum=${quantum}`;
    
    try {
        const response = await fetch(url);
        const result = await response.json();
        
        if (result.success) {
            ganttChart.updateChart(result.gantt_data);
            updateComparisonMetrics(result.gantt_data);
        } else {
            app.showAlert(result.error, 'danger');
        }
    } catch (error) {
        app.showAlert('Failed to generate schedule', 'danger');
        console.error('Error generating schedule:', error);
    }
}

async function executeNextTask() {
    try {
        const response = await fetch(`/api/execute-next/${app.currentAlgorithm}`);
        const result = await response.json();
        
        if (result.success) {
            app.showAlert(result.message, 'success');
            app.loadTasks();
        } else {
            app.showAlert(result.error, 'warning');
        }
    } catch (error) {
        app.showAlert('Failed to execute task', 'danger');
        console.error('Error executing task:', error);
    }
}

async function refreshTasks() {
    await app.loadTasks();
}

async function resetTasks() {
    if (!confirm('Are you sure you want to reset all tasks to pending status?')) return;
    
    try {
        const response = await fetch('/api/reset-tasks');
        const result = await response.json();
        
        if (result.success) {
            app.showAlert(result.message, 'success');
            app.loadTasks();
        } else {
            app.showAlert(result.error, 'danger');
        }
    } catch (error) {
        app.showAlert('Failed to reset tasks', 'danger');
        console.error('Error resetting tasks:', error);
    }
}

function exportChart() {
    if (ganttChart.chart) {
        const url = ganttChart.chart.toBase64Image();
        const link = document.createElement('a');
        link.download = `gantt-chart-${app.currentAlgorithm}.png`;
        link.href = url;
        link.click();
    } else {
        app.showAlert('No chart to export', 'warning');
    }
}

function updateComparisonMetrics(ganttData) {
    const metricsContainer = document.getElementById('comparison-metrics');
    
    if (!ganttData || ganttData.datasets.length === 0) {
        metricsContainer.innerHTML = '<div class="col-12 text-center text-muted">No data available for comparison</div>';
        return;
    }
    
    const totalTime = ganttData.total_time;
    const taskCount = ganttData.datasets.length;
    const avgTurnaroundTime = totalTime / taskCount;
    
    metricsContainer.innerHTML = `
        <div class="col-md-3">
            <div class="metric-card">
                <div class="metric-value">${totalTime}</div>
                <div class="metric-label">Total Time</div>
            </div>
        </div>
        <div class="col-md-3">
            <div class="metric-card">
                <div class="metric-value">${taskCount}</div>
                <div class="metric-label">Tasks</div>
            </div>
        </div>
        <div class="col-md-3">
            <div class="metric-card">
                <div class="metric-value">${avgTurnaroundTime.toFixed(1)}</div>
                <div class="metric-label">Avg Turnaround</div>
            </div>
        </div>
        <div class="col-md-3">
            <div class="metric-card">
                <div class="metric-value">${ganttData.algorithm}</div>
                <div class="metric-label">Algorithm</div>
            </div>
        </div>
    `;
}

// Initialize the application
const app = new TaskSchedulerApp();
