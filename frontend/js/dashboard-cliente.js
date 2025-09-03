/* ===========================================
   DASHBOARD DE CLIENTE
   =========================================== */

// Variables globales del dashboard cliente
let clientData = {};
let availableRooms = [];
let myReservations = [];
let selectedRoom = null;
let reservationDates = {};

/**
 * Inicializar dashboard de cliente
 */
function initializeClientDashboard() {
    Logger.info('Inicializando dashboard de cliente');

    // Verificar permisos
    if (!AppState.checkRole(['cliente'])) {
        return;
    }

    // Configurar funcionalidades específicas del cliente
    setupClientEventListeners();
    setupReservationWizard();
    setupPaymentForms();
    
    // Cargar datos iniciales
    loadClientDashboardData();
}

/**
 * Configurar event listeners específicos del cliente
 */
function setupClientEventListeners() {
    // Búsqueda de habitaciones
    const searchAvailabilityBtn = document.getElementById('searchAvailabilityBtn');
    if (searchAvailabilityBtn) {
        searchAvailabilityBtn.addEventListener('click', searchAvailableRooms);
    }

    // Aplicar filtros de habitaciones
    const applyFiltersBtn = document.getElementById('applyFiltersBtn');
    if (applyFiltersBtn) {
        applyFiltersBtn.addEventListener('click', applyRoomFilters);
    }

    // Filtrar mis reservas
    const filterMyReservationsBtn = document.getElementById('filterMyReservationsBtn');
    if (filterMyReservationsBtn) {
        filterMyReservationsBtn.addEventListener('click', loadMyReservations);
    }

    // Refresh de facturas
    const refreshInvoicesBtn = document.getElementById('refreshInvoicesBtn');
    if (refreshInvoicesBtn) {
        refreshInvoicesBtn.addEventListener('click', loadMyInvoices);
    }

    // Procesar pago
    const processPaymentBtn = document.getElementById('processPaymentBtn');
    if (processPaymentBtn) {
        processPaymentBtn.addEventListener('click', processPayment);
    }

    // Cambio de método de pago
    const paymentMethods = document.querySelectorAll('input[name="paymentMethod"]');
    paymentMethods.forEach(method => {
        method.addEventListener('change', togglePaymentForm);
    });

    // Formateo automático de campos de tarjeta
    setupCardFormatting();

    // Validación de fechas
    setupDateValidation();
}

/**
 * Cargar datos del dashboard del cliente
 */
async function loadClientDashboardData() {
    try {
        Logger.info('Cargando datos del dashboard cliente');

        const response = await ApiClient.get('/dashboard/cliente');
        
        if (response.success) {
            clientData = response.data;
            updateClientStats();
            displayNextReservation();
            displayRecentReservations();
        } else {
            handleError(new AppError(response.message), 'Cargar dashboard');
        }

    } catch (error) {
        handleError(error, 'Cargar dashboard');
    }
}

/**
 * Actualizar estadísticas del cliente
 */
function updateClientStats() {
    const stats = clientData.stats;

    updateStatElement('totalReservations', stats.total_reservas || 0);
    updateStatElement('confirmedReservations', stats.reservas_confirmadas || 0);
    updateStatElement('totalSpent', Formatter.formatPrice(stats.total_gastado || 0));
}

/**
 * Mostrar próxima reserva
 */
