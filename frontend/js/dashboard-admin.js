/* ===========================================
   DASHBOARD DE ADMINISTRADOR
   =========================================== */

// Variables globales del dashboard admin
let dashboardData = {};
let roomsData = [];
let reservationsData = [];
let paymentsData = [];

/**
 * Inicializar dashboard de administrador
 */
function initializeAdminDashboard() {
    Logger.info('Inicializando dashboard de administrador');

    // Verificar permisos
    if (!AppState.checkRole(['administrador'])) {
        return;
    }

    // Configurar funcionalidades específicas del admin
    setupAdminEventListeners();
    setupRoomManagement();
    setupReservationManagement();
    
    // Cargar datos iniciales
    loadDashboardData();
}

/**
 * Configurar event listeners específicos del administrador
 */
function setupAdminEventListeners() {
    // Botón para agregar habitación
    const addRoomBtn = document.getElementById('addRoomBtn');
    if (addRoomBtn) {
        addRoomBtn.addEventListener('click', () => {
            openRoomModal();
        });
    }

    // Botones de refresh
    const refreshButtons = {
        'refreshPendingReservations': loadPendingReservations,
        'refreshReservationsBtn': loadReservationsData,
        'refreshPaymentsBtn': loadPaymentsData,
        'refreshStatsBtn': loadStatisticsData
    };

    Object.keys(refreshButtons).forEach(btnId => {
        const btn = document.getElementById(btnId);
        if (btn) {
            btn.addEventListener('click', refreshButtons[btnId]);
        }
    });

    // Filtros de habitaciones
    const roomFilters = ['roomTypeFilter', 'roomStatusFilter', 'roomSearchInput'];
    roomFilters.forEach(filterId => {
        const filter = document.getElementById(filterId);
        if (filter) {
            filter.addEventListener('change', filterRooms);
            if (filterId === 'roomSearchInput') {
                filter.addEventListener('input', debounce(filterRooms, 300));
            }
        }
    });

    // Filtros de reservas
    const reservationFilters = ['reservationStatusFilter', 'reservationDateFrom', 'reservationDateTo'];
    reservationFilters.forEach(filterId => {
        const filter = document.getElementById(filterId);
        if (filter) {
            filter.addEventListener('change', filterReservations);
        }
    });
}

/**
 * Cargar datos del dashboard principal
 */
async function loadDashboardData() {
    try {
        Logger.info('Cargando datos del dashboard admin');

        const response = await ApiClient.get('/dashboard/admin');
        
        if (response.success) {
            dashboardData = response.data;
            updateDashboardStats();
            updateDashboardCharts();
            loadPendingReservations();
        } else {
            handleError(new AppError(response.message), 'Cargar dashboard');
        }

    } catch (error) {
        handleError(error, 'Cargar dashboard');
    }
}

/**
 * Actualizar estadísticas del dashboard
 */
function updateDashboardStats() {
    const stats = dashboardData.rooms;
    const currentMonth = dashboardData.currentMonth;

    // Actualizar contadores
    updateStatElement('totalRooms', stats.total);
    updateStatElement('availableRooms', stats.available);
    updateStatElement('occupiedRooms', stats.occupied);
    updateStatElement('maintenanceRooms', stats.maintenance);
    updateStatElement('occupancyRate', `${stats.occupancyRate}%`);
    updateStatElement('monthlyIncome', Formatter.formatPrice(currentMonth.income));
}

/**
 * Actualizar elemento de estadística
 */
function updateStatElement(elementId, value) {
    const element = document.getElementById(elementId);
    if (element) {
        // Animación de conteo
        animateValue(element, 0, value, 1000);
    }
}

/**
 * Animar valor numérico
 */
function animateValue(element, start, end, duration) {
    const isNumeric = !isNaN(parseFloat(end));
    
    if (!isNumeric) {
        element.textContent = end;
        return;
    }

    const endValue = parseFloat(end);
    const startTime = performance.now();

    function updateValue(currentTime) {
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);
        
        const current = start + (endValue - start) * progress;
        
        if (element.id === 'monthlyIncome') {
            element.textContent = Formatter.formatPrice(current);
        } else if (element.id === 'occupancyRate') {
            element.textContent = `${current.toFixed(1)}%`;
        } else {
            element.textContent = Math.round(current);
        }

        if (progress < 1) {
            requestAnimationFrame(updateValue);
        }
    }

    requestAnimationFrame(updateValue);
}

/**
 * Actualizar gráficos del dashboard
 */
