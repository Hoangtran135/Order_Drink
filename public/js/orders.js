async function loadOrders() {
    if (!currentUser) {
        orders = [];
        return;
    }
    
    try {
        orders = await apiCall('/orders');
    } catch (error) {
        console.error('Error loading orders:', error);
        orders = [];
    }
}

function loadOrdersPage() {
    const container = document.getElementById('orders-list');
    if (!container) return;
    
    if (orders.length === 0) {
        container.innerHTML = '<p>Bạn chưa có đơn hàng nào</p>';
        return;
    }
    
    container.innerHTML = '';
    orders.forEach(order => {
        const orderCard = createOrderCard(order);
        const cardElement = document.createElement('div');
        cardElement.innerHTML = orderCard;
        container.appendChild(cardElement.firstElementChild);
    });
    
    container.querySelectorAll('.status-select').forEach(select => {
        select.addEventListener('change', function() {
            const orderId = parseInt(this.dataset.orderId);
            const newStatus = this.value;
            const orderCard = this.closest('.order-card');
            if (orderCard) {
                const currentStatus = orderCard.querySelector('.order-status');
                if (currentStatus && currentStatus.textContent !== getStatusText(newStatus)) {
                    orderCard.classList.add('status-changed');
                } else {
                    orderCard.classList.remove('status-changed');
                }
            }
        });
    });
}

async function updateOrderStatus(orderId) {
    if (!currentUser) {
        showNotification('Vui lòng đăng nhập để cập nhật trạng thái', 'error');
        return;
    }
    
    if (currentUser.role !== 1) {
        showNotification('Chỉ quản trị viên mới có thể chỉnh sửa trạng thái đơn hàng', 'error');
        return;
    }
    
    const selectElement = document.getElementById(`status-select-${orderId}`);
    if (!selectElement) {
        showNotification('Không tìm thấy dropdown trạng thái', 'error');
        return;
    }
    
    const newStatus = selectElement.value;
    const order = orders.find(o => o.id === orderId);
    
    if (!order) {
        showNotification('Không tìm thấy đơn hàng', 'error');
        return;
    }
    
    if (order.status === newStatus) {
        showNotification('Trạng thái không thay đổi', 'info');
        return;
    }
    
    if (newStatus === 'cancelled' || newStatus === 'delivered') {
        const confirmMessage = newStatus === 'cancelled' 
            ? 'Bạn có chắc chắn muốn hủy đơn hàng này?' 
            : 'Bạn có chắc chắn muốn đánh dấu đơn hàng đã giao?';
        
        if (!confirm(confirmMessage)) {
            selectElement.value = order.status;
            return;
        }
    }
    
    try {
        showLoading();
        const response = await apiCall(`/orders/${orderId}/status`, {
            method: 'PUT',
            body: JSON.stringify({ status: newStatus })
        });
        
        const orderIndex = orders.findIndex(o => o.id === orderId);
        if (orderIndex !== -1) {
            orders[orderIndex].status = newStatus;
        }
        
        loadOrdersPage();
        
        showNotification('Đã cập nhật trạng thái đơn hàng thành công!', 'success');
    } catch (error) {
        console.error('Error updating order status:', error);
        showNotification(error.message || 'Lỗi khi cập nhật trạng thái đơn hàng', 'error');
        selectElement.value = order.status;
    } finally {
        hideLoading();
    }
}

