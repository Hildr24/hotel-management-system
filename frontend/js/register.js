/* ===========================================
   LÓGICA DE REGISTRO
   =========================================== */

// Variables globales para la página de registro
let registerForm, usernameField, emailField, passwordField, confirmPasswordField, roleField, acceptTermsField;

/**
 * Inicializar página de registro
 */
function initializeRegister() {
    Logger.info('Inicializando página de registro');

    // Obtener elementos del DOM
    registerForm = document.getElementById('registerForm');
    usernameField = document.getElementById('username');
    emailField = document.getElementById('email');
    passwordField = document.getElementById('password');
    confirmPasswordField = document.getElementById('confirmPassword');
    roleField = document.getElementById('role');
    acceptTermsField = document.getElementById('acceptTerms');

    // Configurar event listeners
    setupRegisterEventListeners();

    // Configurar toggle de contraseñas
    setupPasswordToggles();

    // Configurar indicador de fortaleza de contraseña
    setupPasswordStrengthIndicator();

    // Verificar si ya hay sesión activa
    checkExistingSession();
}

/**
 * Configurar event listeners del registro
 */
function setupRegisterEventListeners() {
    // Formulario de registro
    if (registerForm) {
        registerForm.addEventListener('submit', handleRegister);
    }

    // Validación en tiempo real
    if (usernameField) {
        usernameField.addEventListener('blur', validateUsername);
        usernameField.addEventListener('input', clearFieldError);
    }

    if (emailField) {
        emailField.addEventListener('blur', validateEmail);
        emailField.addEventListener('input', clearFieldError);
    }

    if (passwordField) {
        passwordField.addEventListener('input', updatePasswordStrength);
        passwordField.addEventListener('blur', validatePassword);
    }

    if (confirmPasswordField) {
        confirmPasswordField.addEventListener('blur', validatePasswordConfirmation);
        confirmPasswordField.addEventListener('input', clearFieldError);
    }

    // Enter para enviar formulario
    [usernameField, emailField, passwordField, confirmPasswordField].forEach(field => {
        if (field) {
            field.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') {
                    registerForm.dispatchEvent(new Event('submit'));
                }
            });
        }
    });
}

/**
 * Manejar envío del formulario de registro
 */
async function handleRegister(e) {
    e.preventDefault();
    Logger.info('Iniciando proceso de registro');

    // Limpiar errores previos
    UI.clearFormErrors('registerForm');

    // Validar formulario
    if (!validateRegisterForm()) {
        return;
    }

    const registerButton = document.getElementById('registerButton');
    UI.toggleButtonLoading(registerButton, true);

    try {
        const formData = FormUtils.getFormData('registerForm');
        
        const response = await ApiClient.post('/auth/register', {
            username: formData.username,
            email: formData.email,
            password: formData.password,
            role: formData.role
        });

        if (response.success) {
            Logger.info('Registro exitoso', response.data);

            // Mostrar mensaje de éxito
            UI.showAlert('¡Cuenta creada exitosamente! Iniciando sesión...', 'success');

            // Guardar sesión automáticamente
            Auth.saveSession(response.data.token, response.data, false);

            // Redirigir según rol después de un momento
            setTimeout(() => {
                const dashboardUrl = AppState.getDashboardUrl(response.data.role);
                window.location.href = dashboardUrl;
            }, 2000);

        } else {
            UI.showAlert(response.message || 'Error en el registro', 'error');
        }

    } catch (error) {
        Logger.error('Error en registro:', error);
        
        if (error instanceof AppError) {
            UI.showAlert(error.message, 'error');
        } else {
            UI.showAlert('Error de conexión. Intenta nuevamente.', 'error');
        }
    } finally {
        UI.toggleButtonLoading(registerButton, false);
    }
}

/**
 * Validar formulario completo de registro
 */
function validateRegisterForm() {
    let isValid = true;

    // Validar username
    if (!validateUsername()) isValid = false;

    // Validar email
    if (!validateEmail()) isValid = false;

    // Validar contraseña
    if (!validatePassword()) isValid = false;

    // Validar confirmación de contraseña
    if (!validatePasswordConfirmation()) isValid = false;

    // Validar términos y condiciones
    if (!acceptTermsField.checked) {
        UI.showAlert('Debes aceptar los términos y condiciones', 'error');
        isValid = false;
    }

    return isValid;
}

/**
 * Validar username
 */
