/* ===========================================
   DASHBOARD DE CONTADOR
   =========================================== */

// Variables globales del dashboard contador
let financialData = {};
let paymentsData = [];
let currentPeriod = 'month';

/**
 * Inicializar dashboard de contador
 */
function initializeAccountantDashboard() {
    Logger.info('Inicializando dashboard de contador');

    // Verificar permisos
    if (!AppState.checkRole(['contador'])) {
        return;
    }

    // Configurar funcionalidades específicas del contador
    setupAccountantEventListeners();
    setupReportPeriodSelector();
    
    // Cargar datos iniciales
    loadFinancialData();
    
    // Actualizar mes actual en el título
    updateCurrentMonthDisplay();
}

/**
 * Configurar event listeners específicos del contador
 */
function setupAccountantEventListeners() {
    // Botones de refresh
    const refreshButtons = {
        'refreshTopRooms': loadTopRooms,
        'refreshIncomeBtn': loadIncomeData,
        'refreshInvoicesBtn': loadInvoicesData,
        'refreshReportsBtn': loadReportsData,
        'refreshPaymentsBtn': loadPaymentsData
    };

    Object.keys(refreshButtons).forEach(btnId => {
        const btn = document.getElementById(btnId);
        if (btn) {
            btn.addEventListener('click', refreshButtons[btnId]);
        }
    });

    // Botones de exportación
    const exportIncomeBtn = document.getElementById('exportIncomeBtn');
    if (exportIncomeBtn) {
        exportIncomeBtn.addEventListener('click', exportIncomeReport);
    }

    const generateReportBtn = document.getElementById('generateReportBtn');
    if (generateReportBtn) {
        generateReportBtn.addEventListener('click', generatePDFReport);
    }

    // Filtros de pagos
    const paymentFilters = ['paymentMethodFilter', 'paymentStatusFilter', 'paymentDateFrom', 'paymentDateTo'];
    paymentFilters.forEach(filterId => {
        const filter = document.getElementById(filterId);
        if (filter) {
            filter.addEventListener('change', filterPayments);
        }
    });

    // Filtros de ingresos
    const applyIncomeFilters = document.getElementById('applyIncomeFilters');
    if (applyIncomeFilters) {
        applyIncomeFilters.addEventListener('click', applyIncomeFilters);
    }
}

/**
 * Cargar datos financieros principales
 */
async function loadFinancialData() {
    try {
        Logger.info('Cargando datos financieros');

        const response = await ApiClient.get('/dashboard/contador');
        
        if (response.success) {
            financialData = response.data;
            updateFinancialStats();
            updateFinancialCharts();
            loadTopRooms();
            loadRecentInvoices();
        } else {
            handleError(new AppError(response.message), 'Cargar datos financieros');
        }

    } catch (error) {
        handleError(error, 'Cargar datos financieros');
    }
}

/**
 * Actualizar estadísticas financieras
 */
function updateFinancialStats() {
    const currentMonth = financialData.currentMonth;

    updateStatElement('totalIncome', Formatter.formatPrice(currentMonth.ingresos_totales || 0));
    updateStatElement('totalTransactions', currentMonth.total_transacciones || 0);
    updateStatElement('averagePayment', Formatter.formatPrice(currentMonth.pago_promedio || 0));
    updateStatElement('uniqueClients', currentMonth.clientes_unicos || 0);
}

/**
 * Actualizar gráficos financieros
 */
function updateFinancialCharts() {
    updateDailyIncomeChart();
    updatePaymentMethodsChart();
}

/**
 * Actualizar gráfico de ingresos diarios
 */
function updateDailyIncomeChart() {
    const ctx = document.getElementById('dailyIncomeChart');
    if (!ctx || !financialData.dailyIncome) return;

    const dailyData = financialData.dailyIncome;
    
    // Generar datos para todos los días del mes
    const daysInMonth = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).getDate();
    const labels = [];
    const data = [];

    for (let day = 1; day <= daysInMonth; day++) {
        labels.push(day.toString());
        const dayData = dailyData.find(item => item.dia === day);
        data.push(dayData ? dayData.total : 0);
    }

    new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [{
                label: 'Ingresos Diarios',
                data: data,
                backgroundColor: 'rgba(37, 99, 235, 0.8)',
                borderColor: 'rgb(37, 99, 235)',
                borderWidth: 1,
                borderRadius: 4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        callback: function(value) {
                            return Formatter.formatPrice(value);
                        }
                    }
                },
                x: {
                    title: {
                        display: true,
                        text: 'Día del Mes'
                    }
                }
            }
        }
    });
}

