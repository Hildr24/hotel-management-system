/* ===========================================
   FUNCIONALIDADES COMUNES DEL DASHBOARD
   =========================================== */

// Variables globales del dashboard
let currentSection = 'dashboard';
let sidebar, mainContent, sidebarToggle, mobileMenuToggle;

/**
 * Inicializar funcionalidades comunes del dashboard
 */
function initializeDashboard() {
    Logger.info('Inicializando dashboard común');

    // Verificar autenticación
    if (!AppState.checkAuth()) {
        return;
    }

    // Obtener elementos del DOM
    sidebar = document.getElementById('sidebar');
    mainContent = document.querySelector('.main-content');
    sidebarToggle = document.getElementById('sidebarToggle');
    mobileMenuToggle = document.getElementById('mobileMenuToggle');

    // Configurar navegación
    setupNavigation();

    // Configurar sidebar responsive
    setupResponsiveSidebar();

    // Configurar logout
    setupLogout();

    // Actualizar información del usuario en sidebar
    updateUserInfo();

    // Configurar notificaciones
    setupNotifications();

    Logger.info('Dashboard común inicializado correctamente');
}

/**
 * Configurar navegación entre secciones
 */
function setupNavigation() {
    const navLinks = document.querySelectorAll('.nav-link[data-section]');
    
    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            
            const section = link.getAttribute('data-section');
            if (section) {
                navigateToSection(section);
                updateActiveNavLink(link);
            }
        });
    });

    // Configurar navegación inicial basada en URL hash
    const hash = window.location.hash.replace('#', '');
    if (hash && document.getElementById(hash + 'Section')) {
        navigateToSection(hash);
        updateActiveNavLink(document.querySelector(`[data-section="${hash}"]`));
    }
}

/**
 * Navegar a una sección específica
 */
function navigateToSection(sectionName) {
    Logger.info('Navegando a sección:', sectionName);

    // Ocultar todas las secciones
    document.querySelectorAll('.content-section').forEach(section => {
        section.classList.remove('active');
    });

    // Mostrar sección actual
    const targetSection = document.getElementById(sectionName + 'Section');
    if (targetSection) {
        targetSection.classList.add('active');
        currentSection = sectionName;
        
        // Actualizar título de página
        const pageTitle = document.getElementById('pageTitle');
        if (pageTitle) {
            pageTitle.textContent = getSectionTitle(sectionName);
        }

        // Actualizar URL sin recargar página
        window.history.pushState(null, null, `#${sectionName}`);

        // Cargar datos de la sección si es necesario
        loadSectionData(sectionName);
    }
}

/**
 * Obtener título de la sección
 */
function getSectionTitle(sectionName) {
    const titles = {
        dashboard: 'Dashboard',
        habitaciones: 'Gestión de Habitaciones',
        reservas: 'Gestión de Reservas',
        pagos: 'Gestión de Pagos',
        estadisticas: 'Estadísticas y Reportes'
    };
    
    return titles[sectionName] || 'Panel de Control';
}

/**
 * Actualizar enlace de navegación activo
 */
function updateActiveNavLink(activeLink) {
    // Remover clase active de todos los enlaces
    document.querySelectorAll('.nav-link').forEach(link => {
        link.classList.remove('active');
    });

    // Agregar clase active al enlace actual
    if (activeLink) {
        activeLink.classList.add('active');
    }
}

/**
 * Configurar sidebar responsive
 */
function setupResponsiveSidebar() {
    // Toggle del sidebar en escritorio
    if (sidebarToggle) {
        sidebarToggle.addEventListener('click', () => {
            toggleSidebar();
        });
    }

    // Toggle del menú móvil
    if (mobileMenuToggle) {
        mobileMenuToggle.addEventListener('click', () => {
            toggleMobileSidebar();
        });
    }

    // Cerrar sidebar en móvil al hacer click fuera
    document.addEventListener('click', (e) => {
        if (window.innerWidth <= 1024 && 
            sidebar && 
            !sidebar.contains(e.target) && 
            !mobileMenuToggle.contains(e.target) && 
            sidebar.classList.contains('show')) {
            sidebar.classList.remove('show');
        }
    });

    // Manejar cambios de tamaño de ventana
    window.addEventListener('resize', handleWindowResize);
}

/**
 * Alternar sidebar en escritorio
 */
function toggleSidebar() {
    if (sidebar && mainContent) {
        sidebar.classList.toggle('collapsed');
        mainContent.classList.toggle('expanded');
    }
}

/**
 * Alternar sidebar en móvil
 */
function toggleMobileSidebar() {
    if (sidebar) {
        sidebar.classList.toggle('show');
    }
}

/**
 * Manejar cambios de tamaño de ventana
 */
function handleWindowResize() {
    if (window.innerWidth > 1024) {
        // En escritorio, quitar clase show del sidebar móvil
        if (sidebar) {
            sidebar.classList.remove('show');
        }
        // Restaurar scroll del body
        document.body.style.overflow = 'auto';
    }
}

/**
 * Configurar funcionalidad de logout
 */
function setupLogout() {
    const logoutBtn = document.getElementById('logoutBtn');
    
    if (logoutBtn) {
        logoutBtn.addEventListener('click', handleLogout);
    }
}

/**
 * Manejar logout
 */
