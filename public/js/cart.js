async function loadCart() {
    if (!currentUser) {
        cart = [];
        return;
    }
    
    try {
        cart = await apiCall('/cart');
    } catch (error) {
        console.error('Error loading cart:', error);
        cart = [];
    }
}

function loadCartPage() {
    const container = document.getElementById('cart-content');
    const actions = document.getElementById('cart-actions');
    
    if (!container) return;
    
    if (cart.length === 0) {
        container.innerHTML = '<p>Giỏ hàng trống</p>';
        actions.style.display = 'none';
        return;
    }
    
    container.innerHTML = '';
    cart.forEach(item => {
        const cartItem = createCartItem(item);
        const itemElement = document.createElement('div');
        itemElement.innerHTML = cartItem;
        container.appendChild(itemElement.firstElementChild);
    });
    actions.style.display = 'block';
    updateCartTotal();
}

function createCartItem(item) {
    if (!item || !item.product) return '';
    
    const imageHtml = createProductImageHtml(item.product, 'cart-item-image-fallback', 'fas fa-coffee');
    
    return `
        <div class="cart-item">
            <div class="cart-item-image">
                ${imageHtml}
            </div>
            <div class="cart-item-info">
                <div class="cart-item-name">${item.product.name}</div>
                <div class="cart-item-price">${formatPrice(item.product.price)} VNĐ</div>
            </div>
            <div class="cart-item-controls">
                <button class="quantity-btn" onclick="updateCartQuantity(${item.productId}, ${item.quantity - 1})">-</button>
                <span>${item.quantity}</span>
                <button class="quantity-btn" onclick="updateCartQuantity(${item.productId}, ${item.quantity + 1})">+</button>
                <button class="btn btn-outline" onclick="removeFromCart(${item.productId})">Xóa</button>
            </div>
        </div>
    `;
}

async function updateCartQuantity(productId, quantity) {
    if (!currentUser) return;
    
    try {
        if (quantity <= 0) {
            await apiCall(`/cart/remove/${productId}`, { method: 'DELETE' });
        } else {
            await apiCall('/cart/update', {
                method: 'PUT',
                body: JSON.stringify({ productId, quantity })
            });
        }
        
        await loadCart();
        loadCartPage();
        updateCartCount();
    } catch (error) {
        showNotification(error.message, 'error');
    }
}

async function removeFromCart(productId) {
    if (!currentUser) return;
    
    try {
        await apiCall(`/cart/remove/${productId}`, { method: 'DELETE' });
        await loadCart();
        loadCartPage();
        updateCartCount();
        showNotification('Đã xóa khỏi giỏ hàng', 'success');
    } catch (error) {
        showNotification(error.message, 'error');
    }
}

function updateCartTotal() {
    const total = cart.reduce((sum, item) => sum + (item.product.price * item.quantity), 0);
    document.getElementById('cart-total').textContent = formatPrice(total);
}

async function addToCart(productId, quantity = 1) {
    if (!currentUser) {
        showNotification('Vui lòng đăng nhập để thêm vào giỏ hàng', 'error');
        showModal('login');
        return;
    }
    
    try {
        await apiCall('/cart/add', {
            method: 'POST',
            body: JSON.stringify({ productId, quantity })
        });
        
        await loadCart();
        updateCartCount();
        showNotification('Đã thêm vào giỏ hàng!', 'success');
    } catch (error) {
        showNotification(error.message, 'error');
    }
}

async function addToCartFromDetail(productId) {
    const quantity = parseInt(document.getElementById('product-quantity').value);
    await addToCart(productId, quantity);
}

function loadCheckoutPage() {
    const orderItems = document.getElementById('order-items');
    const orderTotal = document.getElementById('order-total');
    
    if (!orderItems || !orderTotal) return;
    
    orderItems.innerHTML = cart.map(item => {
        if (!item || !item.product) return '';
        const imageHtml = createProductImageHtml(item.product, 'checkout-item-image-fallback', 'fas fa-coffee');
        return `
        <div class="order-item">
            <div class="checkout-item-image">
                ${imageHtml}
            </div>
            <div class="checkout-item-info">
                <span>${item.product.name} x${item.quantity}</span>
                <span>${formatPrice(item.product.price * item.quantity)} VNĐ</span>
            </div>
        </div>
    `;
    }).join('');
    
    const total = cart.reduce((sum, item) => sum + (item.product.price * item.quantity), 0);
    orderTotal.textContent = formatPrice(total);
}

async function handleCheckout(e) {
    e.preventDefault();
    
    if (!currentUser) {
        showNotification('Vui lòng đăng nhập để đặt hàng', 'error');
        return;
    }
    
    if (cart.length === 0) {
        showNotification('Giỏ hàng trống', 'error');
        return;
    }
    
    const formData = new FormData(e.target);
    const data = Object.fromEntries(formData);
    
    try {
        showLoading();
        const result = await apiCall('/orders', {
            method: 'POST',
            body: JSON.stringify(data)
        });
        
        showNotification('Đặt hàng thành công!', 'success');
        await loadCart();
        await loadOrders();
        updateCartCount();
        navigateToPage('orders');
    } catch (error) {
        showNotification(error.message, 'error');
    } finally {
        hideLoading();
    }
}

