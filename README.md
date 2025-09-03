# 🏨 Sistema de Gestión Hotelera - Hotel Grand Palace

Un sistema completo de gestión hotelera desarrollado con Node.js, Express y MySQL. Incluye funcionalidades para administradores, clientes y contadores con interfaces modernas y responsivas.

## 📋 Características Principales

### 🔐 Autenticación y Usuarios
- Registro de usuarios con validación completa
- Inicio de sesión con JWT
- Recuperación de contraseñas
- Roles: Cliente, Administrador, Contador
- Sesiones persistentes con opción "Recordarme"

### 🏠 Gestión de Habitaciones
- CRUD completo de habitaciones
- Estados: Disponible, Ocupada, Mantenimiento
- Tipos: Individual, Doble, Matrimonial, Suite, Familiar
- Gestión de precios y amenidades
- Filtros avanzados de búsqueda

### 📅 Sistema de Reservas
- Búsqueda de disponibilidad por fechas
- Creación y cancelación de reservas
- Validación de conflictos de fechas
- Estados: Pendiente, Confirmada, Activa, Completada, Cancelada

### 💳 Pagos y Facturación
- Simulación de pagos con tarjeta y PSE
- Generación automática de facturas en PDF
- Registro completo de transacciones
- Validación de datos de pago

### 📊 Dashboards Especializados
- **Administrador**: Gestión completa del hotel
- **Cliente**: Reservas personales y historial
- **Contador**: Análisis financiero y reportes

### 📈 Estadísticas y Reportes
- Gráficos de ingresos mensuales
- Análisis de ocupación por tipo de habitación
- Métricas hoteleras (RevPAR, ADR, etc.)
- Exportación de reportes

## 🛠️ Tecnologías Utilizadas

### Backend
- **Node.js** - Runtime de JavaScript
- **Express.js** - Framework web
- **MySQL** - Base de datos relacional
- **mysql2** - Driver de MySQL con soporte para promesas
- **bcrypt** - Encriptación de contraseñas
- **jsonwebtoken** - Autenticación JWT
- **PDFKit** - Generación de PDFs
- **cors** - Manejo de CORS
- **dotenv** - Variables de entorno

### Frontend
- **HTML5** - Estructura semántica
- **CSS3** - Estilos modernos con variables CSS
- **JavaScript ES6+** - Lógica del cliente
- **Chart.js** - Gráficos interactivos
- **Font Awesome** - Iconografía

### Base de Datos
- **MySQL 8.0+** - Sistema de gestión de base de datos
- Diseño normalizado con relaciones apropiadas
- Índices optimizados para consultas frecuentes
- Triggers para lógica de negocio
- Vistas para consultas complejas

## 📁 Estructura del Proyecto

```
HOTEL-MANAGEMENT-SYSTEM/
├── backend/
│   ├── server.js              # Servidor principal
│   ├── db.js                  # Configuración de base de datos
│   ├── routes/
│   │   ├── auth.js            # Rutas de autenticación
│   │   ├── rooms.js           # Rutas de habitaciones
│   │   ├── reservations.js    # Rutas de reservas
│   │   ├── payments.js        # Rutas de pagos
│   │   └── dashboard.js       # Rutas de dashboards
│   └── utils/
│       └── middleware.js      # Middlewares personalizados
├── frontend/
│   ├── index.html             # Página de login
│   ├── register.html          # Página de registro
│   ├── dashboard-admin.html   # Dashboard de administrador
│   ├── dashboard-cliente.html # Dashboard de cliente
│   ├── dashboard-contador.html# Dashboard de contador
│   ├── css/
│   │   ├── styles.css         # Estilos globales
│   │   ├── auth.css           # Estilos de autenticación
│   │   ├── dashboard.css      # Estilos de dashboards
│   │   └── cliente.css        # Estilos específicos del cliente
│   └── js/
│       ├── utils.js           # Utilidades globales
│       ├── auth.js            # Lógica de autenticación
│       ├── register.js        # Lógica de registro
│       ├── dashboard-common.js# Funcionalidades comunes
│       ├── dashboard-admin.js # Lógica del admin
│       ├── dashboard-cliente.js# Lógica del cliente
│       └── dashboard-contador.js# Lógica del contador
├── database/
│   └── schema.sql             # Estructura de base de datos
├── .env                       # Variables de entorno
├── package.json               # Dependencias del proyecto
└── README.md                  # Este archivo
```

## 🚀 Instalación y Configuración

### Prerrequisitos
- Node.js 16+ instalado
- MySQL 8.0+ instalado y ejecutándose
- Git (opcional)

### Paso 1: Clonar o Descargar el Proyecto
```bash
# Si tienes git instalado
git clone <url-del-repositorio>
cd hotel-management-system

# O simplemente descomprime el archivo ZIP descargado
```

### Paso 2: Instalar Dependencias
```bash
npm install
```

