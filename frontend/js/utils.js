/* ===========================================
   UTILIDADES GLOBALES
   =========================================== */

// Configuración de la aplicación
const APP_CONFIG = {
    API_BASE_URL: 'http://localhost:3000/api',
    TOKEN_KEY: 'hotel_auth_token',
    USER_KEY: 'hotel_user_data',
    REMEMBER_KEY: 'hotel_remember',
    VERSION: '1.0.0'
};

// Clase para manejo de errores personalizados
class AppError extends Error {
    constructor(message, type = 'error', details = null) {
        super(message);
        this.name = 'AppError';
        this.type = type;
        this.details = details;
        this.timestamp = new Date().toISOString();
    }
}

// Utilidades para localStorage
const Storage = {
    /**
     * Guardar datos en localStorage
     */
    set(key, value) {
        try {
            localStorage.setItem(key, JSON.stringify(value));
            return true;
        } catch (error) {
            console.error('Error guardando en localStorage:', error);
            return false;
        }
    },

    /**
     * Obtener datos de localStorage
     */
    get(key, defaultValue = null) {
        try {
            const value = localStorage.getItem(key);
            return value ? JSON.parse(value) : defaultValue;
        } catch (error) {
            console.error('Error obteniendo de localStorage:', error);
            return defaultValue;
        }
    },

    /**
     * Eliminar datos de localStorage
     */
    remove(key) {
        try {
            localStorage.removeItem(key);
            return true;
        } catch (error) {
            console.error('Error eliminando de localStorage:', error);
            return false;
        }
    },

    /**
     * Limpiar todo localStorage
     */
    clear() {
        try {
            localStorage.clear();
            return true;
        } catch (error) {
            console.error('Error limpiando localStorage:', error);
            return false;
        }
    }
};

// Utilidades para gestión de autenticación
const Auth = {
    /**
     * Verificar si el usuario está logueado
     */
    isLoggedIn() {
        const token = Storage.get(APP_CONFIG.TOKEN_KEY);
        const user = Storage.get(APP_CONFIG.USER_KEY);
        return !!(token && user);
    },

    /**
     * Obtener token de autenticación
     */
    getToken() {
        return Storage.get(APP_CONFIG.TOKEN_KEY);
    },

    /**
     * Obtener datos del usuario
     */
    getUser() {
        return Storage.get(APP_CONFIG.USER_KEY);
    },

    /**
     * Guardar sesión de usuario
     */
    saveSession(token, userData, remember = false) {
        Storage.set(APP_CONFIG.TOKEN_KEY, token);
        Storage.set(APP_CONFIG.USER_KEY, userData);
        Storage.set(APP_CONFIG.REMEMBER_KEY, remember);
    },

    /**
     * Cerrar sesión
     */
    logout() {
        Storage.remove(APP_CONFIG.TOKEN_KEY);
        Storage.remove(APP_CONFIG.USER_KEY);
        Storage.remove(APP_CONFIG.REMEMBER_KEY);
        
        // Redirigir al login
        window.location.href = '/';
    },

    /**
     * Verificar permisos de rol
     */
    hasRole(requiredRoles) {
        const user = this.getUser();
        if (!user) return false;

        if (Array.isArray(requiredRoles)) {
            return requiredRoles.includes(user.role);
        }
        return user.role === requiredRoles;
    }
};

