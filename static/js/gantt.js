// Gantt Chart Management
class GanttChart {
    constructor() {
        this.chart = null;
        this.canvas = document.getElementById('gantt-chart');
        this.ctx = this.canvas.getContext('2d');
        this.initChart();
    }

    initChart() {
        this.chart = new Chart(this.ctx, {
            type: 'bar',
            data: {
                labels: [],
                datasets: []
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                indexAxis: 'y',
                scales: {
                    x: {
                        type: 'linear',
                        position: 'bottom',
                        title: {
                            display: true,
                            text: 'Time Units'
                        },
                        grid: {
                            display: true,
                            color: 'rgba(255, 255, 255, 0.1)'
                        }
                    },
                    y: {
                        title: {
                            display: true,
                            text: 'Tasks'
                        },
                        grid: {
                            display: false
                        }
                    }
                },
                plugins: {
                    title: {
                        display: true,
                        text: 'Task Scheduling Gantt Chart'
                    },
                    legend: {
                        display: false
                    },
                    tooltip: {
                        callbacks: {
                            title: function(context) {
                                return context[0].label;
                            },
                            label: function(context) {
                                const data = context.parsed;
                                const dataset = context.dataset.data[0];
                                return [
                                    `Start: ${data.x[0]}`,
                                    `End: ${data.x[1]}`,
                                    `Duration: ${dataset.duration}`,
                                    `Priority: ${dataset.priority}`
                                ];
                            }
                        }
                    }
                },
                interaction: {
                    intersect: false,
                    mode: 'nearest'
                },
                animation: {
                    duration: 1000,
                    easing: 'easeInOutQuart'
                }
            }
        });
    }

    updateChart(ganttData) {
        if (!ganttData || !ganttData.datasets || ganttData.datasets.length === 0) {
            this.showEmptyState();
            return;
        }

        this.hideEmptyState();

        // Transform data for Chart.js
        const transformedData = {
            labels: ganttData.labels,
            datasets: ganttData.datasets.map(dataset => ({
                label: dataset.label,
                data: dataset.data.map(item => ({
                    x: item.x,
                    y: ganttData.labels.indexOf(dataset.label)
                })),
                backgroundColor: dataset.backgroundColor,
                borderColor: dataset.borderColor,
                borderWidth: dataset.borderWidth,
                barThickness: 20,
                maxBarThickness: 30
            }))
        };

        // Update chart title
        this.chart.options.plugins.title.text = `${ganttData.algorithm} Scheduling - Gantt Chart`;
        
        // Update chart data
        this.chart.data = transformedData;
        this.chart.update('active');

        // Update chart info
        this.updateChartInfo(ganttData);
    }

    updateChartInfo(ganttData) {
        const chartInfo = document.getElementById('chart-info');
        chartInfo.innerHTML = `
            <div class="row text-center">
                <div class="col-md-3">
                    <strong>Algorithm:</strong> ${ganttData.algorithm}
                </div>
                <div class="col-md-3">
                    <strong>Total Time:</strong> ${ganttData.total_time} units
                </div>
                <div class="col-md-3">
                    <strong>Tasks:</strong> ${ganttData.labels.length}
                </div>
                <div class="col-md-3">
                    <strong>Efficiency:</strong> ${this.calculateEfficiency(ganttData)}%
                </div>
            </div>
            <div class="chart-legend mt-3">
                ${this.generateLegend(ganttData)}
            </div>
        `;
    }

    calculateEfficiency(ganttData) {
        if (!ganttData.datasets || ganttData.datasets.length === 0) return 0;
        
        const totalWorkTime = ganttData.datasets.reduce((sum, dataset) => {
            return sum + (dataset.data[0]?.duration || 0);
        }, 0);
        
        const efficiency = (totalWorkTime / ganttData.total_time) * 100;
        return Math.round(efficiency);
    }

    generateLegend(ganttData) {
        const priorities = new Set();
        ganttData.datasets.forEach(dataset => {
            if (dataset.data[0]?.priority) {
                priorities.add(dataset.data[0].priority);
            }
        });

        const priorityNames = {
            1: 'Highest',
            2: 'High',
            3: 'Medium',
            4: 'Low',
            5: 'Lowest'
        };

        const priorityColors = {
            1: '#dc3545',
            2: '#fd7e14',
            3: '#ffc107',
            4: '#20c997',
            5: '#6f42c1'
        };

        return Array.from(priorities).sort().map(priority => `
            <div class="legend-item">
                <div class="legend-color" style="background-color: ${priorityColors[priority]}"></div>
                <span>Priority ${priority} (${priorityNames[priority]})</span>
            </div>
        `).join('');
    }

    showEmptyState() {
        const chartInfo = document.getElementById('chart-info');
        chartInfo.innerHTML = `
            <div class="empty-state">
                <div class="empty-state-icon">
                    <i class="fas fa-chart-bar"></i>
                </div>
                <p>No tasks to display. Add some tasks and generate a schedule to see the Gantt chart.</p>
            </div>
        `;
        
        // Clear the chart
        this.chart.data.labels = [];
        this.chart.data.datasets = [];
        this.chart.update();
    }

    hideEmptyState() {
        // This method is called when we have data to show
        // The chart info will be updated with actual data
    }

    destroy() {
        if (this.chart) {
            this.chart.destroy();
        }
    }

    resize() {
        if (this.chart) {
            this.chart.resize();
        }
    }
}

// Algorithm-specific chart configurations
const algorithmConfigs = {
    priority: {
        title: 'Priority-Based Scheduling',
        description: 'Tasks are executed in order of priority (1 = highest priority)',
        color: '#007bff'
    },
    fcfs: {
        title: 'First Come First Serve',
        description: 'Tasks are executed in the order they arrive',
        color: '#28a745'
    },
    sjf: {
        title: 'Shortest Job First',
        description: 'Tasks with shorter duration are executed first',
        color: '#ffc107'
    },
    round_robin: {
        title: 'Round Robin Scheduling',
        description: 'Tasks are executed in turns with a time quantum',
        color: '#dc3545'
    }
};

// Initialize Gantt chart
const ganttChart = new GanttChart();

// Handle window resize
window.addEventListener('resize', () => {
    ganttChart.resize();
});

// Export functions for chart management
window.ganttChart = ganttChart;
window.algorithmConfigs = algorithmConfigs;