/**
 * Actualizar gráfico de métodos de pago
 */
function updatePaymentMethodsChart() {
    const ctx = document.getElementById('paymentMethodsChart');
    if (!ctx || !financialData.paymentMethods) return;

    const paymentMethods = financialData.paymentMethods;
    
    const labels = paymentMethods.map(method => Formatter.capitalize(method.metodo_pago));
    const data = paymentMethods.map(method => method.total);
    const colors = [
        'rgb(37, 99, 235)',   // Azul
        'rgb(5, 150, 105)',   // Verde
        'rgb(217, 119, 6)',   // Naranja
        'rgb(220, 38, 38)',   // Rojo
        'rgb(107, 114, 128)'  // Gris
    ];

    new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: labels,
            datasets: [{
                data: data,
                backgroundColor: colors.slice(0, labels.length),
                borderWidth: 2,
                borderColor: '#ffffff'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        padding: 20,
                        usePointStyle: true
                    }
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            const total = context.dataset.data.reduce((a, b) => a + b, 0);
                            const percentage = ((context.parsed / total) * 100).toFixed(1);
                            return `${context.label}: ${Formatter.formatPrice(context.parsed)} (${percentage}%)`;
                        }
                    }
                }
            }
        }
    });
}

/**
 * Cargar habitaciones más rentables
 */
