// Configuración de la API
const API_BASE_URL = window.location.origin; // Usa la misma URL del servidor
let authToken = localStorage.getItem('authToken');
let currentUser = null;

// Elementos del DOM
const loginBtn = document.getElementById('login-btn');
const registerBtn = document.getElementById('register-btn');
const logoutBtn = document.getElementById('logout-btn');
const userInfo = document.getElementById('user-info');
const loginModal = document.getElementById('login-modal');
const registerModal = document.getElementById('register-modal');
const productFormSection = document.getElementById('product-form-section');
const productsGrid = document.getElementById('products-grid');
const loading = document.getElementById('loading');
const noProducts = document.getElementById('no-products');

// Inicialización
document.addEventListener('DOMContentLoaded', () => {
    checkAuth();
    loadProducts();
    setupEventListeners();
});

// Verificar autenticación
function checkAuth() {
    if (authToken) {
        // Verificar si el token es válido
        fetch(`${API_BASE_URL}/api/auth/profile`, {
            headers: {
                'Authorization': `Bearer ${authToken}`
            }
        })
        .then(res => {
            if (res.ok) {
                return res.json();
            } else {
                throw new Error('Token inválido');
            }
        })
        .then(data => {
            currentUser = data.user;
            updateUI();
        })
        .catch(() => {
            logout();
        });
    } else {
        updateUI();
    }
}

// Actualizar UI según autenticación
function updateUI() {
    if (authToken && currentUser) {
        loginBtn.style.display = 'none';
        registerBtn.style.display = 'none';
        logoutBtn.style.display = 'inline-block';
        userInfo.textContent = `${currentUser.name || currentUser.email}`;
        productFormSection.style.display = 'block';
    } else {
        loginBtn.style.display = 'inline-block';
        registerBtn.style.display = 'inline-block';
        logoutBtn.style.display = 'none';
        userInfo.textContent = '';
        productFormSection.style.display = 'none';
    }
}

// Event Listeners
function setupEventListeners() {
    // Modales
    loginBtn.addEventListener('click', () => {
        loginModal.style.display = 'block';
    });

    registerBtn.addEventListener('click', () => {
        registerModal.style.display = 'block';
    });

    logoutBtn.addEventListener('click', logout);

    // Cerrar modales
    document.querySelectorAll('.close').forEach(closeBtn => {
        closeBtn.addEventListener('click', (e) => {
            e.target.closest('.modal').style.display = 'none';
        });
    });

    window.addEventListener('click', (e) => {
        if (e.target.classList.contains('modal')) {
            e.target.style.display = 'none';
        }
    });

    // Formularios
    document.getElementById('login-form').addEventListener('submit', handleLogin);
    document.getElementById('register-form').addEventListener('submit', handleRegister);
    document.getElementById('product-form').addEventListener('submit', handleCreateProduct);
    document.getElementById('refresh-btn').addEventListener('click', loadProducts);
}

// Login
async function handleLogin(e) {
    e.preventDefault();
    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;
    const errorDiv = document.getElementById('login-error');

    try {
        const res = await fetch(`${API_BASE_URL}/api/auth/login`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ email, password })
        });

        const data = await res.json();

        if (res.ok) {
            authToken = data.token;
            currentUser = data.user;
            localStorage.setItem('authToken', authToken);
            updateUI();
            loginModal.style.display = 'none';
            document.getElementById('login-form').reset();
            errorDiv.classList.remove('show');
            showNotification('Login exitoso!', 'success');
            loadProducts();
        } else {
            errorDiv.textContent = data.error || 'Error al iniciar sesión';
            errorDiv.classList.add('show');
        }
    } catch (error) {
        errorDiv.textContent = 'Error de conexión. Verifica que el servidor esté corriendo.';
        errorDiv.classList.add('show');
    }
}

// Register
async function handleRegister(e) {
    e.preventDefault();
    const name = document.getElementById('register-name').value;
    const email = document.getElementById('register-email').value;
    const password = document.getElementById('register-password').value;
    const errorDiv = document.getElementById('register-error');

    try {
        const res = await fetch(`${API_BASE_URL}/api/auth/register`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ name, email, password })
        });

        const data = await res.json();

        if (res.ok) {
            authToken = data.token;
            currentUser = data.user;
            localStorage.setItem('authToken', authToken);
            updateUI();
            registerModal.style.display = 'none';
            document.getElementById('register-form').reset();
            errorDiv.classList.remove('show');
            showNotification('Registro exitoso!', 'success');
            loadProducts();
        } else {
            errorDiv.textContent = data.error || 'Error al registrarse';
            errorDiv.classList.add('show');
        }
    } catch (error) {
        errorDiv.textContent = 'Error de conexión. Verifica que el servidor esté corriendo.';
        errorDiv.classList.add('show');
    }
}

// Logout
function logout() {
    authToken = null;
    currentUser = null;
    localStorage.removeItem('authToken');
    updateUI();
    showNotification('Sesión cerrada', 'info');
    loadProducts();
}

// Cargar productos
async function loadProducts() {
    loading.style.display = 'block';
    productsGrid.innerHTML = '';
    noProducts.style.display = 'none';

    try {
        const res = await fetch(`${API_BASE_URL}/api/products`);
        const data = await res.json();

        loading.style.display = 'none';

        if (data.products && data.products.length > 0) {
            data.products.forEach(product => {
                const productCard = createProductCard(product);
                productsGrid.appendChild(productCard);
            });
        } else {
            noProducts.style.display = 'block';
        }
    } catch (error) {
        loading.style.display = 'none';
        productsGrid.innerHTML = `
            <div class="no-products">
                <p>Error al cargar productos. Verifica que el servidor esté corriendo.</p>
                <p style="font-size: 0.9rem; color: #666; margin-top: 0.5rem;">${error.message}</p>
            </div>
        `;
    }
}