function updateDashboardCharts() {
    // Gráfico de ingresos mensuales
    updateIncomeChart();
    
    // Gráfico de ocupación por tipo
    updateOccupancyChart();
}

/**
 * Actualizar gráfico de ingresos
 */
function updateIncomeChart() {
    const ctx = document.getElementById('incomeChart');
    if (!ctx || !dashboardData.monthlyIncome) return;

    const monthlyData = dashboardData.monthlyIncome;
    
    const labels = monthlyData.map(item => {
        const months = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun',
                       'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
        return `${months[item.mes - 1]} ${item.año}`;
    });

    const data = monthlyData.map(item => item.total);

    new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                label: 'Ingresos Mensuales',
                data: data,
                borderColor: 'rgb(37, 99, 235)',
                backgroundColor: 'rgba(37, 99, 235, 0.1)',
                borderWidth: 3,
                fill: true,
                tension: 0.4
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
 * Actualizar gráfico de ocupación
 */
function updateOccupancyChart() {
    const ctx = document.getElementById('occupancyChart');
    if (!ctx || !dashboardData.rooms) return;

    // Datos simulados por tipo de habitación
    const roomTypes = ['Individual', 'Doble', 'Matrimonial', 'Suite', 'Familiar'];
    const occupancyData = [75, 85, 90, 60, 70]; // Porcentajes simulados

    new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: roomTypes,
            datasets: [{
                data: occupancyData,
                backgroundColor: [
                    'rgb(37, 99, 235)',   // Azul
                    'rgb(5, 150, 105)',   // Verde
                    'rgb(217, 119, 6)',   // Naranja
                    'rgb(220, 38, 38)',   // Rojo
                    'rgb(107, 114, 128)'  // Gris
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
                }
            }
        }
    });
}

/**
 * Cargar reservas pendientes
 */