async function handleLogout(e) {
    e.preventDefault();
    
    const confirmLogout = confirm('¿Estás seguro de que deseas cerrar sesión?');
    if (!confirmLogout) return;

    Logger.info('Cerrando sesión de usuario');

    try {
        // Mostrar mensaje de despedida
        UI.showAlert('Cerrando sesión...', 'info', 'alertContainer', false);

        // Simular delay para mejor UX
        setTimeout(() => {
            Auth.logout();
        }, 1000);

    } catch (error) {
        Logger.error('Error en logout:', error);
        // Forzar logout local aunque falle el servidor
        Auth.logout();
    }
}

/**
 * Actualizar información del usuario en el sidebar
 */
function updateUserInfo() {
    const user = Auth.getUser();
    if (!user) return;

    const userName = document.getElementById('userName');
    if (userName) {
        userName.textContent = user.username;
    }

    const userRole = document.querySelector('.user-role');
    if (userRole) {
        userRole.textContent = Formatter.capitalize(user.role);
    }

    Logger.info('Información de usuario actualizada', user);
}

/**
 * Configurar sistema de notificaciones
 */
function setupNotifications() {
    const notificationBtn = document.getElementById('notificationBtn');
    
    if (notificationBtn) {
        notificationBtn.addEventListener('click', toggleNotifications);
        
        // Actualizar badge de notificaciones
        updateNotificationBadge();
    }
}

/**
 * Alternar panel de notificaciones
 */
function toggleNotifications(e) {
    e.preventDefault();
    UI.showAlert('Sistema de notificaciones en desarrollo', 'info');
}

/**
 * Actualizar badge de notificaciones
 */
async function updateNotificationBadge() {
    try {
        // En una implementación real, esto haría una petición al backend
        const notificationBadge = document.getElementById('notificationBadge');
        
        if (notificationBadge) {
            // Simular número de notificaciones
            const count = Math.floor(Math.random() * 10);
            
            if (count > 0) {
                notificationBadge.textContent = count;
                notificationBadge.style.display = 'inline-block';
            } else {
                notificationBadge.style.display = 'none';
            }
        }
    } catch (error) {
        Logger.error('Error actualizando notificaciones:', error);
    }
}

/**
 * Cargar datos específicos de cada sección
 */
async function loadSectionData(sectionName) {
    try {
        switch (sectionName) {
            case 'dashboard':
                if (typeof loadDashboardData === 'function') {
                    await loadDashboardData();
                }
                break;
            case 'habitaciones':
                if (typeof loadRoomsData === 'function') {
                    await loadRoomsData();
                }
                break;
            case 'reservas':
                if (typeof loadReservationsData === 'function') {
                    await loadReservationsData();
                }
                break;
            case 'pagos':
                if (typeof loadPaymentsData === 'function') {
                    await loadPaymentsData();
                }
                break;
            case 'estadisticas':
                if (typeof loadStatisticsData === 'function') {
                    await loadStatisticsData();
                }
                break;
        }
    } catch (error) {
        Logger.error(`Error cargando datos de sección ${sectionName}:`, error);
        UI.showAlert('Error cargando datos de la sección', 'error');
    }
}

/**
 * Función para formatear estado con icono
 */
function formatStatus(status) {
    const iconMap = {
        disponible: 'fas fa-check-circle',
        ocupada: 'fas fa-user',
        mantenimiento: 'fas fa-tools',
        pendiente: 'fas fa-clock',
        confirmada: 'fas fa-check',
        cancelada: 'fas fa-times-circle',
        activa: 'fas fa-play-circle',
        completada: 'fas fa-check-double',
        completado: 'fas fa-check-double'
    };

    const icon = iconMap[status] || 'fas fa-question-circle';
    
    return `<span class="status ${status}">
        <i class="${icon}"></i>
        ${Formatter.capitalize(status)}
    </span>`;
}

/**
 * Función para crear botones de acción
 */
function createActionButton(text, icon, className = 'btn secondary', onClick = null) {
    const button = document.createElement('button');
    button.className = className;
    button.innerHTML = `<i class="${icon}"></i> ${text}`;
    
    if (onClick) {
        button.addEventListener('click', onClick);
    }
    
    return button;
}

/**
 * Función para manejar errores de manera consistente
 */
function handleError(error, context = 'Operación') {
    Logger.error(`Error en ${context}:`, error);
    
    if (error instanceof AppError) {
        UI.showAlert(error.message, error.type);
    } else {
        UI.showAlert(`Error en ${context.toLowerCase()}. Intenta nuevamente.`, 'error');
    }
}

/**
 * Función para verificar si ya hay sesión activa
 */
function checkExistingSession() {
    if (Auth.isLoggedIn()) {
        const user = Auth.getUser();
        Logger.info('Usuario ya logueado, redirigiendo...', user);
        
        const dashboardUrl = AppState.getDashboardUrl(user.role);
        window.location.href = dashboardUrl;
    }
}

// Función para limpiar error de campo específico (reutilizable)
function clearFieldError() {
    const fieldId = this.id;
    const errorElement = document.getElementById(fieldId + 'Error');
    
    this.classList.remove('has-error');
    
    if (errorElement) {
        errorElement.textContent = '';
        errorElement.classList.remove('show');
    }
}

// Inicializar funcionalidades comunes cuando el DOM esté listo
DOMUtils.ready(() => {
    initializeDashboard();
});

// Exportar funciones para uso en otros archivos
window.DashboardCommon = {
    initializeDashboard,
    navigateToSection,
    updateActiveNavLink,
    loadSectionData,
    formatStatus,
    createActionButton,
    handleError,
    clearFieldError
};