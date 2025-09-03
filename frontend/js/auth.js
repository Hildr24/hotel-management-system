/* ===========================================
   LÓGICA DE AUTENTICACIÓN
   =========================================== */

// Variables globales para la página de login
let loginForm, emailField, passwordField, rememberField;

/**
 * Inicializar página de login
 */
function initializeLogin() {
    Logger.info('Inicializando página de login');

    // Obtener elementos del DOM
    loginForm = document.getElementById('loginForm');
    emailField = document.getElementById('email');
    passwordField = document.getElementById('password');
    rememberField = document.getElementById('remember');

    // Configurar event listeners
    setupEventListeners();

    // Verificar si ya hay sesión activa
    checkExistingSession();

    // Configurar toggle de contraseña
    setupPasswordToggle();

    // Configurar modal de recuperación
    setupForgotPasswordModal();
}

/**
 * Configurar event listeners
 */
function setupEventListeners() {
    // Formulario de login
    if (loginForm) {
        loginForm.addEventListener('submit', handleLogin);
    }

    // Validación en tiempo real
    if (emailField) {
        emailField.addEventListener('blur', validateEmail);
        emailField.addEventListener('input', clearFieldError);
    }

    if (passwordField) {
        passwordField.addEventListener('blur', validatePassword);
        passwordField.addEventListener('input', clearFieldError);
    }

    // Enter en campos para enviar formulario
    [emailField, passwordField].forEach(field => {
        if (field) {
            field.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') {
                    loginForm.dispatchEvent(new Event('submit'));
                }
            });
        }
    });
}

/**
 * Manejar envío del formulario de login
 */
async function handleLogin(e) {
    e.preventDefault();
    Logger.info('Iniciando proceso de login');

    // Limpiar errores previos
    UI.clearFormErrors('loginForm');

    // Validar formulario
    if (!validateLoginForm()) {
        return;
    }

    const loginButton = document.getElementById('loginButton');
    UI.toggleButtonLoading(loginButton, true);

    try {
        const formData = FormUtils.getFormData('loginForm');
        
        const response = await ApiClient.post('/auth/login', {
            email: formData.email,
            password: formData.password,
            remember: formData.remember === 'on'
        });

        if (response.success) {
            Logger.info('Login exitoso', response.data);

            // Guardar sesión
            Auth.saveSession(
                response.data.token,
                response.data,
                response.data.remember
            );

            // Mostrar mensaje de éxito
            UI.showAlert('¡Bienvenido! Redirigiendo...', 'success');

            // Redirigir según rol
            setTimeout(() => {
                const dashboardUrl = AppState.getDashboardUrl(response.data.role);
                window.location.href = dashboardUrl;
            }, 1500);

        } else {
            UI.showAlert(response.message || 'Error en el login', 'error');
        }

    } catch (error) {
        Logger.error('Error en login:', error);
        
        if (error instanceof AppError) {
            UI.showAlert(error.message, 'error');
        } else {
            UI.showAlert('Error de conexión. Intenta nuevamente.', 'error');
        }
    } finally {
        UI.toggleButtonLoading(loginButton, false);
    }
}

/**
 * Validar formulario de login
 */
function validateLoginForm() {
    let isValid = true;

    // Validar email
    if (!emailField.value.trim()) {
        UI.showFieldError('email', 'El email es requerido');
        isValid = false;
    } else if (!Validator.isValidEmail(emailField.value)) {
        UI.showFieldError('email', 'Formato de email inválido');
        isValid = false;
    }

    // Validar contraseña
    if (!passwordField.value.trim()) {
        UI.showFieldError('password', 'La contraseña es requerida');
        isValid = false;
    } else if (passwordField.value.length < 6) {
        UI.showFieldError('password', 'La contraseña debe tener al menos 6 caracteres');
        isValid = false;
    }

    return isValid;
}

/**
 * Validar campo de email
 */
function validateEmail() {
    const email = emailField.value.trim();
    
    if (email && !Validator.isValidEmail(email)) {
        UI.showFieldError('email', 'Formato de email inválido');
        return false;
    }
    
    clearFieldError.call(emailField);
    return true;
}