// Cliente HTTP para API
const ApiClient = {
    /**
     * Headers por defecto para las peticiones
     */
    getDefaultHeaders() {
        const headers = {
            'Content-Type': 'application/json'
        };

        const token = Auth.getToken();
        if (token) {
            headers['Authorization'] = `Bearer ${token}`;
        }

        return headers;
    },

    /**
     * Petición GET
     */
    async get(endpoint, params = {}) {
        try {
            const url = new URL(`${APP_CONFIG.API_BASE_URL}${endpoint}`);
            
            // Agregar parámetros de consulta
            Object.keys(params).forEach(key => {
                if (params[key] !== null && params[key] !== undefined && params[key] !== '') {
                    url.searchParams.append(key, params[key]);
                }
            });

            const response = await fetch(url, {
                method: 'GET',
                headers: this.getDefaultHeaders()
            });

            return await this.handleResponse(response);
        } catch (error) {
            throw new AppError('Error en petición GET', 'network', error);
        }
    },

    /**
     * Petición POST
     */
    async post(endpoint, data = {}) {
        try {
            const response = await fetch(`${APP_CONFIG.API_BASE_URL}${endpoint}`, {
                method: 'POST',
                headers: this.getDefaultHeaders(),
                body: JSON.stringify(data)
            });

            return await this.handleResponse(response);
        } catch (error) {
            throw new AppError('Error en petición POST', 'network', error);
        }
    },

    /**
     * Petición PUT
     */
    async put(endpoint, data = {}) {
        try {
            const response = await fetch(`${APP_CONFIG.API_BASE_URL}${endpoint}`, {
                method: 'PUT',
                headers: this.getDefaultHeaders(),
                body: JSON.stringify(data)
            });

            return await this.handleResponse(response);
        } catch (error) {
            throw new AppError('Error en petición PUT', 'network', error);
        }
    },

    /**
     * Petición DELETE
     */
    async delete(endpoint) {
        try {
            const response = await fetch(`${APP_CONFIG.API_BASE_URL}${endpoint}`, {
                method: 'DELETE',
                headers: this.getDefaultHeaders()
            });

            return await this.handleResponse(response);
        } catch (error) {
            throw new AppError('Error en petición DELETE', 'network', error);
        }
    },

    /**
     * Manejar respuestas HTTP
     */
    async handleResponse(response) {
        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
            // Si es error 401, cerrar sesión automáticamente
            if (response.status === 401) {
                Auth.logout();
                return;
            }

            throw new AppError(
                data.message || 'Error en la petición',
                'api',
                { status: response.status, data }
            );
        }

        return data;
    }
};

// Utilidades para UI
const UI = {
    /**
     * Mostrar alerta
     */
    showAlert(message, type = 'info', container = 'alertContainer', autoHide = true) {
        const alertContainer = document.getElementById(container);
        if (!alertContainer) return;

        // Limpiar alertas existentes
        alertContainer.innerHTML = '';

        const alert = document.createElement('div');
        alert.className = `alert ${type}`;
        
        const iconMap = {
            success: 'fas fa-check-circle',
            error: 'fas fa-exclamation-circle',
            warning: 'fas fa-exclamation-triangle',
            info: 'fas fa-info-circle'
        };

        alert.innerHTML = `
            <i class="${iconMap[type] || iconMap.info}"></i>
            <span>${message}</span>
        `;

        alertContainer.appendChild(alert);
        alert.style.animation = 'slideDown 0.3s ease-out';

        // Auto-ocultar después de 5 segundos
        if (autoHide) {
            setTimeout(() => {
                if (alert.parentNode) {
                    alert.style.animation = 'slideUp 0.3s ease-out';
                    setTimeout(() => {
                        if (alert.parentNode) {
                            alertContainer.removeChild(alert);
                        }
                    }, 300);
                }
            }, 5000);
        }

        return alert;
    },

    /**
     * Mostrar/ocultar spinner en botón
     */
    toggleButtonLoading(button, loading = true) {
        if (!button) return;

        const spinner = button.querySelector('.spinner');
        const text = button.querySelector('span');

        if (loading) {
            button.disabled = true;
            button.classList.add('loading');
            if (spinner) spinner.style.display = 'block';
            if (text) text.style.opacity = '0';
        } else {
            button.disabled = false;
            button.classList.remove('loading');
            if (spinner) spinner.style.display = 'none';
            if (text) text.style.opacity = '1';
        }
    },

    /**
     * Mostrar/ocultar modal
     */
    toggleModal(modalId, show = true) {
        const modal = document.getElementById(modalId);
        if (!modal) return;

        if (show) {
            modal.classList.add('show');
            document.body.style.overflow = 'hidden';
        } else {
            modal.classList.remove('show');
            document.body.style.overflow = 'auto';
        }
    },

    /**
     * Limpiar formulario
     */
    clearForm(formId) {
        const form = document.getElementById(formId);
        if (form) {
            form.reset();
            // Limpiar mensajes de error
            form.querySelectorAll('.error-message').forEach(msg => {
                msg.textContent = '';
                msg.classList.remove('show');
            });
        }
    },

    /**
     * Mostrar mensaje de error en campo
     */
    showFieldError(fieldId, message) {
        const field = document.getElementById(fieldId);
        const errorElement = document.getElementById(fieldId + 'Error');
        
        if (field) {
            field.classList.add('has-error');
        }
        
        if (errorElement) {
            errorElement.textContent = message;
            errorElement.classList.add('show');
        }
    },

    /**
     * Limpiar errores de formulario
     */
    clearFormErrors(formId) {
        const form = document.getElementById(formId);
        if (!form) return;

        form.querySelectorAll('.error-message').forEach(msg => {
            msg.textContent = '';
            msg.classList.remove('show');
        });

        form.querySelectorAll('.has-error').forEach(field => {
            field.classList.remove('has-error');
        });
    }
};