function displayNextReservation() {
    const container = document.getElementById('nextReservationContent');
    if (!container) return;

    const nextReservation = clientData.nextReservation;

    if (nextReservation) {
        const daysUntilCheckin = Math.ceil(
            (new Date(nextReservation.fecha_checkin) - new Date()) / (1000 * 60 * 60 * 24)
        );

        container.innerHTML = `
            <div class="next-reservation-details">
                <h4>
                    <i class="fas fa-calendar-check"></i>
                    Habitación ${nextReservation.habitacion_numero}
                </h4>
                <div class="reservation-detail-row">
                    <span>Tipo:</span>
                    <span>${Formatter.capitalize(nextReservation.habitacion_tipo)}</span>
                </div>
                <div class="reservation-detail-row">
                    <span>Check-in:</span>
                    <span>${Formatter.formatDate(nextReservation.fecha_checkin)}</span>
                </div>
                <div class="reservation-detail-row">
                    <span>Check-out:</span>
                    <span>${Formatter.formatDate(nextReservation.fecha_checkout)}</span>
                </div>
                <div class="reservation-detail-row">
                    <span>Huéspedes:</span>
                    <span>${nextReservation.huespedes}</span>
                </div>
                <div class="reservation-detail-row">
                    <span>Total:</span>
                    <span>${Formatter.formatPrice(nextReservation.precio_total)}</span>
                </div>
            </div>
            <div class="next-reservation-countdown">
                <p><strong>${daysUntilCheckin} días</strong> para tu próxima estadía</p>
                <button class="btn secondary" onclick="viewReservationDetails(${nextReservation.id})">
                    <i class="fas fa-eye"></i>
                    Ver Detalles
                </button>
            </div>
        `;
    } else {
        container.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-calendar-plus"></i>
                <h3>No tienes reservas próximas</h3>
                <p>¡Es hora de planear tu próxima estadía!</p>
                <button class="btn primary" onclick="navigateToSection('nueva-reserva')">
                    <i class="fas fa-plus"></i>
                    Hacer Reserva
                </button>
            </div>
        `;
    }
}

/**
 * Mostrar reservas recientes
 */
function displayRecentReservations() {
    const container = document.getElementById('recentReservationsContent');
    if (!container) return;

    const recentReservations = clientData.reservations?.slice(0, 3) || [];

    if (recentReservations.length > 0) {
        container.innerHTML = recentReservations.map(reservation => `
            <div class="recent-reservation-item">
                <div class="reservation-summary-row">
                    <div class="reservation-info">
                        <strong>Habitación ${reservation.habitacion_numero}</strong>
                        <span>${Formatter.formatDate(reservation.fecha_checkin)} - ${Formatter.formatDate(reservation.fecha_checkout)}</span>
                    </div>
                    <div class="reservation-status">
                        ${formatStatus(reservation.estado)}
                    </div>
                </div>
                <div class="reservation-amount">
                    ${Formatter.formatPrice(reservation.precio_total)}
                </div>
            </div>
        `).join('');
    } else {
        container.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-calendar"></i>
                <p>No tienes reservas recientes</p>
            </div>
        `;
    }
}

/**
 * Configurar wizard de reserva
 */
function setupReservationWizard() {
    // Los pasos del wizard se manejan mediante navegación de secciones
    // La lógica específica se implementa en las funciones de cada paso
}

/**
 * Buscar habitaciones disponibles
 */
async function searchAvailableRooms() {
    const checkinDate = document.getElementById('newReservationCheckin').value;
    const checkoutDate = document.getElementById('newReservationCheckout').value;
    const guests = document.getElementById('newReservationGuests').value;

    // Validar fechas
    if (!checkinDate || !checkoutDate) {
        UI.showAlert('Selecciona las fechas de entrada y salida', 'warning');
        return;
    }

    if (!Validator.isValidDateRange(checkinDate, checkoutDate)) {
        UI.showAlert('Las fechas seleccionadas no son válidas', 'error');
        return;
    }

    // Guardar fechas para uso posterior
    reservationDates = {
        checkin: checkinDate,
        checkout: checkoutDate,
        guests: parseInt(guests)
    };

    try {
        const searchBtn = document.getElementById('searchAvailabilityBtn');
        UI.toggleButtonLoading(searchBtn, true);

        const response = await ApiClient.get('/rooms', {
            fecha_checkin: checkinDate,
            fecha_checkout: checkoutDate,
            disponible: 'true'
        });

        if (response.success) {
            availableRooms = response.data.filter(room => room.capacidad >= parseInt(guests));
            
            if (availableRooms.length > 0) {
                displayAvailableRooms();
                navigateToSection('habitaciones');
                UI.showAlert(`${availableRooms.length} habitaciones disponibles encontradas`, 'success');
            } else {
                UI.showAlert('No hay habitaciones disponibles para las fechas seleccionadas', 'warning');
            }
        } else {
            handleError(new AppError(response.message), 'Buscar habitaciones');
        }

    } catch (error) {
        handleError(error, 'Buscar habitaciones');
    } finally {
        const searchBtn = document.getElementById('searchAvailabilityBtn');
        UI.toggleButtonLoading(searchBtn, false);
    }
}