// Crear tarjeta de producto
function createProductCard(product) {
    const card = document.createElement('div');
    card.className = 'product-card';
    
    const stockClass = product.stock < 5 ? 'low' : '';
    const stockText = product.stock === 0 ? 'Sin stock' : `${product.stock} disponibles`;
    
    // Botones de acción (solo para usuarios autenticados)
    let actionButtons = '';
    if (authToken && currentUser) {
        actionButtons = `
            <div class="product-actions">
                <button class="btn btn-sm btn-primary" onclick="editProduct(${product.id})">Editar</button>
                <button class="btn btn-sm btn-danger" onclick="deleteProduct(${product.id}, '${escapeHtml(product.name)}')">Eliminar</button>
            </div>
        `;
    }
    
    card.innerHTML = `
        <h3>${escapeHtml(product.name)}</h3>
        <p class="description">${escapeHtml(product.description || 'Sin descripción')}</p>
        <p class="price">$${parseFloat(product.price).toFixed(2)}</p>
        <p class="stock ${stockClass}">${stockText}</p>
        ${actionButtons}
    `;

    return card;
}

// Crear o actualizar producto
async function handleCreateProduct(e) {
    e.preventDefault();
    
    if (!authToken) {
        showNotification('Debes iniciar sesión para crear productos', 'error');
        return;
    }

    const productId = document.getElementById('product-id').value;
    const name = document.getElementById('product-name').value;
    const description = document.getElementById('product-description').value;
    const price = parseFloat(document.getElementById('product-price').value);
    const stock = parseInt(document.getElementById('product-stock').value);

    const isEdit = productId !== '';

    try {
        const url = isEdit 
            ? `${API_BASE_URL}/api/products/${productId}`
            : `${API_BASE_URL}/api/products`;
        
        const method = isEdit ? 'PUT' : 'POST';

        const res = await fetch(url, {
            method: method,
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${authToken}`
            },
            body: JSON.stringify({ name, description, price, stock })
        });

        const data = await res.json();

        if (res.ok) {
            document.getElementById('product-form').reset();
            document.getElementById('product-id').value = '';
            resetFormMode();
            showNotification(isEdit ? 'Producto actualizado exitosamente!' : 'Producto creado exitosamente!', 'success');
            loadProducts();
        } else {
            showNotification(data.error || `Error al ${isEdit ? 'actualizar' : 'crear'} producto`, 'error');
        }
    } catch (error) {
        showNotification('Error de conexión', 'error');
    }
}

// Editar producto (función global para onclick)
window.editProduct = async function(id) {
    if (!authToken) {
        showNotification('Debes iniciar sesión para editar productos', 'error');
        return;
    }

    try {
        const res = await fetch(`${API_BASE_URL}/api/products/${id}`);
        const data = await res.json();

        if (res.ok && data.product) {
            const product = data.product;
            
            // Llenar formulario con datos del producto
            document.getElementById('product-id').value = product.id;
            document.getElementById('product-name').value = product.name;
            document.getElementById('product-description').value = product.description || '';
            document.getElementById('product-price').value = product.price;
            document.getElementById('product-stock').value = product.stock;
            
            // Cambiar modo del formulario a edición
            setFormEditMode();
            
            // Scroll al formulario
            document.getElementById('product-form-section').scrollIntoView({ behavior: 'smooth' });
        } else {
            showNotification('Error al cargar producto', 'error');
        }
    } catch (error) {
        showNotification('Error de conexión', 'error');
    }
}

// Eliminar producto (función global para onclick)
window.deleteProduct = async function(id, productName) {
    if (!authToken) {
        showNotification('Debes iniciar sesión para eliminar productos', 'error');
        return;
    }

    if (!confirm(`¿Estás seguro de que deseas eliminar el producto "${productName}"?`)) {
        return;
    }

    try {
        const res = await fetch(`${API_BASE_URL}/api/products/${id}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${authToken}`
            }
        });

        const data = await res.json();

        if (res.ok) {
            showNotification('Producto eliminado exitosamente!', 'success');
            loadProducts();
        } else {
            showNotification(data.error || 'Error al eliminar producto', 'error');
        }
    } catch (error) {
        showNotification('Error de conexión', 'error');
    }
}

// Configurar formulario en modo edición
function setFormEditMode() {
    document.getElementById('form-title').textContent = 'Editar Producto';
    document.getElementById('submit-btn').textContent = 'Actualizar Producto';
    document.getElementById('cancel-edit-btn').style.display = 'inline-block';
}

// Resetear formulario a modo creación
function resetFormMode() {
    document.getElementById('form-title').textContent = 'Agregar Nuevo Producto';
    document.getElementById('submit-btn').textContent = 'Agregar Producto';
    document.getElementById('cancel-edit-btn').style.display = 'none';
}

// Cancelar edición (función global para onclick)
window.cancelEdit = function() {
    document.getElementById('product-form').reset();
    document.getElementById('product-id').value = '';
    resetFormMode();
}

// Utilidades
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function showNotification(message, type = 'info') {
    // Crear notificación simple
    const notification = document.createElement('div');
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 1rem 1.5rem;
        background: ${type === 'success' ? '#28a745' : type === 'error' ? '#dc3545' : '#667eea'};
        color: white;
        border-radius: 5px;
        box-shadow: 0 4px 10px rgba(0,0,0,0.3);
        z-index: 3000;
        animation: slideIn 0.3s ease;
    `;
    notification.textContent = message;
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

// Agregar animaciones CSS
const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from {
            transform: translateX(400px);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    @keyframes slideOut {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(400px);
            opacity: 0;
        }
    }
`;
document.head.appendChild(style);