// Utilidades para validación
const Validator = {
    /**
     * Validar email
     */
    isValidEmail(email) {
        const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return regex.test(email);
    },

    /**
     * Validar fortaleza de contraseña
     */
    checkPasswordStrength(password) {
        if (!password) return { strength: 'none', score: 0 };

        let score = 0;
        const checks = {
            length: password.length >= 8,
            lowercase: /[a-z]/.test(password),
            uppercase: /[A-Z]/.test(password),
            numbers: /\d/.test(password),
            special: /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>?]/.test(password)
        };

        Object.values(checks).forEach(check => {
            if (check) score++;
        });

        if (score < 2) return { strength: 'weak', score };
        if (score < 3) return { strength: 'fair', score };
        if (score < 4) return { strength: 'good', score };
        return { strength: 'strong', score };
    },

    /**
     * Validar número de teléfono colombiano
     */
    isValidPhone(phone) {
        const regex = /^(\+57|57)?[1-9]\d{9}$/;
        return regex.test(phone.replace(/\s/g, ''));
    },

    /**
     * Validar rango de fechas
     */
    isValidDateRange(startDate, endDate) {
        const start = new Date(startDate);
        const end = new Date(endDate);
        const now = new Date();
        
        return start < end && start >= now.setHours(0, 0, 0, 0);
    }
};

// Utilidades para formateo
const Formatter = {
    /**
     * Formatear precio en pesos colombianos
     */
    formatPrice(amount) {
        return new Intl.NumberFormat('es-CO', {
            style: 'currency',
            currency: 'COP',
            minimumFractionDigits: 0
        }).format(amount);
    },

    /**
     * Formatear fecha
     */
    formatDate(date, options = {}) {
        const defaultOptions = {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        };
        
        return new Date(date).toLocaleDateString('es-CO', { ...defaultOptions, ...options });
    },

    /**
     * Formatear fecha y hora
     */
    formatDateTime(date) {
        return new Date(date).toLocaleString('es-CO', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    },

    /**
     * Capitalizar primera letra
     */
    capitalize(text) {
        return text.charAt(0).toUpperCase() + text.slice(1).toLowerCase();
    },

    /**
     * Formatear número de habitación
     */
    formatRoomNumber(number) {
        return `#${number}`;
    }
};

// Utilidades para debugging y logging
const Logger = {
    /**
     * Log con timestamp
     */
    log(message, data = null) {
        const timestamp = new Date().toISOString();
        console.log(`[${timestamp}] ${message}`, data || '');
    },

    /**
     * Log de error
     */
    error(message, error = null) {
        const timestamp = new Date().toISOString();
        console.error(`[${timestamp}] ERROR: ${message}`, error || '');
    },

    /**
     * Log de información
     */
    info(message, data = null) {
        const timestamp = new Date().toISOString();
        console.info(`[${timestamp}] INFO: ${message}`, data || '');
    }
};

// Utilidades para manejo de estado de la aplicación
const AppState = {
    /**
     * Verificar autenticación y redirigir si es necesario
     */
    checkAuth() {
        if (!Auth.isLoggedIn()) {
            window.location.href = '/';
            return false;
        }
        return true;
    },

    /**
     * Verificar rol y redirigir si es necesario
     */
    checkRole(requiredRoles, redirectTo = '/') {
        if (!this.checkAuth()) return false;

        if (!Auth.hasRole(requiredRoles)) {
            UI.showAlert('No tienes permisos para acceder a esta sección', 'error');
            setTimeout(() => {
                window.location.href = redirectTo;
            }, 2000);
            return false;
        }
        return true;
    },

    /**
     * Obtener dashboard URL según rol
     */
    getDashboardUrl(role) {
        const dashboardMap = {
            'administrador': '/dashboard-admin',
            'cliente': '/dashboard-cliente',
            'contador': '/dashboard-contador'
        };
        
        return dashboardMap[role] || '/dashboard-cliente';
    }
};

// Utilidades para eventos del DOM
const DOMUtils = {
    /**
     * Ejecutar cuando el DOM esté listo
     */
    ready(callback) {
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', callback);
        } else {
            callback();
        }
    },

    /**
     * Agregar event listener con cleanup automático
     */
    addEventListener(element, event, handler) {
        if (typeof element === 'string') {
            element = document.getElementById(element);
        }
        
        if (element) {
            element.addEventListener(event, handler);
            
            // Retornar función de cleanup
            return () => element.removeEventListener(event, handler);
        }
        
        return () => {}; // Función vacía si no hay elemento
    },

    /**
     * Alternar visibilidad de elemento
     */
    toggle(elementId, forceState = null) {
        const element = document.getElementById(elementId);
        if (!element) return;

        if (forceState !== null) {
            element.style.display = forceState ? 'block' : 'none';
        } else {
            element.style.display = element.style.display === 'none' ? 'block' : 'none';
        }
    },

    /**
     * Agregar clase con animación
     */
    addClass(elementId, className, delay = 0) {
        setTimeout(() => {
            const element = document.getElementById(elementId);
            if (element) {
                element.classList.add(className);
            }
        }, delay);
    },

    /**
     * Remover clase con animación
     */
    removeClass(elementId, className, delay = 0) {
        setTimeout(() => {
            const element = document.getElementById(elementId);
            if (element) {
                element.classList.remove(className);
            }
        }, delay);
    }
};