/**
 * Validar campo de contraseña
 */
function validatePassword() {
    const password = passwordField.value;
    
    if (password && password.length < 6) {
        UI.showFieldError('password', 'La contraseña debe tener al menos 6 caracteres');
        return false;
    }
    
    clearFieldError.call(passwordField);
    return true;
}

/**
 * Limpiar error de campo específico
 */
function clearFieldError() {
    const fieldId = this.id;
    const errorElement = document.getElementById(fieldId + 'Error');
    
    this.classList.remove('has-error');
    
    if (errorElement) {
        errorElement.textContent = '';
        errorElement.classList.remove('show');
    }
}

/**
 * Configurar toggle de contraseña
 */
function setupPasswordToggle() {
    const toggleButton = document.getElementById('togglePassword');
    
    if (toggleButton) {
        toggleButton.addEventListener('click', () => {
            const isPassword = passwordField.type === 'password';
            
            passwordField.type = isPassword ? 'text' : 'password';
            toggleButton.innerHTML = isPassword 
                ? '<i class="fas fa-eye-slash"></i>' 
                : '<i class="fas fa-eye"></i>';
        });
    }
}

/**
 * Verificar si ya hay una sesión activa
 */
function checkExistingSession() {
    if (Auth.isLoggedIn()) {
        const user = Auth.getUser();
        Logger.info('Usuario ya logueado, redirigiendo...', user);
        
        const dashboardUrl = AppState.getDashboardUrl(user.role);
        window.location.href = dashboardUrl;
    }
}

/**
 * Configurar modal de recuperación de contraseña
 */
function setupForgotPasswordModal() {
    const forgotPasswordLink = document.getElementById('forgotPasswordLink');
    const forgotPasswordModal = document.getElementById('forgotPasswordModal');
    const closeForgotModal = document.getElementById('closeForgotModal');
    const forgotPasswordForm = document.getElementById('forgotPasswordForm');

    if (forgotPasswordLink) {
        forgotPasswordLink.addEventListener('click', (e) => {
            e.preventDefault();
            UI.toggleModal('forgotPasswordModal', true);
        });
    }

    if (closeForgotModal) {
        closeForgotModal.addEventListener('click', () => {
            UI.toggleModal('forgotPasswordModal', false);
        });
    }

    // Cerrar modal al hacer click fuera
    if (forgotPasswordModal) {
        forgotPasswordModal.addEventListener('click', (e) => {
            if (e.target === forgotPasswordModal) {
                UI.toggleModal('forgotPasswordModal', false);
            }
        });
    }

    // Manejar formulario de recuperación
    if (forgotPasswordForm) {
        forgotPasswordForm.addEventListener('submit', handleForgotPassword);
    }
}

/**
 * Manejar recuperación de contraseña
 */
async function handleForgotPassword(e) {
    e.preventDefault();

    const emailInput = document.getElementById('forgotEmail');
    const email = emailInput.value.trim();

    if (!email) {
        UI.showAlert('Email es requerido', 'error');
        return;
    }

    if (!Validator.isValidEmail(email)) {
        UI.showAlert('Formato de email inválido', 'error');
        return;
    }

    try {
        const response = await ApiClient.post('/auth/forgot-password', { email });

        if (response.success) {
            UI.showAlert('Si el email existe, recibirás un enlace de recuperación', 'success');
            
            // En desarrollo, mostrar el enlace
            if (response.resetLink) {
                console.log('🔗 Enlace de recuperación:', response.resetLink);
                UI.showAlert(`Enlace de desarrollo: ${response.resetLink}`, 'info');
            }

            UI.toggleModal('forgotPasswordModal', false);
            emailInput.value = '';
        } else {
            UI.showAlert(response.message || 'Error enviando email de recuperación', 'error');
        }

    } catch (error) {
        Logger.error('Error en forgot password:', error);
        UI.showAlert('Error enviando email de recuperación', 'error');
    }
}

// Inicializar cuando el DOM esté listo
DOMUtils.ready(() => {
    initializeLogin();
});