async function loadTopRooms() {
    try {
        const container = document.getElementById('topRoomsContainer');
        if (!container) return;

        const topRooms = financialData.topRooms || [];

        if (topRooms.length > 0) {
            container.innerHTML = `
                <div class="top-rooms-list">
                    ${topRooms.map((room, index) => `
                        <div class="top-room-item">
                            <div class="room-rank">
                                <span class="rank-number">${index + 1}</span>
                            </div>
                            <div class="room-info">
                                <div class="room-title">Habitación ${room.numero}</div>
                                <div class="room-type">${Formatter.capitalize(room.tipo)}</div>
                            </div>
                            <div class="room-stats">
                                <div class="stat">
                                    <span class="stat-label">Reservas:</span>
                                    <span class="stat-value">${room.total_reservas}</span>
                                </div>
                                <div class="stat">
                                    <span class="stat-label">Ingresos:</span>
                                    <span class="stat-value">${Formatter.formatPrice(room.ingresos_generados || 0)}</span>
                                </div>
                            </div>
                        </div>
                    `).join('')}
                </div>
            `;
        } else {
            container.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-chart-bar"></i>
                    <p>No hay datos de habitaciones disponibles</p>
                </div>
            `;
        }

    } catch (error) {
        handleError(error, 'Cargar habitaciones rentables');
    }
}

/**
 * Cargar facturas recientes
 */
async function loadRecentInvoices() {
    try {
        const tableBody = document.getElementById('recentInvoicesTableBody');
        if (!tableBody) return;

        const recentInvoices = financialData.recentInvoices || [];

        if (recentInvoices.length > 0) {
            tableBody.innerHTML = recentInvoices.map(invoice => `
                <tr>
                    <td>#${invoice.reserva_id.toString().padStart(6, '0')}</td>
                    <td>${invoice.username}</td>
                    <td>${invoice.habitacion_numero}</td>
                    <td>
                        <span class="payment-method-badge ${invoice.metodo_pago}">
                            ${getPaymentMethodIcon(invoice.metodo_pago)}
                            ${Formatter.capitalize(invoice.metodo_pago)}
                        </span>
                    </td>
                    <td><strong>${Formatter.formatPrice(invoice.monto)}</strong></td>
                    <td>${Formatter.formatDate(invoice.created_at)}</td>
                    <td>
                        <button class="btn secondary sm" onclick="viewInvoiceDetails('${invoice.transaction_id}')">
                            <i class="fas fa-eye"></i>
                            Ver
                        </button>
                    </td>
                </tr>
            `).join('');
        } else {
            tableBody.innerHTML = `
                <tr>
                    <td colspan="7" class="empty-state">
                        <i class="fas fa-file-invoice"></i>
                        <p>No hay facturas recientes</p>
                    </td>
                </tr>
            `;
        }

    } catch (error) {
        handleError(error, 'Cargar facturas recientes');
    }
}

/**
 * Obtener icono del método de pago
 */
function getPaymentMethodIcon(method) {
    const icons = {
        tarjeta: '<i class="fas fa-credit-card"></i>',
        pse: '<i class="fas fa-university"></i>',
        efectivo: '<i class="fas fa-money-bill"></i>',
        transferencia: '<i class="fas fa-exchange-alt"></i>'
    };
    
    return icons[method] || '<i class="fas fa-question-circle"></i>';
}

/**
 * Configurar selector de período para reportes
 */
function setupReportPeriodSelector() {
    const periodButtons = document.querySelectorAll('.period-btn');
    const customPeriod = document.getElementById('customPeriod');
    const applyCustomPeriod = document.getElementById('applyCustomPeriod');

    periodButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            // Actualizar botón activo
            periodButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');

            const period = btn.getAttribute('data-period');
            currentPeriod = period;

            // Mostrar/ocultar selector personalizado
            if (period === 'custom') {
                customPeriod.classList.remove('hidden');
            } else {
                customPeriod.classList.add('hidden');
                loadReportsData(period);
            }
        });
    });

    if (applyCustomPeriod) {
        applyCustomPeriod.addEventListener('click', () => {
            const startDate = document.getElementById('reportStartDate').value;
            const endDate = document.getElementById('reportEndDate').value;

            if (!startDate || !endDate) {
                UI.showAlert('Selecciona ambas fechas', 'warning');
                return;
            }

            if (new Date(startDate) >= new Date(endDate)) {
                UI.showAlert('La fecha de inicio debe ser anterior a la fecha de fin', 'error');
                return;
            }

            loadReportsData('custom', { startDate, endDate });
        });
    }
}

/**
 * Cargar datos de reportes
 */
async function loadReportsData(period = currentPeriod, customDates = null) {
    try {
        Logger.info('Cargando datos de reportes para período:', period);

        // En una implementación real, esto haría peticiones específicas según el período
        // Por ahora, usamos los datos existentes y simulamos diferentes períodos

        updateReportsCharts(period, customDates);
        updateKeyMetrics();

    } catch (error) {
        handleError(error, 'Cargar datos de reportes');
    }
}

/**
 * Actualizar gráficos de reportes
 */
function updateReportsCharts(period, customDates) {
    updateIncomeByCategoryChart();
    updateOccupancyTrendChart();
    updateMonthlyComparisonChart();
    updateClientDistributionChart();
}

/**
 * Actualizar gráfico de ingresos por categoría
 */
function updateIncomeByCategoryChart() {
    const ctx = document.getElementById('incomeByCategoryChart');
    if (!ctx) return;

    // Datos simulados por tipo de habitación
    const categories = ['Individual', 'Doble', 'Matrimonial', 'Suite', 'Familiar'];
    const incomeData = [1200000, 2800000, 3500000, 4200000, 2100000];

    new Chart(ctx, {
        type: 'bar',
        data: {
            labels: categories,
            datasets: [{
                label: 'Ingresos por Tipo',
                data: incomeData,
                backgroundColor: [
                    'rgba(37, 99, 235, 0.8)',
                    'rgba(5, 150, 105, 0.8)',
                    'rgba(217, 119, 6, 0.8)',
                    'rgba(220, 38, 38, 0.8)',
                    'rgba(107, 114, 128, 0.8)'
                ],
                borderColor: [
                    'rgb(37, 99, 235)',
                    'rgb(5, 150, 105)',
                    'rgb(217, 119, 6)',
                    'rgb(220, 38, 38)',
                    'rgb(107, 114, 128)'
                ],
                borderWidth: 1,
                borderRadius: 4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        callback: function(value) {
                            return Formatter.formatPrice(value);
                        }
                    }
                }
            }
        }
    });
}

/**
 * Actualizar gráfico de tendencia de ocupación
 */
function updateOccupancyTrendChart() {
    const ctx = document.getElementById('occupancyTrendChart');
    if (!ctx) return;

    // Datos simulados de ocupación por semana
    const weeks = ['Sem 1', 'Sem 2', 'Sem 3', 'Sem 4'];
    const occupancyData = [75, 82, 88, 79];

    new Chart(ctx, {
        type: 'line',
        data: {
            labels: weeks,
            datasets: [{
                label: 'Ocupación (%)',
                data: occupancyData,
                borderColor: 'rgb(5, 150, 105)',
                backgroundColor: 'rgba(5, 150, 105, 0.1)',
                borderWidth: 3,
                fill: true,
                tension: 0.4,
                pointBackgroundColor: 'rgb(5, 150, 105)',
                pointBorderColor: '#ffffff',
                pointBorderWidth: 2,
                pointRadius: 6
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    max: 100,
                    ticks: {
                        callback: function(value) {
                            return value + '%';
                        }
                    }
                }
            }
        }
    });
}

/**
 * Actualizar gráfico de comparación mensual
 */
function updateMonthlyComparisonChart() {
    const ctx = document.getElementById('monthlyComparisonChart');
    if (!ctx) return;

    // Datos simulados de comparación mensual
    const months = ['Oct', 'Nov', 'Dic', 'Ene'];
    const currentYear = [8500000, 9200000, 10100000, 8800000];
    const previousYear = [7800000, 8500000, 9300000, 8100000];

    new Chart(ctx, {
        type: 'bar',
        data: {
            labels: months,
            datasets: [
                {
                    label: '2025',
                    data: currentYear,
                    backgroundColor: 'rgba(37, 99, 235, 0.8)',
                    borderColor: 'rgb(37, 99, 235)',
                    borderWidth: 1
                },
                {
                    label: '2024',
                    data: previousYear,
                    backgroundColor: 'rgba(107, 114, 128, 0.8)',
                    borderColor: 'rgb(107, 114, 128)',
                    borderWidth: 1
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'top'
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        callback: function(value) {
                            return Formatter.formatPrice(value);
                        }
                    }
                }
            }
        }
    });
}

/**
 * Actualizar gráfico de distribución de clientes
 */
function updateClientDistributionChart() {
    const ctx = document.getElementById('clientDistributionChart');
    if (!ctx) return;

    // Datos simulados de tipos de cliente
    const clientTypes = ['Nuevos', 'Recurrentes', 'VIP', 'Corporativos'];
    const clientData = [35, 45, 15, 5];

    new Chart(ctx, {
        type: 'pie',
        data: {
            labels: clientTypes,
            datasets: [{
                data: clientData,
                backgroundColor: [
                    'rgb(37, 99, 235)',
                    'rgb(5, 150, 105)',
                    'rgb(217, 119, 6)',
                    'rgb(220, 38, 38)'
                ],
                borderWidth: 2,
                borderColor: '#ffffff'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        padding: 20,
                        usePointStyle: true
                    }
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            return `${context.label}: ${context.parsed}%`;
                        }
                    }
                }
            }
        }
    });
}

/**
 * Actualizar métricas clave
 */
function updateKeyMetrics() {
    // Calcular métricas simuladas
    const totalRooms = 10; // Número total de habitaciones
    const occupiedRooms = 7; // Habitaciones ocupadas
    const totalIncome = financialData.currentMonth?.ingresos_totales || 0;
    const totalTransactions = financialData.currentMonth?.total_transacciones || 0;

    // RevPAR = Ingresos totales / Total de habitaciones disponibles
    const revpar = totalRooms > 0 ? totalIncome / totalRooms : 0;
    
    // ADR = Ingresos totales / Habitaciones ocupadas
    const adr = occupiedRooms > 0 ? totalIncome / occupiedRooms : 0;
    
    // Tasa de ocupación
    const occupancyRate = totalRooms > 0 ? (occupiedRooms / totalRooms) * 100 : 0;
    
    // Valor promedio por cliente
    const avgCustomerValue = financialData.currentMonth?.pago_promedio || 0;

    // Actualizar elementos
    updateStatElement('revpar', Formatter.formatPrice(revpar));
    updateStatElement('adr', Formatter.formatPrice(adr));
    updateStatElement('occupancyRate', `${occupancyRate.toFixed(1)}%`);
    updateStatElement('avgCustomerValue', Formatter.formatPrice(avgCustomerValue));
}

/**
 * Cargar datos de pagos
 */
async function loadPaymentsData() {
    try {
        // En una implementación real, habría un endpoint específico para pagos
        const response = await ApiClient.get('/reservations');
        
        if (response.success) {
            // Simular datos de pagos basados en reservas confirmadas
            paymentsData = response.data
                .filter(r => r.estado === 'confirmada')
                .map(r => ({
                    id: r.id,
                    transaction_id: `TXN-${r.id}-${Date.now()}`,
                    username: r.username,
                    habitacion_numero: r.habitacion_numero,
                    metodo_pago: 'tarjeta', // Simulado
                    monto: r.precio_total,
                    created_at: r.created_at,
                    estado: 'completado'
                }));
            
            displayPaymentsTable();
        } else {
            handleError(new AppError(response.message), 'Cargar pagos');
        }

    } catch (error) {
        handleError(error, 'Cargar pagos');
    }
}

/**
 * Mostrar tabla de pagos
 */
function displayPaymentsTable() {
    const tableBody = document.getElementById('paymentsTableBody');
    if (!tableBody) return;

    if (paymentsData.length === 0) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="8" class="empty-state">
                    <i class="fas fa-credit-card"></i>
                    <p>No hay pagos registrados</p>
                </td>
            </tr>
        `;
        return;
    }

    tableBody.innerHTML = paymentsData.map(payment => `
        <tr>
            <td>
                <code class="transaction-id">${payment.transaction_id}</code>
            </td>
            <td>${payment.username}</td>
            <td>#${payment.id}</td>
            <td>
                <span class="payment-method-badge ${payment.metodo_pago}">
                    ${getPaymentMethodIcon(payment.metodo_pago)}
                    ${Formatter.capitalize(payment.metodo_pago)}
                </span>
            </td>
            <td><strong>${Formatter.formatPrice(payment.monto)}</strong></td>
            <td>${Formatter.formatDateTime(payment.created_at)}</td>
            <td>${formatStatus(payment.estado)}</td>
            <td>
                <button class="btn secondary sm" onclick="viewPaymentDetails('${payment.transaction_id}')">
                    <i class="fas fa-eye"></i>
                    Ver
                </button>
            </td>
        </tr>
    `).join('');
}

/**
 * Filtrar pagos
 */
function filterPayments() {
    const methodFilter = document.getElementById('paymentMethodFilter').value;
    const statusFilter = document.getElementById('paymentStatusFilter').value;
    const dateFrom = document.getElementById('paymentDateFrom').value;
    const dateTo = document.getElementById('paymentDateTo').value;

    let filteredPayments = [...paymentsData];

    if (methodFilter) {
        filteredPayments = filteredPayments.filter(p => p.metodo_pago === methodFilter);
    }

    if (statusFilter) {
        filteredPayments = filteredPayments.filter(p => p.estado === statusFilter);
    }

    if (dateFrom) {
        filteredPayments = filteredPayments.filter(p => 
            new Date(p.created_at) >= new Date(dateFrom)
        );
    }

    if (dateTo) {
        filteredPayments = filteredPayments.filter(p => 
            new Date(p.created_at) <= new Date(dateTo)
        );
    }

    // Temporalmente actualizar paymentsData para el renderizado
    const originalData = paymentsData;
    paymentsData = filteredPayments;
    displayPaymentsTable();
    paymentsData = originalData; // Restaurar datos originales
}

/**
 * Ver detalles de factura
 */
function viewInvoiceDetails(transactionId) {
    const details = `
        Detalles de Factura
        
        ID de Transacción: ${transactionId}
        Estado: Completado
        Fecha: ${new Date().toLocaleDateString('es-CO')}
        
        Esta funcionalidad se expandirá en futuras versiones.
    `;

    alert(details);
}

/**
 * Ver detalles de pago
 */
function viewPaymentDetails(transactionId) {
    const payment = paymentsData.find(p => p.transaction_id === transactionId);
    if (!payment) return;

    const details = `
        Detalles del Pago
        
        ID de Transacción: ${payment.transaction_id}
        Cliente: ${payment.username}
        Reserva: #${payment.id}
        Método: ${Formatter.capitalize(payment.metodo_pago)}
        Monto: ${Formatter.formatPrice(payment.monto)}
        Fecha: ${Formatter.formatDateTime(payment.created_at)}
        Estado: ${Formatter.capitalize(payment.estado)}
    `;

    alert(details);
}

/**
 * Exportar reporte de ingresos
 */
function exportIncomeReport() {
    UI.showAlert('Funcionalidad de exportación en desarrollo', 'info');
    
    // En una implementación real, esto generaría un archivo Excel o CSV
    Logger.info('Exportando reporte de ingresos...');
}

/**
 * Generar reporte PDF
 */
function generatePDFReport() {
    UI.showAlert('Generación de reporte PDF en desarrollo', 'info');
    
    // En una implementación real, esto generaría un PDF completo
    Logger.info('Generando reporte PDF...');
}

/**
 * Actualizar display del mes actual
 */
function updateCurrentMonthDisplay() {
    const currentMonthElement = document.getElementById('currentMonth');
    if (currentMonthElement) {
        const now = new Date();
        const monthName = now.toLocaleDateString('es-CO', { month: 'long', year: 'numeric' });
        currentMonthElement.textContent = Formatter.capitalize(monthName);
    }
}

// Funciones de carga de datos específicas
window.loadFinancialData = loadFinancialData;
window.loadIncomeData = () => loadReportsData();
window.loadInvoicesData = loadRecentInvoices;
window.loadReportsData = loadReportsData;
window.loadPaymentsData = loadPaymentsData;

// Funciones globales para uso en HTML
window.viewInvoiceDetails = viewInvoiceDetails;
window.viewPaymentDetails = viewPaymentDetails;

// Inicializar cuando el DOM esté listo
DOMUtils.ready(() => {
    initializeAccountantDashboard();
});