function validateUsername() {
    const username = usernameField.value.trim();
    
    if (!username) {
        UI.showFieldError('username', 'El nombre de usuario es requerido');
        return false;
    }

    if (username.length < 3) {
        UI.showFieldError('username', 'Debe tener al menos 3 caracteres');
        return false;
    }

    if (username.length > 50) {
        UI.showFieldError('username', 'No puede tener más de 50 caracteres');
        return false;
    }

    // Validar caracteres permitidos (letras, números, guiones bajos)
    const usernameRegex = /^[a-zA-Z0-9_]+$/;
    if (!usernameRegex.test(username)) {
        UI.showFieldError('username', 'Solo se permiten letras, números y guiones bajos');
        return false;
    }

    clearFieldError.call(usernameField);
    return true;
}

/**
 * Validar email
 */
function validateEmail() {
    const email = emailField.value.trim();
    
    if (!email) {
        UI.showFieldError('email', 'El email es requerido');
        return false;
    }

    if (!Validator.isValidEmail(email)) {
        UI.showFieldError('email', 'Formato de email inválido');
        return false;
    }

    clearFieldError.call(emailField);
    return true;
}

/**
 * Validar contraseña
 */
function validatePassword() {
    const password = passwordField.value;
    
    if (!password) {
        UI.showFieldError('password', 'La contraseña es requerida');
        return false;
    }

    if (password.length < 6) {
        UI.showFieldError('password', 'La contraseña debe tener al menos 6 caracteres');
        return false;
    }

    const strength = Validator.checkPasswordStrength(password);
    if (strength.score < 2) {
        UI.showFieldError('password', 'La contraseña es muy débil. Usa mayúsculas, números o símbolos');
        return false;
    }

    clearFieldError.call(passwordField);
    return true;
}

/**
 * Validar confirmación de contraseña
 */
function validatePasswordConfirmation() {
    const password = passwordField.value;
    const confirmPassword = confirmPasswordField.value;
    
    if (!confirmPassword) {
        UI.showFieldError('confirmPassword', 'Confirma tu contraseña');
        return false;
    }

    if (password !== confirmPassword) {
        UI.showFieldError('confirmPassword', 'Las contraseñas no coinciden');
        return false;
    }

    clearFieldError.call(confirmPasswordField);
    return true;
}

/**
 * Configurar toggles de contraseña
 */
function setupPasswordToggles() {
    const togglePassword = document.getElementById('togglePassword');
    const toggleConfirmPassword = document.getElementById('toggleConfirmPassword');

    if (togglePassword) {
        togglePassword.addEventListener('click', () => {
            togglePasswordVisibility('password', togglePassword);
        });
    }

    if (toggleConfirmPassword) {
        toggleConfirmPassword.addEventListener('click', () => {
            togglePasswordVisibility('confirmPassword', toggleConfirmPassword);
        });
    }
}

/**
 * Alternar visibilidad de contraseña
 */
function togglePasswordVisibility(fieldId, button) {
    const field = document.getElementById(fieldId);
    const isPassword = field.type === 'password';
    
    field.type = isPassword ? 'text' : 'password';
    button.innerHTML = isPassword 
        ? '<i class="fas fa-eye-slash"></i>' 
        : '<i class="fas fa-eye"></i>';
}

/**
 * Configurar indicador de fortaleza de contraseña
 */
function setupPasswordStrengthIndicator() {
    if (!passwordField) return;

    passwordField.addEventListener('input', updatePasswordStrength);
}

/**
 * Actualizar indicador de fortaleza de contraseña
 */
function updatePasswordStrength() {
    const password = passwordField.value;
    const strengthBar = document.getElementById('strengthBar');
    const strengthText = document.getElementById('strengthText');
    
    if (!strengthBar || !strengthText) return;

    const strength = Validator.checkPasswordStrength(password);
    
    // Limpiar clases anteriores
    strengthBar.className = 'strength-bar';
    
    const messages = {
        none: 'Ingresa una contraseña',
        weak: 'Contraseña muy débil',
        fair: 'Contraseña débil',
        good: 'Contraseña buena',
        strong: 'Contraseña fuerte'
    };

    if (strength.strength !== 'none') {
        strengthBar.classList.add(strength.strength);
    }

    strengthText.textContent = messages[strength.strength];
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

// Inicializar cuando el DOM esté listo
DOMUtils.ready(() => {
    initializeRegister();
});