// Utilidades para formularios
const FormUtils = {
    /**
     * Obtener datos del formulario como objeto
     */
    getFormData(formId) {
        const form = document.getElementById(formId);
        if (!form) return {};

        const formData = new FormData(form);
        const data = {};

        for (let [key, value] of formData.entries()) {
            data[key] = value;
        }

        return data;
    },

    /**
     * Llenar formulario con datos
     */
    populateForm(formId, data) {
        const form = document.getElementById(formId);
        if (!form) return;

        Object.keys(data).forEach(key => {
            const field = form.querySelector(`[name="${key}"]`);
            if (field) {
                if (field.type === 'checkbox') {
                    field.checked = data[key];
                } else {
                    field.value = data[key];
                }
            }
        });
    },

    /**
     * Validar formulario
     */
    validateForm(formId) {
        const form = document.getElementById(formId);
        if (!form) return false;

        let isValid = true;
        const requiredFields = form.querySelectorAll('[required]');

        requiredFields.forEach(field => {
            if (!field.value.trim()) {
                isValid = false;
                UI.showFieldError(field.id, 'Este campo es requerido');
            }
        });

        return isValid;
    }
};

// Inicializar utilidades globales cuando el DOM esté listo
DOMUtils.ready(() => {
    // Actualizar fecha y hora cada minuto si existe el elemento
    const updateDateTime = () => {
        const dateTimeElement = document.getElementById('currentDateTime');
        if (dateTimeElement) {
            const now = new Date();
            dateTimeElement.textContent = now.toLocaleString('es-CO', {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
            });
        }
    };

    updateDateTime();
    setInterval(updateDateTime, 60000);

    // Configurar manejo global de errores de red
    window.addEventListener('unhandledrejection', (event) => {
        if (event.reason instanceof AppError) {
            Logger.error('Error no manejado:', event.reason);
            
            if (event.reason.type === 'network') {
                UI.showAlert('Error de conexión. Verifica tu conexión a internet.', 'error');
            } else {
                UI.showAlert(event.reason.message, 'error');
            }
        }
    });

    // Configurar tooltips globales
    document.querySelectorAll('[data-tooltip]').forEach(element => {
        element.classList.add('tooltip');
    });

    Logger.info('Utilidades globales inicializadas correctamente');
});

// Exportar para uso global
window.APP_CONFIG = APP_CONFIG;
window.Storage = Storage;
window.Auth = Auth;
window.ApiClient = ApiClient;
window.UI = UI;
window.DOMUtils = DOMUtils;
window.FormUtils = FormUtils;
window.Validator = Validator;
window.Formatter = Formatter;
window.Logger = Logger;
window.AppState = AppState;