/**
 * Mostrar habitaciones disponibles
 */
function displayAvailableRooms() {
    const container = document.getElementById('clientRoomsGrid');
    if (!container) return;

    if (availableRooms.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-bed"></i>
                <h3>No hay habitaciones disponibles</h3>
                <p>Intenta con fechas diferentes o menos huéspedes</p>
                <button class="btn primary" onclick="navigateToSection('nueva-reserva')">
                    <i class="fas fa-search"></i>
                    Nueva Búsqueda
                </button>
            </div>
        `;
        return;
    }

    container.innerHTML = availableRooms.map(room => {
        const nights = Math.ceil(
            (new Date(reservationDates.checkout) - new Date(reservationDates.checkin)) / (1000 * 60 * 60 * 24)
        );
        const totalPrice = nights * room.precio;

        return `
            <div class="client-room-card" data-room-id="${room.id}">
                <div class="room-image">
                    <i class="fas fa-bed"></i>
                    <button class="room-select-btn" onclick="selectRoom(${room.id})">
                        <i class="fas fa-plus"></i>
                    </button>
                </div>
                <div class="room-content">
                    <div class="room-header">
                        <div class="room-number">Habitación ${room.numero}</div>
                        <div class="room-type">${Formatter.capitalize(room.tipo)}</div>
                    </div>
                    <div class="room-price">
                        ${Formatter.formatPrice(room.precio)}
                        <span>/noche</span>
                    </div>
                    <div class="room-total-price">
                        <strong>Total: ${Formatter.formatPrice(totalPrice)}</strong>
                        <small>(${nights} noches)</small>
                    </div>
                    <div class="room-description">
                        ${room.descripcion || 'Habitación cómoda y bien equipada'}
                    </div>
                    <div class="room-details">
                        <div class="room-capacity">
                            <i class="fas fa-users"></i>
                            <span>Hasta ${room.capacidad} huéspedes</span>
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
                        <button class="btn primary" onclick="selectRoom(${room.id})">
                            <i class="fas fa-check"></i>
                            Seleccionar Habitación
                        </button>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

/**
 * Seleccionar habitación para reserva
 */
function selectRoom(roomId) {
    selectedRoom = availableRooms.find(room => room.id === roomId);
    
    if (!selectedRoom) {
        UI.showAlert('Error seleccionando habitación', 'error');
        return;
    }

    // Actualizar UI
    document.querySelectorAll('.client-room-card').forEach(card => {
        card.classList.remove('selected');
    });

    const selectedCard = document.querySelector(`[data-room-id="${roomId}"]`);
    if (selectedCard) {
        selectedCard.classList.add('selected');
        selectedCard.querySelector('.room-select-btn').innerHTML = '<i class="fas fa-check"></i>';
        selectedCard.querySelector('.room-select-btn').classList.add('selected');
    }

    // Mostrar resumen y proceder al pago
    displayReservationSummary();
    navigateToSection('nueva-reserva');
    
    // Scroll al paso 3
    setTimeout(() => {
        document.getElementById('step3').scrollIntoView({ behavior: 'smooth' });
    }, 300);

    UI.showAlert('Habitación seleccionada. Procede con el pago.', 'success');
}

/**
 * Mostrar resumen de reserva
 */
function displayReservationSummary() {
    const container = document.getElementById('reservationSummary');
    if (!container || !selectedRoom) return;

    const nights = Math.ceil(
        (new Date(reservationDates.checkout) - new Date(reservationDates.checkin)) / (1000 * 60 * 60 * 24)
    );
    const totalPrice = nights * selectedRoom.precio;

    container.innerHTML = `
        <div class="summary-header">
            <i class="fas fa-file-invoice"></i>
            <h4>Resumen de tu Reserva</h4>
        </div>
        <div class="summary-details">
            <div class="summary-row">
                <span>Habitación:</span>
                <span>${selectedRoom.numero} - ${Formatter.capitalize(selectedRoom.tipo)}</span>
            </div>
            <div class="summary-row">
                <span>Check-in:</span>
                <span>${Formatter.formatDate(reservationDates.checkin)}</span>
            </div>
            <div class="summary-row">
                <span>Check-out:</span>
                <span>${Formatter.formatDate(reservationDates.checkout)}</span>
            </div>
            <div class="summary-row">
                <span>Noches:</span>
                <span>${nights}</span>
            </div>
            <div class="summary-row">
                <span>Huéspedes:</span>
                <span>${reservationDates.guests}</span>
            </div>
            <div class="summary-row">
                <span>Precio por noche:</span>
                <span>${Formatter.formatPrice(selectedRoom.precio)}</span>
            </div>
            <div class="summary-row">
                <span><strong>Total a Pagar:</strong></span>
                <span><strong>${Formatter.formatPrice(totalPrice)}</strong></span>
            </div>
        </div>
    `;

    // Mostrar pasos del wizard
    showWizardStep(3);
}

/**
 * Mostrar paso específico del wizard
 */
function showWizardStep(stepNumber) {
    document.querySelectorAll('.wizard-step').forEach(step => {
        step.classList.remove('active');
    });

    const targetStep = document.getElementById(`step${stepNumber}`);
    if (targetStep) {
        targetStep.classList.add('active');
    }
}

/**
 * Configurar formularios de pago
 */
function setupPaymentForms() {
    // Configurar toggle entre métodos de pago
    togglePaymentForm();
}

/**
 * Alternar formulario de pago
 */
function togglePaymentForm() {
    const selectedMethod = document.querySelector('input[name="paymentMethod"]:checked')?.value;
    
    const cardForm = document.getElementById('cardPaymentForm');
    const pseForm = document.getElementById('psePaymentForm');

    if (cardForm && pseForm) {
        if (selectedMethod === 'tarjeta') {
            cardForm.classList.remove('hidden');
            pseForm.classList.add('hidden');
        } else if (selectedMethod === 'pse') {
            cardForm.classList.add('hidden');
            pseForm.classList.remove('hidden');
        }
    }
}

/**
 * Configurar formateo automático de tarjeta
 */
function setupCardFormatting() {
    const cardNumber = document.getElementById('cardNumber');
    const cardExpiry = document.getElementById('cardExpiry');
    const cardCvv = document.getElementById('cardCvv');

    if (cardNumber) {
        cardNumber.addEventListener('input', (e) => {
            let value = e.target.value.replace(/\s/g, '').replace(/[^0-9]/gi, '');
            let formattedValue = value.match(/.{1,4}/g)?.join(' ') || value;
            e.target.value = formattedValue;
        });
    }

    if (cardExpiry) {
        cardExpiry.addEventListener('input', (e) => {
            let value = e.target.value.replace(/\D/g, '');
            if (value.length >= 2) {
                value = value.substring(0, 2) + '/' + value.substring(2, 4);
            }
            e.target.value = value;
        });
    }

    if (cardCvv) {
        cardCvv.addEventListener('input', (e) => {
            e.target.value = e.target.value.replace(/[^0-9]/g, '');
        });
    }
}

/**
 * Configurar validación de fechas
 */
function setupDateValidation() {
    const checkinInput = document.getElementById('newReservationCheckin');
    const checkoutInput = document.getElementById('newReservationCheckout');

    if (checkinInput && checkoutInput) {
        // Establecer fecha mínima como hoy
        const today = new Date().toISOString().split('T')[0];
        checkinInput.min = today;
        checkoutInput.min = today;

        checkinInput.addEventListener('change', () => {
            const checkinDate = new Date(checkinInput.value);
            const minCheckout = new Date(checkinDate);
            minCheckout.setDate(minCheckout.getDate() + 1);
            
            checkoutInput.min = minCheckout.toISOString().split('T')[0];
            
            if (checkoutInput.value && new Date(checkoutInput.value) <= checkinDate) {
                checkoutInput.value = minCheckout.toISOString().split('T')[0];
            }
        });
    }
}

/**
 * Procesar pago de reserva
 */
async function processPayment() {
    if (!selectedRoom || !reservationDates.checkin || !reservationDates.checkout) {
        UI.showAlert('Información de reserva incompleta', 'error');
        return;
    }

    // Validar formulario de pago
    const paymentMethod = document.querySelector('input[name="paymentMethod"]:checked')?.value;
    const paymentData = getPaymentData(paymentMethod);

    if (!paymentData) {
        return; // Error ya mostrado en getPaymentData
    }

    const processBtn = document.getElementById('processPaymentBtn');
    UI.toggleButtonLoading(processBtn, true);

    try {
        // Primero crear la reserva
        const reservationResponse = await ApiClient.post('/reservations', {
            habitacion_id: selectedRoom.id,
            fecha_checkin: reservationDates.checkin,
            fecha_checkout: reservationDates.checkout,
            huespedes: reservationDates.guests,
            observaciones: document.getElementById('reservationNotes')?.value || ''
        });

        if (!reservationResponse.success) {
            throw new AppError(reservationResponse.message || 'Error creando reserva');
        }

        const reservationId = reservationResponse.data.id;

        // Procesar pago
        const paymentResponse = await ApiClient.post('/payments/process', {
            reserva_id: reservationId,
            metodo_pago: paymentMethod,
            datos_pago: paymentData
        });

        if (paymentResponse.success) {
            UI.showAlert('¡Pago procesado exitosamente! Reserva confirmada.', 'success');
            
            // Limpiar wizard
            resetReservationWizard();
            
            // Recargar datos
            loadClientDashboardData();
            loadMyReservations();
            
            // Navegar a mis reservas
            setTimeout(() => {
                navigateToSection('reservas');
            }, 2000);

        } else {
            throw new AppError(paymentResponse.message || 'Error procesando pago');
        }

    } catch (error) {
        handleError(error, 'Procesar pago');
    } finally {
        UI.toggleButtonLoading(processBtn, false);
    }
}

/**
 * Obtener datos de pago según método seleccionado
 */
function getPaymentData(paymentMethod) {
    if (paymentMethod === 'tarjeta') {
        const cardNumber = document.getElementById('cardNumber').value.replace(/\s/g, '');
        const cardExpiry = document.getElementById('cardExpiry').value;
        const cardCvv = document.getElementById('cardCvv').value;
        const cardHolder = document.getElementById('cardHolder').value.trim();

        if (!cardNumber || !cardExpiry || !cardCvv || !cardHolder) {
            UI.showAlert('Completa todos los datos de la tarjeta', 'error');
            return null;
        }

        if (cardNumber.length < 13 || cardNumber.length > 19) {
            UI.showAlert('Número de tarjeta inválido', 'error');
            return null;
        }

        if (cardCvv.length < 3 || cardCvv.length > 4) {
            UI.showAlert('CVV inválido', 'error');
            return null;
        }

        return {
            numero_tarjeta: cardNumber,
            fecha_expiracion: cardExpiry,
            cvv: cardCvv,
            titular: cardHolder
        };

    } else if (paymentMethod === 'pse') {
        const banco = document.getElementById('pseBank').value;
        const tipoDoc = document.getElementById('pseDocType').value;
        const numeroDoc = document.getElementById('pseDocNumber').value.trim();

        if (!banco || !tipoDoc || !numeroDoc) {
            UI.showAlert('Completa todos los datos de PSE', 'error');
            return null;
        }

        return {
            banco: banco,
            tipo_documento: tipoDoc,
            documento: numeroDoc
        };
    }

    UI.showAlert('Método de pago no válido', 'error');
    return null;
}

/**
 * Resetear wizard de reserva
 */
function resetReservationWizard() {
    selectedRoom = null;
    reservationDates = {};
    
    // Limpiar formularios
    document.getElementById('newReservationCheckin').value = '';
    document.getElementById('newReservationCheckout').value = '';
    document.getElementById('newReservationGuests').value = '1';
    document.getElementById('reservationNotes').value = '';
    
    // Limpiar datos de pago
    document.getElementById('cardNumber').value = '';
    document.getElementById('cardExpiry').value = '';
    document.getElementById('cardCvv').value = '';
    document.getElementById('cardHolder').value = '';
    
    // Resetear método de pago
    document.querySelector('input[name="paymentMethod"][value="tarjeta"]').checked = true;
    togglePaymentForm();
    
    // Volver al paso 1
    showWizardStep(1);
}

/**
 * Cargar mis reservas
 */
async function loadMyReservations() {
    try {
        const filters = {
            estado: document.getElementById('myReservationStatusFilter')?.value || '',
            fecha_desde: document.getElementById('myReservationDateFrom')?.value || '',
            fecha_hasta: document.getElementById('myReservationDateTo')?.value || ''
        };

        const response = await ApiClient.get('/reservations', filters);
        
        if (response.success) {
            myReservations = response.data;
            displayMyReservations();
        } else {
            handleError(new AppError(response.message), 'Cargar reservas');
        }

    } catch (error) {
        handleError(error, 'Cargar reservas');
    }
}

/**
 * Mostrar mis reservas
 */
function displayMyReservations() {
    const container = document.getElementById('myReservationsList');
    if (!container) return;

    if (myReservations.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-calendar-times"></i>
                <h3>No tienes reservas</h3>
                <p>¡Haz tu primera reserva y disfruta de nuestras habitaciones!</p>
                <button class="btn primary" onclick="navigateToSection('nueva-reserva')">
                    <i class="fas fa-plus"></i>
                    Hacer Primera Reserva
                </button>
            </div>
        `;
        return;
    }

    container.innerHTML = myReservations.map(reservation => `
        <div class="reservation-item">
            <div class="reservation-header">
                <span class="reservation-id">#${reservation.id}</span>
                <span class="reservation-date">${Formatter.formatDate(reservation.created_at)}</span>
            </div>
            <div class="reservation-body">
                <div class="reservation-details-grid">
                    <div class="detail-item">
                        <span class="detail-label">Habitación</span>
                        <span class="detail-value">${reservation.habitacion_numero} - ${Formatter.capitalize(reservation.habitacion_tipo)}</span>
                    </div>
                    <div class="detail-item">
                        <span class="detail-label">Check-in</span>
                        <span class="detail-value">${Formatter.formatDate(reservation.fecha_checkin)}</span>
                    </div>
                    <div class="detail-item">
                        <span class="detail-label">Check-out</span>
                        <span class="detail-value">${Formatter.formatDate(reservation.fecha_checkout)}</span>
                    </div>
                    <div class="detail-item">
                        <span class="detail-label">Huéspedes</span>
                        <span class="detail-value">${reservation.huespedes}</span>
                    </div>
                    <div class="detail-item">
                        <span class="detail-label">Total</span>
                        <span class="detail-value">${Formatter.formatPrice(reservation.precio_total)}</span>
                    </div>
                    <div class="detail-item">
                        <span class="detail-label">Estado</span>
                        <span class="detail-value">${formatStatus(reservation.estado)}</span>
                    </div>
                </div>
                <div class="reservation-actions">
                    ${reservation.estado === 'confirmada' || reservation.estado === 'activa' ? `
                        <button class="btn danger sm" onclick="cancelMyReservation(${reservation.id})">
                            <i class="fas fa-times"></i>
                            Cancelar
                        </button>
                    ` : ''}
                    ${reservation.estado_pago === 'pagado' ? `
                        <button class="btn secondary sm" onclick="downloadInvoice(${reservation.id})">
                            <i class="fas fa-download"></i>
                            Descargar Factura
                        </button>
                    ` : ''}
                    <button class="btn secondary sm" onclick="viewMyReservationDetails(${reservation.id})">
                        <i class="fas fa-eye"></i>
                        Ver Detalles
                    </button>
                </div>
            </div>
        </div>
    `).join('');
}

/**
 * Cancelar mi reserva
 */
async function cancelMyReservation(reservationId) {
    const reservation = myReservations.find(r => r.id === reservationId);
    if (!reservation) return;

    const confirmCancel = confirm(
        `¿Estás seguro de cancelar tu reserva para la habitación ${reservation.habitacion_numero}?\n\n` +
        `Fechas: ${Formatter.formatDate(reservation.fecha_checkin)} - ${Formatter.formatDate(reservation.fecha_checkout)}\n` +
        `Total: ${Formatter.formatPrice(reservation.precio_total)}\n\n` +
        `Esta acción no se puede deshacer.`
    );
    
    if (!confirmCancel) return;

    try {
        const response = await ApiClient.put(`/reservations/${reservationId}/cancel`);
        
        if (response.success) {
            UI.showAlert('Reserva cancelada exitosamente', 'success');
            loadMyReservations();
            loadClientDashboardData(); // Actualizar estadísticas
        } else {
            UI.showAlert(response.message || 'Error cancelando reserva', 'error');
        }

    } catch (error) {
        handleError(error, 'Cancelar reserva');
    }
}

/**
 * Descargar factura
 */
async function downloadInvoice(reservationId) {
    try {
        const token = Auth.getToken();
        const url = `${APP_CONFIG.API_BASE_URL}/payments/invoice/${reservationId}`;
        
        // Crear enlace temporal para descarga
        const link = document.createElement('a');
        link.href = url;
        link.download = `factura-${reservationId}.pdf`;
        link.style.display = 'none';
        
        // Agregar headers de autorización
        const response = await fetch(url, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (response.ok) {
            const blob = await response.blob();
            const downloadUrl = window.URL.createObjectURL(blob);
            link.href = downloadUrl;
            
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            
            window.URL.revokeObjectURL(downloadUrl);
            
            UI.showAlert('Factura descargada exitosamente', 'success');
        } else {
            throw new Error('Error descargando factura');
        }

    } catch (error) {
        handleError(error, 'Descargar factura');
    }
}

/**
 * Ver detalles de mi reserva
 */
function viewMyReservationDetails(reservationId) {
    const reservation = myReservations.find(r => r.id === reservationId);
    if (!reservation) return;

    const details = `
        Reserva #${reservation.id}
        
        Habitación: ${reservation.habitacion_numero} - ${Formatter.capitalize(reservation.habitacion_tipo)}
        Fechas: ${Formatter.formatDate(reservation.fecha_checkin)} - ${Formatter.formatDate(reservation.fecha_checkout)}
        Huéspedes: ${reservation.huespedes}
        Noches: ${reservation.noches}
        Total: ${Formatter.formatPrice(reservation.precio_total)}
        Estado: ${Formatter.capitalize(reservation.estado)}
        Estado de Pago: ${reservation.estado_pago === 'pagado' ? 'Pagado' : 'Pendiente'}
        
        Fecha de Reserva: ${Formatter.formatDateTime(reservation.created_at)}
        
        ${reservation.observaciones ? `Observaciones: ${reservation.observaciones}` : ''}
    `;

    alert(details); // En una implementación real, esto sería un modal más elegante
}

/**
 * Aplicar filtros de habitaciones
 */
function applyRoomFilters() {
    const checkinDate = document.getElementById('checkinDate').value;
    const checkoutDate = document.getElementById('checkoutDate').value;
    const guestCount = document.getElementById('guestCount').value;
    const roomType = document.getElementById('roomTypeFilter').value;
    const priceRange = document.getElementById('priceRange').value;

    if (checkinDate && checkoutDate) {
        // Si hay fechas, usar la búsqueda de disponibilidad
        reservationDates = {
            checkin: checkinDate,
            checkout: checkoutDate,
            guests: parseInt(guestCount)
        };
        searchAvailableRooms();
    } else {
        // Si no hay fechas, mostrar todas las habitaciones con filtros
        loadAllRoomsWithFilters();
    }
}

/**
 * Cargar todas las habitaciones con filtros
 */
async function loadAllRoomsWithFilters() {
    try {
        const roomType = document.getElementById('roomTypeFilter').value;
        const priceRange = document.getElementById('priceRange').value;
        const guestCount = document.getElementById('guestCount').value;

        const filters = {
            disponible: 'true'
        };

        if (roomType) filters.tipo = roomType;

        if (priceRange) {
            const [min, max] = priceRange.split('-');
            if (min) filters.precio_min = min;
            if (max && max !== '999999') filters.precio_max = max;
        }

        const response = await ApiClient.get('/rooms', filters);
        
        if (response.success) {
            availableRooms = response.data.filter(room => 
                !guestCount || room.capacidad >= parseInt(guestCount)
            );
            displayAvailableRooms();
        } else {
            handleError(new AppError(response.message), 'Cargar habitaciones');
        }

    } catch (error) {
        handleError(error, 'Cargar habitaciones');
    }
}

/**
 * Cargar facturas del cliente
 */
async function loadMyInvoices() {
    try {
        // En una implementación real, habría un endpoint específico para facturas
        const response = await ApiClient.get('/reservations', { estado: 'confirmada' });
        
        if (response.success) {
            const paidReservations = response.data.filter(r => r.estado_pago === 'pagado');
            displayMyInvoices(paidReservations);
        } else {
            handleError(new AppError(response.message), 'Cargar facturas');
        }

    } catch (error) {
        handleError(error, 'Cargar facturas');
    }
}

/**
 * Mostrar mis facturas
 */
function displayMyInvoices(invoices) {
    const container = document.getElementById('invoicesGrid');
    if (!container) return;

    if (invoices.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-file-invoice"></i>
                <h3>No tienes facturas</h3>
                <p>Las facturas aparecerán aquí después de completar tus pagos</p>
            </div>
        `;
        return;
    }

    container.innerHTML = invoices.map(invoice => `
        <div class="invoice-card">
            <div class="invoice-header">
                <div class="invoice-number">Factura #${invoice.id.toString().padStart(6, '0')}</div>
                <div class="invoice-date">${Formatter.formatDate(invoice.created_at)}</div>
            </div>
            <div class="invoice-body">
                <div class="invoice-details">
                    <div class="invoice-detail-row">
                        <span>Habitación:</span>
                        <span>${invoice.habitacion_numero}</span>
                    </div>
                    <div class="invoice-detail-row">
                        <span>Tipo:</span>
                        <span>${Formatter.capitalize(invoice.habitacion_tipo)}</span>
                    </div>
                    <div class="invoice-detail-row">
                        <span>Noches:</span>
                        <span>${invoice.noches}</span>
                    </div>
                    <div class="invoice-detail-row">
                        <span>Total:</span>
                        <span>${Formatter.formatPrice(invoice.precio_total)}</span>
                    </div>
                </div>
                <div class="invoice-actions">
                    <button class="btn primary sm" onclick="downloadInvoice(${invoice.id})">
                        <i class="fas fa-download"></i>
                        Descargar PDF
                    </button>
                    <button class="btn secondary sm" onclick="viewMyReservationDetails(${invoice.id})">
                        <i class="fas fa-eye"></i>
                        Ver Detalles
                    </button>
                </div>
            </div>
        </div>
    `).join('');
}

// Funciones globales para uso en HTML
window.selectRoom = selectRoom;
window.cancelMyReservation = cancelMyReservation;
window.downloadInvoice = downloadInvoice;
window.viewMyReservationDetails = viewMyReservationDetails;
window.loadClientDashboardData = loadClientDashboardData;
window.loadMyReservations = loadMyReservations;

// Inicializar cuando el DOM esté listo
DOMUtils.ready(() => {
    initializeClientDashboard();
});