async function cancelOrder(orderId) {
    if (!currentUser) {
        showNotification('Vui lòng đăng nhập để hủy đơn hàng', 'error');
        return;
    }
    
    const order = orders.find(o => o.id === orderId);
    
    if (!order) {
        showNotification('Không tìm thấy đơn hàng', 'error');
        return;
    }
    
    if (order.userId !== currentUser.id) {
        showNotification('Bạn không có quyền hủy đơn hàng này', 'error');
        return;
    }
    
    if (order.status === 'delivered' || order.status === 'cancelled') {
        showNotification('Không thể hủy đơn hàng này', 'error');
        return;
    }
    
    if (!confirm('Bạn có chắc chắn muốn hủy đơn hàng này?')) {
        return;
    }
    
    try {
        showLoading();
        const response = await apiCall(`/orders/${orderId}/cancel`, {
            method: 'PUT'
        });
        
        const orderIndex = orders.findIndex(o => o.id === orderId);
        if (orderIndex !== -1) {
            orders[orderIndex].status = 'cancelled';
        }
        
        loadOrdersPage();
        
        showNotification('Đã hủy đơn hàng thành công!', 'success');
    } catch (error) {
        console.error('Error cancelling order:', error);
        showNotification(error.message || 'Lỗi khi hủy đơn hàng', 'error');
    } finally {
        hideLoading();
    }
}

function createOrderCard(order) {
    const statusClass = order.status;
    const statusTextValue = getStatusText(order.status);
    
    const isAdmin = currentUser && currentUser.role === 1;
    const isOrderOwner = currentUser && order.userId === currentUser.id;
    const canCancel = isOrderOwner && order.status !== 'delivered' && order.status !== 'cancelled';
    const canEditStatus = isAdmin && order.status !== 'delivered' && order.status !== 'cancelled';
    
    return `
        <div class="order-card" data-order-id="${order.id}">
            <div class="order-header">
                <div class="order-id">Đơn hàng #${order.id}</div>
                <div class="order-status ${statusClass}">${statusTextValue}</div>
            </div>
            <div class="order-items">
                ${order.items.map(item => {
                    const product = item.product;
                    const imageHtml = product ? createProductImageHtml(product, 'order-item-image-fallback', 'fas fa-coffee') : '';
                    return `
                    <div class="order-item-detail">
                        <div class="order-item-image">
                            ${imageHtml}
                        </div>
                        <div class="order-item-info">
                            <span class="order-item-name">${product?.name || 'Sản phẩm không tồn tại'} x${item.quantity}</span>
                            <span class="order-item-price">${formatPrice((product?.price || 0) * item.quantity)} VNĐ</span>
                        </div>
                    </div>
                `;
                }).join('')}
            </div>
            <div class="order-total-amount">
                Tổng cộng: ${formatPrice(order.totalAmount)} VNĐ
            </div>
            <div style="margin-top: 1rem; color: #666; font-size: 0.9rem;">
                Ngày đặt: ${new Date(order.createdAt).toLocaleDateString('vi-VN')}
            </div>
            ${canEditStatus ? `
            <div class="order-status-edit">
                <label for="status-select-${order.id}">
                    <i class="fas fa-edit"></i> Chỉnh sửa trạng thái:
                </label>
                <div class="status-edit-controls">
                    <select id="status-select-${order.id}" class="status-select" data-order-id="${order.id}">
                        <option value="pending" ${order.status === 'pending' ? 'selected' : ''}>Đang chờ (0)</option>
                        <option value="confirmed" ${['confirmed', 'preparing', 'ready'].includes(order.status) ? 'selected' : ''}>Đã xử lý (1)</option>
                        <option value="delivered" ${order.status === 'delivered' ? 'selected' : ''}>Đã hoàn tất (2)</option>
                        <option value="cancelled" ${order.status === 'cancelled' ? 'selected' : ''}>Đã hủy (3)</option>
                    </select>
                    <button class="btn btn-primary btn-sm" onclick="updateOrderStatus(${order.id})">
                        <i class="fas fa-save"></i> Cập nhật
                    </button>
                </div>
            </div>
            ` : ''}
            ${canCancel ? `
            <div class="order-actions" style="margin-top: 1rem; padding-top: 1rem; border-top: 1px solid #eee;">
                <button class="btn btn-outline btn-sm" onclick="cancelOrder(${order.id})">
                    <i class="fas fa-times-circle"></i> Hủy đơn hàng
                </button>
            </div>
            ` : ''}
        </div>
    `;
}