### Paso 3: Configurar Base de Datos
1. Asegúrate de que MySQL esté ejecutándose
2. Crea la base de datos:
```sql
CREATE DATABASE hotel_management CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

3. Importa la estructura:
```bash
mysql -u root -p hotel_management < database/schema.sql
```

### Paso 4: Configurar Variables de Entorno
1. Copia el archivo `.env` y ajusta los valores según tu configuración:
```env
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=tu_password_mysql
DB_NAME=hotel_management
```

### Paso 5: Ejecutar la Aplicación
```bash
npm start
```

La aplicación estará disponible en: http://localhost:3000

## 👥 Usuarios de Prueba

El sistema incluye usuarios de ejemplo con contraseña `admin123`, `cliente123`, `contador123`:

| Usuario | Email | Contraseña | Rol |
|---------|-------|------------|-----|
| admin | admin@hotel.com | admin123 | Administrador |
| cliente1 | cliente@email.com | cliente123 | Cliente |
| contador | contador@hotel.com | contador123 | Contador |

## 🎯 Funcionalidades por Rol

### 👨‍💼 Administrador
- ✅ Gestión completa de habitaciones (CRUD)
- ✅ Visualización de todas las reservas
- ✅ Confirmación/cancelación de reservas
- ✅ Estadísticas de ocupación e ingresos
- ✅ Cambio de estados de habitaciones
- ✅ Dashboard con métricas en tiempo real

### 👤 Cliente
- ✅ Búsqueda de habitaciones disponibles
- ✅ Creación de reservas con wizard intuitivo
- ✅ Pago simulado (tarjeta/PSE)
- ✅ Historial personal de reservas
- ✅ Cancelación de reservas propias
- ✅ Descarga de facturas en PDF

### 💰 Contador
- ✅ Dashboard financiero completo
- ✅ Análisis de ingresos por período
- ✅ Reportes de métodos de pago
- ✅ Métricas hoteleras (RevPAR, ADR)
- ✅ Historial detallado de transacciones
- ✅ Gráficos interactivos de tendencias

## 🔧 API Endpoints

### Autenticación
- `POST /api/auth/register` - Registrar usuario
- `POST /api/auth/login` - Iniciar sesión
- `POST /api/auth/forgot-password` - Recuperar contraseña
- `GET /api/auth/verify-token` - Verificar token

### Habitaciones
- `GET /api/rooms` - Listar habitaciones (con filtros)
- `GET /api/rooms/:id` - Obtener habitación específica
- `POST /api/rooms` - Crear habitación (Admin)
- `PUT /api/rooms/:id` - Actualizar habitación (Admin)
- `DELETE /api/rooms/:id` - Eliminar habitación (Admin)

### Reservas
- `GET /api/reservations` - Listar reservas
- `POST /api/reservations` - Crear reserva
- `PUT /api/reservations/:id/cancel` - Cancelar reserva
- `PUT /api/reservations/:id/confirm` - Confirmar reserva (Admin)

### Pagos
- `POST /api/payments/process` - Procesar pago
- `GET /api/payments/invoice/:reserva_id` - Descargar factura PDF

### Dashboards
- `GET /api/dashboard/admin` - Datos del dashboard admin
- `GET /api/dashboard/cliente` - Datos del dashboard cliente
- `GET /api/dashboard/contador` - Datos del dashboard contador

## 🎨 Características de Diseño

### Responsive Design
- ✅ Optimizado para móviles, tablets y escritorio
- ✅ Sidebar colapsible en dispositivos pequeños
- ✅ Grids adaptativos para diferentes tamaños de pantalla

### UX/UI Moderno
- ✅ Paleta de colores profesional
- ✅ Animaciones suaves y micro-interacciones
- ✅ Estados de carga y feedback visual
- ✅ Formularios con validación en tiempo real
- ✅ Tooltips y mensajes de ayuda

### Accesibilidad
- ✅ Contraste adecuado de colores
- ✅ Navegación por teclado
- ✅ Etiquetas semánticas
- ✅ Estados de focus visibles

## 🔒 Seguridad

- ✅ Contraseñas encriptadas con bcrypt
- ✅ Autenticación JWT con expiración
- ✅ Validación de datos en servidor y cliente
- ✅ Protección contra inyección SQL
- ✅ Middleware de autorización por roles
- ✅ Sanitización de entradas

## 📊 Base de Datos

### Tablas Principales
- **usuarios** - Información de usuarios y roles
- **habitaciones** - Catálogo de habitaciones
- **reservas** - Registro de reservas
- **pagos** - Transacciones y pagos
- **password_resets** - Tokens de recuperación

### Características
- ✅ Relaciones con claves foráneas
- ✅ Índices optimizados
- ✅ Triggers para lógica de negocio
- ✅ Vistas para consultas complejas
- ✅ Datos de ejemplo incluidos

## 🧪 Testing y Desarrollo

### Datos de Prueba
El sistema incluye datos de ejemplo:
- 10 habitaciones de diferentes tipos
- 5 usuarios con diferentes roles
- Reservas de muestra
- Transacciones de ejemplo

### Logs y Debugging
- Console logs detallados
- Manejo de errores centralizado
- Validación exhaustiva de datos
- Estados de carga informativos

## 🚀 Despliegue en Producción

### Consideraciones
1. Cambiar `JWT_SECRET` por una clave segura
2. Configurar base de datos en servidor
3. Habilitar HTTPS
4. Configurar variables de entorno de producción
5. Implementar sistema de logs robusto

### Variables de Entorno Críticas
```env
NODE_ENV=production
JWT_SECRET=clave_super_segura_de_produccion
DB_PASSWORD=password_seguro_mysql
```

## 🤝 Contribución

Este proyecto está diseñado como un sistema educativo y profesional. Para contribuir:

1. Fork el proyecto
2. Crea una rama para tu feature (`git checkout -b feature/nueva-funcionalidad`)
3. Commit tus cambios (`git commit -am 'Agregar nueva funcionalidad'`)
4. Push a la rama (`git push origin feature/nueva-funcionalidad`)
5. Abre un Pull Request

## 📝 Licencia

Este proyecto es de uso educativo y está disponible bajo la licencia MIT.

## 📞 Soporte

Para preguntas o problemas:
- 📧 Email: soporte@grandpalace.com
- 📱 WhatsApp: +57 300 123 4567
- 🌐 Web: www.grandpalace.com

---

**Desarrollado con ❤️ para aprendizaje y uso profesional**

*Sistema de Gestión Hotelera v1.0.0 - 2025*