async function loadPendingReservations() {
    try {
        const container = document.getElementById('pendingReservationsContainer');
        if (!container) return;

        container.innerHTML = `
            <div class="loading">
                <i class="fas fa-spinner fa-spin"></i>
                Cargando reservas pendientes...
            </div>
        `;

        const response = await ApiClient.get('/reservations', { estado: 'pendiente' });
        
        if (response.success && response.data.length > 0) {
            container.innerHTML = response.data.map(reservation => `
                <div class="pending-reservation-item">
                    <div class="reservation-info">
                        <div class="reservation-header">
                            <span class="reservation-id">#${reservation.id}</span>
                            <span class="reservation-date">${Formatter.formatDate(reservation.created_at)}</span>
                        </div>
                        <div class="reservation-details">
                            <p><strong>${reservation.username}</strong> - ${reservation.email}</p>
                            <p>Habitación ${reservation.habitacion_numero} (${Formatter.capitalize(reservation.habitacion_tipo)})</p>
                            <p>${Formatter.formatDate(reservation.fecha_checkin)} - ${Formatter.formatDate(reservation.fecha_checkout)}</p>
                            <p><strong>Total: ${Formatter.formatPrice(reservation.precio_total)}</strong></p>
                        </div>
                    </div>
                    <div class="reservation-actions">
                        <button class="btn success sm" onclick="confirmReservation(${reservation.id})">
                            <i class="fas fa-check"></i>
                            Confirmar
                        </button>
                        <button class="btn danger sm" onclick="cancelReservation(${reservation.id})">
                            <i class="fas fa-times"></i>
                            Rechazar
                        </button>
                    </div>
                </div>
            `).join('');
        } else {
            container.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-calendar-check"></i>
                    <p>No hay reservas pendientes</p>
                </div>
            `;
        }

    } catch (error) {
        handleError(error, 'Cargar reservas pendientes');
    }
}

/**
 * Configurar gestión de habitaciones
 */
function setupRoomManagement() {
    // Modal de habitación
    const roomModal = document.getElementById('roomModal');
    const closeRoomModal = document.getElementById('closeRoomModal');
    const cancelRoomForm = document.getElementById('cancelRoomForm');
    const roomForm = document.getElementById('roomForm');

    if (closeRoomModal) {
        closeRoomModal.addEventListener('click', () => {
            UI.toggleModal('roomModal', false);
        });
    }

    if (cancelRoomForm) {
        cancelRoomForm.addEventListener('click', () => {
            UI.toggleModal('roomModal', false);
        });
    }

    if (roomForm) {
        roomForm.addEventListener('submit', handleRoomForm);
    }

    // Cerrar modal al hacer click fuera
    if (roomModal) {
        roomModal.addEventListener('click', (e) => {
            if (e.target === roomModal) {
                UI.toggleModal('roomModal', false);
            }
        });
    }
}

/**
 * Abrir modal para agregar/editar habitación
 */
function openRoomModal(roomData = null) {
    const modalTitle = document.getElementById('roomModalTitle');
    const roomForm = document.getElementById('roomForm');

    if (roomData) {
        // Modo edición
        modalTitle.textContent = 'Editar Habitación';
        FormUtils.populateForm('roomForm', roomData);
        document.getElementById('roomId').value = roomData.id;
    } else {
        // Modo creación
        modalTitle.textContent = 'Agregar Habitación';
        UI.clearForm('roomForm');
        document.getElementById('roomId').value = '';
    }

    UI.clearFormErrors('roomForm');
    UI.toggleModal('roomModal', true);
}

/**
 * Manejar formulario de habitación
 */
async function handleRoomForm(e) {
    e.preventDefault();
    
    const roomId = document.getElementById('roomId').value;
    const isEditing = !!roomId;
    const formData = FormUtils.getFormData('roomForm');

    try {
        let response;
        
        if (isEditing) {
            response = await ApiClient.put(`/rooms/${roomId}`, formData);
        } else {
            response = await ApiClient.post('/rooms', formData);
        }

        if (response.success) {
            UI.showAlert(
                isEditing ? 'Habitación actualizada exitosamente' : 'Habitación creada exitosamente',
                'success'
            );
            
            UI.toggleModal('roomModal', false);
            loadRoomsData(); // Recargar lista de habitaciones
        } else {
            UI.showAlert(response.message || 'Error guardando habitación', 'error');
        }

    } catch (error) {
        handleError(error, isEditing ? 'Actualizar habitación' : 'Crear habitación');
    }
}

/**
 * Cargar datos de habitaciones
 */
async function loadRoomsData() {
    try {
        const response = await ApiClient.get('/rooms');
        
        if (response.success) {
            roomsData = response.data;
            renderRoomsGrid();
        } else {
            handleError(new AppError(response.message), 'Cargar habitaciones');
        }

    } catch (error) {
        handleError(error, 'Cargar habitaciones');
    }
}

/**
 * Renderizar grid de habitaciones
 */
function renderRoomsGrid() {
    const roomsGrid = document.getElementById('roomsGrid');
    if (!roomsGrid) return;

    if (roomsData.length === 0) {
        roomsGrid.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-bed"></i>
                <h3>No hay habitaciones</h3>
                <p>Comienza agregando la primera habitación</p>
                <button class="btn primary" onclick="openRoomModal()">
                    <i class="fas fa-plus"></i>
                    Agregar Primera Habitación
                </button>
            </div>
        `;
        return;
    }

    roomsGrid.innerHTML = roomsData.map(room => `
        <div class="room-card" data-room-id="${room.id}">
            <div class="room-header">
                <div class="room-number">${room.numero}</div>
                <div class="room-type">${Formatter.capitalize(room.tipo)}</div>
                <div class="room-status">
                    ${formatStatus(room.estado)}
                </div>
            </div>
            <div class="room-content">
                <div class="room-price">
                    ${Formatter.formatPrice(room.precio)}
                    <span>/noche</span>
                </div>
                <div class="room-description">
                    ${room.descripcion || 'Sin descripción disponible'}
                </div>
                <div class="room-details">
                    <div class="room-capacity">
                        <i class="fas fa-users"></i>
                        <span>${room.capacidad} huéspedes</span>
                    </div>
                </div>
                ${room.amenidades ? `
                    <div class="room-amenities">
                        <div class="room-amenities-title">Amenidades</div>
                        <div class="amenities-list">
                            ${room.amenidades.split(',').map(amenity => `
                                <span class="amenity-tag">${amenity.trim()}</span>
                            `).join('')}
                        </div>
                    </div>
                ` : ''}
                <div class="room-actions">
                    <button class="btn secondary sm" onclick="editRoom(${room.id})">
                        <i class="fas fa-edit"></i>
                        Editar
                    </button>
                    <button class="btn warning sm" onclick="toggleRoomStatus(${room.id}, '${room.estado}')">
                        <i class="fas fa-exchange-alt"></i>
                        ${getStatusToggleText(room.estado)}
                    </button>
                    <button class="btn danger sm" onclick="deleteRoom(${room.id})">
                        <i class="fas fa-trash"></i>
                        Eliminar
                    </button>
                </div>
            </div>
        </div>
    `).join('');
}

/**
 * Obtener texto del botón de cambio de estado
 */
function getStatusToggleText(currentStatus) {
    const nextStatus = {
        'disponible': 'Ocupar',
        'ocupada': 'Liberar',
        'mantenimiento': 'Habilitar'
    };
    return nextStatus[currentStatus] || 'Cambiar';
}

/**
 * Filtrar habitaciones
 */
function filterRooms() {
    const typeFilter = document.getElementById('roomTypeFilter').value;
    const statusFilter = document.getElementById('roomStatusFilter').value;
    const searchFilter = document.getElementById('roomSearchInput').value.toLowerCase();

    const filteredRooms = roomsData.filter(room => {
        const matchesType = !typeFilter || room.tipo === typeFilter;
        const matchesStatus = !statusFilter || room.estado === statusFilter;
        const matchesSearch = !searchFilter || room.numero.toLowerCase().includes(searchFilter);

        return matchesType && matchesStatus && matchesSearch;
    });

    // Temporalmente actualizar roomsData para el renderizado
    const originalData = roomsData;
    roomsData = filteredRooms;
    renderRoomsGrid();
    roomsData = originalData; // Restaurar datos originales
}

/**
 * Editar habitación
 */
function editRoom(roomId) {
    const room = roomsData.find(r => r.id === roomId);
    if (room) {
        openRoomModal(room);
    }
}

/**
 * Cambiar estado de habitación
 */
async function toggleRoomStatus(roomId, currentStatus) {
    const nextStatus = {
        'disponible': 'ocupada',
        'ocupada': 'disponible',
        'mantenimiento': 'disponible'
    };

    const newStatus = nextStatus[currentStatus];
    
    if (!newStatus) {
        UI.showAlert('No se puede cambiar el estado de esta habitación', 'warning');
        return;
    }

    try {
        const response = await ApiClient.put(`/rooms/${roomId}`, { estado: newStatus });
        
        if (response.success) {
            UI.showAlert(`Habitación marcada como ${newStatus}`, 'success');
            loadRoomsData(); // Recargar datos
        } else {
            UI.showAlert(response.message || 'Error cambiando estado', 'error');
        }

    } catch (error) {
        handleError(error, 'Cambiar estado de habitación');
    }
}

/**
 * Eliminar habitación
 */
async function deleteRoom(roomId) {
    const room = roomsData.find(r => r.id === roomId);
    if (!room) return;

    const confirmDelete = confirm(
        `¿Estás seguro de eliminar la habitación ${room.numero}?\n\nEsta acción no se puede deshacer.`
    );
    
    if (!confirmDelete) return;

    try {
        const response = await ApiClient.delete(`/rooms/${roomId}`);
        
        if (response.success) {
            UI.showAlert('Habitación eliminada exitosamente', 'success');
            loadRoomsData(); // Recargar datos
        } else {
            UI.showAlert(response.message || 'Error eliminando habitación', 'error');
        }

    } catch (error) {
        handleError(error, 'Eliminar habitación');
    }
}

/**
 * Configurar gestión de reservas
 */
function setupReservationManagement() {
    // Los event listeners ya están configurados en setupAdminEventListeners
}

/**
 * Cargar datos de reservas
 */
async function loadReservationsData() {
    try {
        const filters = {
            estado: document.getElementById('reservationStatusFilter')?.value || '',
            fecha_desde: document.getElementById('reservationDateFrom')?.value || '',
            fecha_hasta: document.getElementById('reservationDateTo')?.value || ''
        };

        const response = await ApiClient.get('/reservations', filters);
        
        if (response.success) {
            reservationsData = response.data;
            renderReservationsTable();
        } else {
            handleError(new AppError(response.message), 'Cargar reservas');
        }

    } catch (error) {
        handleError(error, 'Cargar reservas');
    }
}

/**
 * Renderizar tabla de reservas
 */
function renderReservationsTable() {
    const tableBody = document.getElementById('reservationsTableBody');
    if (!tableBody) return;

    if (reservationsData.length === 0) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="8" class="empty-state">
                    <i class="fas fa-calendar-times"></i>
                    <p>No hay reservas que mostrar</p>
                </td>
            </tr>
        `;
        return;
    }

    tableBody.innerHTML = reservationsData.map(reservation => `
        <tr>
            <td>#${reservation.id}</td>
            <td>
                <div class="user-info-cell">
                    <strong>${reservation.username}</strong>
                    <small>${reservation.email}</small>
                </div>
            </td>
            <td>${reservation.habitacion_numero} - ${Formatter.capitalize(reservation.habitacion_tipo)}</td>
            <td>
                <div class="date-range">
                    <small>Check-in:</small> ${Formatter.formatDate(reservation.fecha_checkin)}<br>
                    <small>Check-out:</small> ${Formatter.formatDate(reservation.fecha_checkout)}
                    <small>(${reservation.noches} noches)</small>
                </div>
            </td>
            <td>${reservation.huespedes}</td>
            <td><strong>${Formatter.formatPrice(reservation.precio_total)}</strong></td>
            <td>${formatStatus(reservation.estado)}</td>
            <td>
                <div class="action-buttons">
                    ${reservation.estado === 'pendiente' ? `
                        <button class="btn success sm" onclick="confirmReservation(${reservation.id})" title="Confirmar">
                            <i class="fas fa-check"></i>
                        </button>
                    ` : ''}
                    ${reservation.estado !== 'cancelada' && reservation.estado !== 'completada' ? `
                        <button class="btn danger sm" onclick="cancelReservation(${reservation.id})" title="Cancelar">
                            <i class="fas fa-times"></i>
                        </button>
                    ` : ''}
                    <button class="btn secondary sm" onclick="viewReservationDetails(${reservation.id})" title="Ver detalles">
                        <i class="fas fa-eye"></i>
                    </button>
                </div>
            </td>
        </tr>
    `).join('');
}

/**
 * Filtrar reservas
 */
function filterReservations() {
    loadReservationsData(); // Recargar con filtros aplicados
}

/**
 * Confirmar reserva
 */
async function confirmReservation(reservationId) {
    try {
        const response = await ApiClient.put(`/reservations/${reservationId}/confirm`);
        
        if (response.success) {
            UI.showAlert('Reserva confirmada exitosamente', 'success');
            loadReservationsData();
            loadPendingReservations();
            loadDashboardData(); // Actualizar estadísticas
        } else {
            UI.showAlert(response.message || 'Error confirmando reserva', 'error');
        }

    } catch (error) {
        handleError(error, 'Confirmar reserva');
    }
}

/**
 * Cancelar reserva
 */
async function cancelReservation(reservationId) {
    const confirmCancel = confirm('¿Estás seguro de cancelar esta reserva?');
    if (!confirmCancel) return;

    try {
        const response = await ApiClient.put(`/reservations/${reservationId}/cancel`);
        
        if (response.success) {
            UI.showAlert('Reserva cancelada exitosamente', 'success');
            loadReservationsData();
            loadPendingReservations();
            loadDashboardData(); // Actualizar estadísticas
        } else {
            UI.showAlert(response.message || 'Error cancelando reserva', 'error');
        }

    } catch (error) {
        handleError(error, 'Cancelar reserva');
    }
}

/**
 * Ver detalles de reserva
 */
function viewReservationDetails(reservationId) {
    const reservation = reservationsData.find(r => r.id === reservationId);
    if (!reservation) return;

    const details = `
        Reserva #${reservation.id}
        
        Cliente: ${reservation.username} (${reservation.email})
        Habitación: ${reservation.habitacion_numero} - ${Formatter.capitalize(reservation.habitacion_tipo)}
        Fechas: ${Formatter.formatDate(reservation.fecha_checkin)} - ${Formatter.formatDate(reservation.fecha_checkout)}
        Huéspedes: ${reservation.huespedes}
        Total: ${Formatter.formatPrice(reservation.precio_total)}
        Estado: ${Formatter.capitalize(reservation.estado)}
        
        ${reservation.observaciones ? `Observaciones: ${reservation.observaciones}` : ''}
    `;

    alert(details); // En una implementación real, esto sería un modal más elegante
}

/**
 * Función debounce para optimizar búsquedas
 */
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// Funciones globales para uso en HTML
window.openRoomModal = openRoomModal;
window.editRoom = editRoom;
window.toggleRoomStatus = toggleRoomStatus;
window.deleteRoom = deleteRoom;
window.confirmReservation = confirmReservation;
window.cancelReservation = cancelReservation;
window.viewReservationDetails = viewReservationDetails;
window.loadDashboardData = loadDashboardData;
window.loadRoomsData = loadRoomsData;
window.loadReservationsData = loadReservationsData;

// Inicializar cuando el DOM esté listo
DOMUtils.ready(() => {
    initializeAdminDashboard();
});