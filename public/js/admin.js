async function loadAdminPage() {
    const container = document.getElementById('admin-dashboard');
    if (!container) {
        console.error('Admin dashboard container not found');
        return;
    }
    
    // Role: 1 = admin, 0 = user
    if (!currentUser || currentUser.role !== 1) {
        container.innerHTML = '<p>Bạn không có quyền truy cập trang quản trị</p>';
        return;
    }
    
    console.log('Loading admin page for user:', currentUser.username);
    
    container.innerHTML = `
        <div class="admin-stats">
            <div class="stat-card">
                <h3>Tổng đơn hàng</h3>
                <div class="stat-value" id="total-orders">Đang tải...</div>
            </div>
            <div class="stat-card">
                <h3>Tổng doanh thu</h3>
                <div class="stat-value" id="total-revenue">Đang tải...</div>
            </div>
            <div class="stat-card">
                <h3>Tổng người dùng</h3>
                <div class="stat-value" id="total-users">Đang tải...</div>
            </div>
            <div class="stat-card">
                <h3>Tổng sản phẩm</h3>
                <div class="stat-value" id="total-products">Đang tải...</div>
            </div>
        </div>
        <div class="admin-actions">
            <button class="btn btn-primary" onclick="loadAdminOrders()">Quản lý đơn hàng</button>
            <button class="btn btn-primary" onclick="loadAdminProducts()">Quản lý sản phẩm</button>
            <button class="btn btn-primary" onclick="loadAdminUsers()">Quản lý người dùng</button>
        </div>
    `;
    
    await loadAdminStats();
}

async function loadAdminStats() {
    const totalOrdersEl = document.getElementById('total-orders');
    const totalRevenueEl = document.getElementById('total-revenue');
    const totalUsersEl = document.getElementById('total-users');
    const totalProductsEl = document.getElementById('total-products');
    
    if (totalOrdersEl) totalOrdersEl.textContent = '...';
    if (totalRevenueEl) totalRevenueEl.textContent = '...';
    if (totalUsersEl) totalUsersEl.textContent = '...';
    if (totalProductsEl) totalProductsEl.textContent = '...';
    
    try {
        console.log('Loading admin stats...');
        const stats = await apiCall('/admin/analytics');
        console.log('Admin stats received:', stats);
        
        if (!stats || typeof stats !== 'object') {
            throw new Error('Invalid stats data received');
        }
        
        if (totalOrdersEl) {
            totalOrdersEl.textContent = stats.totalOrders !== undefined ? stats.totalOrders : 0;
        }
        if (totalRevenueEl) {
            totalRevenueEl.textContent = formatPrice(stats.totalRevenue !== undefined ? stats.totalRevenue : 0);
        }
        if (totalUsersEl) {
            totalUsersEl.textContent = stats.totalUsers !== undefined ? stats.totalUsers : 0;
        }
        if (totalProductsEl) {
            totalProductsEl.textContent = stats.totalProducts !== undefined ? stats.totalProducts : 0;
        }
        
        console.log('Admin stats updated successfully');
    } catch (error) {
        console.error('Error loading admin stats:', error);
        console.error('Error details:', {
            message: error.message,
            stack: error.stack,
            name: error.name
        });
        
        const errorMessage = error.message || 'Lỗi tải thống kê';
        
        if (!errorMessage.includes('401') && !errorMessage.includes('403')) {
            showNotification(errorMessage, 'error');
        }
        
        if (totalOrdersEl) totalOrdersEl.textContent = '0';
        if (totalRevenueEl) totalRevenueEl.textContent = formatPrice(0);
        if (totalUsersEl) totalUsersEl.textContent = '0';
        if (totalProductsEl) totalProductsEl.textContent = '0';
    }
}

async function loadAdminOrders() {
    const container = document.getElementById('admin-dashboard');
    if (!container) return;
    
    if (!currentUser || currentUser.role !== 1) {
        showNotification('Bạn không có quyền truy cập', 'error');
        return;
    }
    
    try {
        showLoading();
        const response = await apiCall('/admin/orders');
        const adminOrders = response.orders || [];
        const pagination = response.pagination || {};
        
        container.innerHTML = `
            <div class="admin-header">
                <h2>Quản lý đơn hàng</h2>
                <button class="btn btn-secondary" onclick="loadAdminPage()">
                    <i class="fas fa-arrow-left"></i> Quay lại Dashboard
                </button>
            </div>
            <div class="admin-filters">
                <select id="order-status-filter" class="form-control">
                    <option value="">Tất cả trạng thái</option>
                    <option value="pending">Đang chờ</option>
                    <option value="confirmed">Đã xử lý</option>
                    <option value="delivered">Đã hoàn tất</option>
                    <option value="cancelled">Đã hủy</option>
                </select>
                <button class="btn btn-primary" onclick="filterAdminOrders()">
                    <i class="fas fa-filter"></i> Lọc
                </button>
            </div>
            <div class="admin-orders-list" id="admin-orders-list">
                ${adminOrders.length === 0 ? '<p>Không có đơn hàng nào</p>' : ''}
            </div>
            ${pagination.totalPages > 1 ? `
                <div class="pagination">
                    <button class="btn btn-outline" onclick="loadAdminOrdersPage(${pagination.currentPage - 1})" ${pagination.currentPage === 1 ? 'disabled' : ''}>
                        <i class="fas fa-chevron-left"></i> Trước
                    </button>
                    <span>Trang ${pagination.currentPage} / ${pagination.totalPages}</span>
                    <button class="btn btn-outline" onclick="loadAdminOrdersPage(${pagination.currentPage + 1})" ${pagination.currentPage === pagination.totalPages ? 'disabled' : ''}>
                        Sau <i class="fas fa-chevron-right"></i>
                    </button>
                </div>
            ` : ''}
        `;
        
        const ordersList = document.getElementById('admin-orders-list');
        if (ordersList && adminOrders.length > 0) {
            ordersList.innerHTML = adminOrders.map(order => createAdminOrderCard(order)).join('');
            
            ordersList.querySelectorAll('.status-select').forEach(select => {
                select.addEventListener('change', async function() {
                    try {
                        const orderId = parseInt(this.dataset.orderId);
                        const newStatus = this.value;
                        if (orderId && !isNaN(orderId)) {
                            await updateOrderStatus(orderId);
                        }
                    } catch (error) {
                        console.error('Error updating order status:', error);
                        showNotification('Lỗi cập nhật trạng thái đơn hàng', 'error');
                    }
                });
            });
        }
    } catch (error) {
        console.error('Error loading admin orders:', error);
        showNotification('Lỗi tải danh sách đơn hàng', 'error');
    } finally {
        hideLoading();
    }
}

async function loadCategoriesIntoSelect(selectElement) {
    if (!selectElement) return;
    
    try {
        const categories = await apiCall('/products/categories');
        selectElement.innerHTML = '';
        
        if (categories && categories.length > 0) {
            categories.forEach(category => {
                const option = document.createElement('option');
                option.value = category.title;
                option.textContent = category.title;
                selectElement.appendChild(option);
            });
        } else {
            selectElement.innerHTML = '<option value="">Không có danh mục</option>';
        }
    } catch (error) {
        console.error('Error loading categories:', error);
        selectElement.innerHTML = '<option value="">Lỗi tải danh mục</option>';
    }
}

async function loadAdminOrdersPage(page = 1, status = '') {
    const container = document.getElementById('admin-dashboard');
    if (!container) return;
    
    try {
        showLoading();
        const statusFilter = document.getElementById('order-status-filter');
        const filterStatus = status || (statusFilter ? statusFilter.value : '');
        const response = await apiCall(`/admin/orders?page=${page}&limit=20${filterStatus ? '&status=' + filterStatus : ''}`);
        const adminOrders = response.orders || [];
        const pagination = response.pagination || {};
        
        const ordersList = document.getElementById('admin-orders-list');
        if (ordersList) {
            ordersList.innerHTML = adminOrders.length === 0 
                ? '<p>Không có đơn hàng nào</p>' 
                : adminOrders.map(order => createAdminOrderCard(order)).join('');
            
            ordersList.querySelectorAll('.status-select').forEach(select => {
                select.addEventListener('change', async function() {
                    try {
                        const orderId = parseInt(this.dataset.orderId);
                        const newStatus = this.value;
                        if (orderId && !isNaN(orderId)) {
                            await updateOrderStatus(orderId);
                        }
                    } catch (error) {
                        console.error('Error updating order status:', error);
                        showNotification('Lỗi cập nhật trạng thái đơn hàng', 'error');
                    }
                });
            });
        }
        
        const paginationEl = container.querySelector('.pagination');
        if (paginationEl && pagination.totalPages > 1) {
            paginationEl.innerHTML = `
                <button class="btn btn-outline" onclick="loadAdminOrdersPage(${page - 1}, '${filterStatus}')" ${page === 1 ? 'disabled' : ''}>
                    <i class="fas fa-chevron-left"></i> Trước
                </button>
                <span>Trang ${page} / ${pagination.totalPages}</span>
                <button class="btn btn-outline" onclick="loadAdminOrdersPage(${page + 1}, '${filterStatus}')" ${page === pagination.totalPages ? 'disabled' : ''}>
                    Sau <i class="fas fa-chevron-right"></i>
                </button>
            `;
        }
    } catch (error) {
        console.error('Error loading admin orders:', error);
        showNotification('Lỗi tải danh sách đơn hàng', 'error');
    } finally {
        hideLoading();
    }
}

async function loadCategoriesIntoSelect(selectElement) {
    if (!selectElement) return;
    
    try {
        const categories = await apiCall('/products/categories');
        selectElement.innerHTML = '';
        
        if (categories && categories.length > 0) {
            categories.forEach(category => {
                const option = document.createElement('option');
                option.value = category.title;
                option.textContent = category.title;
                selectElement.appendChild(option);
            });
        } else {
            selectElement.innerHTML = '<option value="">Không có danh mục</option>';
        }
    } catch (error) {
        console.error('Error loading categories:', error);
        selectElement.innerHTML = '<option value="">Lỗi tải danh mục</option>';
    }
}

async function filterAdminOrders() {
    try {
        const statusFilter = document.getElementById('order-status-filter');
        if (statusFilter) {
            await loadAdminOrdersPage(1, statusFilter.value);
        }
    } catch (error) {
        console.error('Error filtering orders:', error);
        showNotification('Lỗi lọc đơn hàng', 'error');
    }
}

function createAdminOrderCard(order) {
    const statusText = getStatusText(order.status);
    const statusClass = order.status;
    
    return `
        <div class="admin-order-card">
            <div class="order-header">
                <div class="order-id">Đơn hàng #${order.id}</div>
                <div class="order-status ${statusClass}">${statusText}</div>
            </div>
            <div class="order-info">
                <p><strong>Người dùng ID:</strong> ${order.userId}</p>
                <p><strong>Ngày đặt:</strong> ${new Date(order.createdAt).toLocaleDateString('vi-VN')}</p>
                <p><strong>Tổng tiền:</strong> ${formatPrice(order.totalAmount)} VNĐ</p>
            </div>
            <div class="order-items">
                ${order.items.map(item => {
                    const product = item.product;
                    return `
                        <div class="order-item-row">
                            <span>${product?.name || 'Sản phẩm không tồn tại'} x${item.quantity}</span>
                            <span>${formatPrice((product?.price || 0) * item.quantity)} VNĐ</span>
                        </div>
                    `;
                }).join('')}
            </div>
            <div class="order-actions">
                <label>Cập nhật trạng thái:</label>
                <select class="status-select" data-order-id="${order.id}" id="admin-status-select-${order.id}">
                    <option value="pending" ${order.status === 'pending' ? 'selected' : ''}>Đang chờ</option>
                    <option value="confirmed" ${['confirmed', 'preparing', 'ready'].includes(order.status) ? 'selected' : ''}>Đã xử lý</option>
                    <option value="delivered" ${order.status === 'delivered' ? 'selected' : ''}>Đã hoàn tất</option>
                    <option value="cancelled" ${order.status === 'cancelled' ? 'selected' : ''}>Đã hủy</option>
                </select>
            </div>
        </div>
    `;
}

async function loadAdminProducts() {
    const container = document.getElementById('admin-dashboard');
    if (!container) return;
    
    if (!currentUser || currentUser.role !== 1) {
        showNotification('Bạn không có quyền truy cập', 'error');
        return;
    }
    
    try {
        showLoading();
        const response = await apiCall('/admin/products');
        const adminProducts = response.products || [];
        const pagination = response.pagination || {};
        
        container.innerHTML = `
            <div class="admin-header">
                <h2>Quản lý sản phẩm</h2>
                <div>
                    <button class="btn btn-primary" onclick="showAddProductForm()">
                        <i class="fas fa-plus"></i> Thêm sản phẩm
                    </button>
                    <button class="btn btn-secondary" onclick="loadAdminPage()">
                        <i class="fas fa-arrow-left"></i> Quay lại Dashboard
                    </button>
                </div>
            </div>
            <div id="add-product-form" style="display: none; margin-bottom: 2rem;">
                <h3>Thêm sản phẩm mới</h3>
                <form id="new-product-form" onsubmit="handleAddProduct(event)">
                    <div class="form-group">
                        <label>Tên sản phẩm:</label>
                        <input type="text" name="name" required class="form-control">
                    </div>
                    <div class="form-group">
                        <label>Mô tả:</label>
                        <textarea name="description" required class="form-control"></textarea>
                    </div>
                    <div class="form-row">
                        <div class="form-group">
                            <label>Giá (VNĐ):</label>
                            <input type="number" name="price" required min="0" class="form-control">
                        </div>
                        <div class="form-group">
                            <label>Danh mục:</label>
                            <select name="category" id="add-product-category" required class="form-control">
                                <option value="">Đang tải...</option>
                            </select>
                        </div>
                    </div>
                    <div class="form-group">
                        <label>URL ảnh:</label>
                        <input type="text" name="image" class="form-control">
                    </div>
                    <div class="form-group">
                        <label>
                            <input type="checkbox" name="available" checked> Có sẵn
                        </label>
                    </div>
                    <div class="form-actions">
                        <button type="submit" class="btn btn-primary">Thêm sản phẩm</button>
                        <button type="button" class="btn btn-secondary" onclick="hideAddProductForm()">Hủy</button>
                    </div>
                </form>
            </div>
            <div class="admin-products-list" id="admin-products-list">
                ${adminProducts.length === 0 ? '<p>Không có sản phẩm nào</p>' : ''}
            </div>
            ${pagination.totalPages > 1 ? `
                <div class="pagination">
                    <button class="btn btn-outline" onclick="loadAdminProductsPage(${pagination.currentPage - 1})" ${pagination.currentPage === 1 ? 'disabled' : ''}>
                        <i class="fas fa-chevron-left"></i> Trước
                    </button>
                    <span>Trang ${pagination.currentPage} / ${pagination.totalPages}</span>
                    <button class="btn btn-outline" onclick="loadAdminProductsPage(${pagination.currentPage + 1})" ${pagination.currentPage === pagination.totalPages ? 'disabled' : ''}>
                        Sau <i class="fas fa-chevron-right"></i>
                    </button>
                </div>
            ` : ''}
        `;
        
        const productsList = document.getElementById('admin-products-list');
        if (productsList && adminProducts.length > 0) {
            productsList.innerHTML = adminProducts.map(product => createAdminProductCard(product)).join('');
        }
        
        const categorySelect = document.getElementById('add-product-category');
        if (categorySelect) {
            await loadCategoriesIntoSelect(categorySelect);
        }
    } catch (error) {
        console.error('Error loading admin products:', error);
        showNotification('Lỗi tải danh sách sản phẩm', 'error');
    } finally {
        hideLoading();
    }
}

async function loadCategoriesIntoSelect(selectElement) {
    if (!selectElement) return;
    
    try {
        const categories = await apiCall('/products/categories');
        selectElement.innerHTML = '';
        
        if (categories && categories.length > 0) {
            categories.forEach(category => {
                const option = document.createElement('option');
                option.value = category.title;
                option.textContent = category.title;
                selectElement.appendChild(option);
            });
        } else {
            selectElement.innerHTML = '<option value="">Không có danh mục</option>';
        }
    } catch (error) {
        console.error('Error loading categories:', error);
        selectElement.innerHTML = '<option value="">Lỗi tải danh mục</option>';
    }
}

async function loadAdminProductsPage(page = 1) {
    const container = document.getElementById('admin-dashboard');
    if (!container) return;
    
    try {
        showLoading();
        const response = await apiCall(`/admin/products?page=${page}&limit=20`);
        const adminProducts = response.products || [];
        const pagination = response.pagination || {};
        
        const productsList = document.getElementById('admin-products-list');
        if (productsList) {
            productsList.innerHTML = adminProducts.length === 0 
                ? '<p>Không có sản phẩm nào</p>' 
                : adminProducts.map(product => createAdminProductCard(product)).join('');
        }
        
        const paginationEl = container.querySelector('.pagination');
        if (paginationEl && pagination.totalPages > 1) {
            paginationEl.innerHTML = `
                <button class="btn btn-outline" onclick="loadAdminProductsPage(${page - 1})" ${page === 1 ? 'disabled' : ''}>
                    <i class="fas fa-chevron-left"></i> Trước
                </button>
                <span>Trang ${page} / ${pagination.totalPages}</span>
                <button class="btn btn-outline" onclick="loadAdminProductsPage(${page + 1})" ${page === pagination.totalPages ? 'disabled' : ''}>
                    Sau <i class="fas fa-chevron-right"></i>
                </button>
            `;
        }
    } catch (error) {
        console.error('Error loading admin products:', error);
        showNotification('Lỗi tải danh sách sản phẩm', 'error');
    } finally {
        hideLoading();
    }
}

async function loadCategoriesIntoSelect(selectElement) {
    if (!selectElement) return;
    
    try {
        const categories = await apiCall('/products/categories');
        selectElement.innerHTML = '';
        
        if (categories && categories.length > 0) {
            categories.forEach(category => {
                const option = document.createElement('option');
                option.value = category.title;
                option.textContent = category.title;
                selectElement.appendChild(option);
            });
        } else {
            selectElement.innerHTML = '<option value="">Không có danh mục</option>';
        }
    } catch (error) {
        console.error('Error loading categories:', error);
        selectElement.innerHTML = '<option value="">Lỗi tải danh mục</option>';
    }
}

function createAdminProductCard(product) {
    const imageHtml = createProductImageHtml(product, 'admin-product-image-fallback', 'fas fa-coffee');
    
    return `
        <div class="admin-product-card">
            <div class="product-image-small">
                ${imageHtml}
            </div>
            <div class="product-details">
                <h3>${product.name}</h3>
                <p>${product.description}</p>
                <div class="product-meta">
                    <span><strong>Giá:</strong> ${formatPrice(product.price)} VNĐ</span>
                    <span><strong>Danh mục:</strong> ${product.category || 'N/A'}</span>
                    <span><strong>Trạng thái:</strong> ${product.available ? 'Có sẵn' : 'Hết hàng'}</span>
                </div>
            </div>
            <div class="product-actions">
                <button class="btn btn-primary btn-sm" onclick="editProduct(${product.id})">
                    <i class="fas fa-edit"></i> Sửa
                </button>
                <button class="btn btn-danger btn-sm" onclick="deleteProduct(${product.id})">
                    <i class="fas fa-trash"></i> Xóa
                </button>
            </div>
        </div>
    `;
}

function showAddProductForm() {
    const form = document.getElementById('add-product-form');
    if (form) {
        form.style.display = 'block';
    }
}

function hideAddProductForm() {
    const form = document.getElementById('add-product-form');
    if (form) {
        form.style.display = 'none';
        const formElement = document.getElementById('new-product-form');
        if (formElement) {
            formElement.reset();
        }
    }
}

async function handleAddProduct(e) {
    e.preventDefault();
    
    const formData = new FormData(e.target);
    const productData = {
        name: formData.get('name'),
        description: formData.get('description'),
        price: parseFloat(formData.get('price')),
        image: formData.get('image') || '',
        category: formData.get('category'),
        available: formData.get('available') === 'on'
    };
    
    try {
        showLoading();
        await apiCall('/admin/products', {
            method: 'POST',
            body: JSON.stringify(productData)
        });
        
        showNotification('Thêm sản phẩm thành công!', 'success');
        hideAddProductForm();
        await loadProducts();
        await loadAdminProducts();
    } catch (error) {
        console.error('Error adding product:', error);
        showNotification(error.message || 'Lỗi thêm sản phẩm', 'error');
    } finally {
        hideLoading();
    }
}

async function loadCategoriesIntoSelect(selectElement) {
    if (!selectElement) return;
    
    try {
        const categories = await apiCall('/products/categories');
        selectElement.innerHTML = '';
        
        if (categories && categories.length > 0) {
            categories.forEach(category => {
                const option = document.createElement('option');
                option.value = category.title;
                option.textContent = category.title;
                selectElement.appendChild(option);
            });
        } else {
            selectElement.innerHTML = '<option value="">Không có danh mục</option>';
        }
    } catch (error) {
        console.error('Error loading categories:', error);
        selectElement.innerHTML = '<option value="">Lỗi tải danh mục</option>';
    }
}

async function editProduct(productId) {
    const product = products.find(p => p.id === productId);
    if (!product) {
        showNotification('Không tìm thấy sản phẩm', 'error');
        return;
    }
    
    const newName = prompt('Tên sản phẩm:', product.name);
    if (!newName) return;
    
    const newDescription = prompt('Mô tả:', product.description);
    if (newDescription === null) return;
    
    const newPrice = prompt('Giá (VNĐ):', product.price);
    if (!newPrice) return;
    
    const categories = await apiCall('/products/categories').catch(() => []);
    const categoryNames = categories.map(c => c.title).join('/');
    const newCategory = prompt(`Danh mục (${categoryNames}):`, product.category || '');
    if (!newCategory) return;
    
    const newImage = prompt('URL ảnh:', product.image || '');
    if (newImage === null) return;
    
    const available = confirm('Sản phẩm có sẵn?');
    
    try {
        showLoading();
        await apiCall(`/admin/products/${productId}`, {
            method: 'PUT',
            body: JSON.stringify({
                name: newName,
                description: newDescription,
                price: parseFloat(newPrice),
                image: newImage,
                category: newCategory,
                available: available
            })
        });
        
        showNotification('Cập nhật sản phẩm thành công!', 'success');
        await loadProducts();
        await loadAdminProducts();
    } catch (error) {
        console.error('Error updating product:', error);
        showNotification(error.message || 'Lỗi cập nhật sản phẩm', 'error');
    } finally {
        hideLoading();
    }
}

async function loadCategoriesIntoSelect(selectElement) {
    if (!selectElement) return;
    
    try {
        const categories = await apiCall('/products/categories');
        selectElement.innerHTML = '';
        
        if (categories && categories.length > 0) {
            categories.forEach(category => {
                const option = document.createElement('option');
                option.value = category.title;
                option.textContent = category.title;
                selectElement.appendChild(option);
            });
        } else {
            selectElement.innerHTML = '<option value="">Không có danh mục</option>';
        }
    } catch (error) {
        console.error('Error loading categories:', error);
        selectElement.innerHTML = '<option value="">Lỗi tải danh mục</option>';
    }
}

async function deleteProduct(productId) {
    if (!confirm('Bạn có chắc chắn muốn xóa sản phẩm này?')) {
        return;
    }
    
    try {
        showLoading();
        await apiCall(`/admin/products/${productId}`, {
            method: 'DELETE'
        });
        
        showNotification('Xóa sản phẩm thành công!', 'success');
        await loadProducts();
        await loadAdminProducts();
    } catch (error) {
        console.error('Error deleting product:', error);
        showNotification(error.message || 'Lỗi xóa sản phẩm', 'error');
    } finally {
        hideLoading();
    }
}

async function loadCategoriesIntoSelect(selectElement) {
    if (!selectElement) return;
    
    try {
        const categories = await apiCall('/products/categories');
        selectElement.innerHTML = '';
        
        if (categories && categories.length > 0) {
            categories.forEach(category => {
                const option = document.createElement('option');
                option.value = category.title;
                option.textContent = category.title;
                selectElement.appendChild(option);
            });
        } else {
            selectElement.innerHTML = '<option value="">Không có danh mục</option>';
        }
    } catch (error) {
        console.error('Error loading categories:', error);
        selectElement.innerHTML = '<option value="">Lỗi tải danh mục</option>';
    }
}

async function loadAdminUsers() {
    const container = document.getElementById('admin-dashboard');
    if (!container) return;
    
    if (!currentUser || currentUser.role !== 1) {
        showNotification('Bạn không có quyền truy cập', 'error');
        return;
    }
    
    try {
        showLoading();
        const response = await apiCall('/admin/users');
        const adminUsers = response.users || [];
        const pagination = response.pagination || {};
        
        container.innerHTML = `
            <div class="admin-header">
                <h2>Quản lý người dùng</h2>
                <button class="btn btn-secondary" onclick="loadAdminPage()">
                    <i class="fas fa-arrow-left"></i> Quay lại Dashboard
                </button>
            </div>
            <div class="admin-users-list" id="admin-users-list">
                ${adminUsers.length === 0 ? '<p>Không có người dùng nào</p>' : ''}
            </div>
            ${pagination.totalPages > 1 ? `
                <div class="pagination">
                    <button class="btn btn-outline" onclick="loadAdminUsersPage(${pagination.currentPage - 1})" ${pagination.currentPage === 1 ? 'disabled' : ''}>
                        <i class="fas fa-chevron-left"></i> Trước
                    </button>
                    <span>Trang ${pagination.currentPage} / ${pagination.totalPages}</span>
                    <button class="btn btn-outline" onclick="loadAdminUsersPage(${pagination.currentPage + 1})" ${pagination.currentPage === pagination.totalPages ? 'disabled' : ''}>
                        Sau <i class="fas fa-chevron-right"></i>
                    </button>
                </div>
            ` : ''}
        `;
        
        const usersList = document.getElementById('admin-users-list');
        if (usersList && adminUsers.length > 0) {
            usersList.innerHTML = adminUsers.map(user => createAdminUserCard(user)).join('');
        }
    } catch (error) {
        console.error('Error loading admin users:', error);
        showNotification('Lỗi tải danh sách người dùng', 'error');
    } finally {
        hideLoading();
    }
}

async function loadCategoriesIntoSelect(selectElement) {
    if (!selectElement) return;
    
    try {
        const categories = await apiCall('/products/categories');
        selectElement.innerHTML = '';
        
        if (categories && categories.length > 0) {
            categories.forEach(category => {
                const option = document.createElement('option');
                option.value = category.title;
                option.textContent = category.title;
                selectElement.appendChild(option);
            });
        } else {
            selectElement.innerHTML = '<option value="">Không có danh mục</option>';
        }
    } catch (error) {
        console.error('Error loading categories:', error);
        selectElement.innerHTML = '<option value="">Lỗi tải danh mục</option>';
    }
}

async function loadAdminUsersPage(page = 1) {
    const container = document.getElementById('admin-dashboard');
    if (!container) return;
    
    try {
        showLoading();
        const response = await apiCall(`/admin/users?page=${page}&limit=20`);
        const adminUsers = response.users || [];
        const pagination = response.pagination || {};
        
        const usersList = document.getElementById('admin-users-list');
        if (usersList) {
            usersList.innerHTML = adminUsers.length === 0 
                ? '<p>Không có người dùng nào</p>' 
                : adminUsers.map(user => createAdminUserCard(user)).join('');
        }
        
        const paginationEl = container.querySelector('.pagination');
        if (paginationEl && pagination.totalPages > 1) {
            paginationEl.innerHTML = `
                <button class="btn btn-outline" onclick="loadAdminUsersPage(${page - 1})" ${page === 1 ? 'disabled' : ''}>
                    <i class="fas fa-chevron-left"></i> Trước
                </button>
                <span>Trang ${page} / ${pagination.totalPages}</span>
                <button class="btn btn-outline" onclick="loadAdminUsersPage(${page + 1})" ${page === pagination.totalPages ? 'disabled' : ''}>
                    Sau <i class="fas fa-chevron-right"></i>
                </button>
            `;
        }
    } catch (error) {
        console.error('Error loading admin users:', error);
        showNotification('Lỗi tải danh sách người dùng', 'error');
    } finally {
        hideLoading();
    }
}

async function loadCategoriesIntoSelect(selectElement) {
    if (!selectElement) return;
    
    try {
        const categories = await apiCall('/products/categories');
        selectElement.innerHTML = '';
        
        if (categories && categories.length > 0) {
            categories.forEach(category => {
                const option = document.createElement('option');
                option.value = category.title;
                option.textContent = category.title;
                selectElement.appendChild(option);
            });
        } else {
            selectElement.innerHTML = '<option value="">Không có danh mục</option>';
        }
    } catch (error) {
        console.error('Error loading categories:', error);
        selectElement.innerHTML = '<option value="">Lỗi tải danh mục</option>';
    }
}

function createAdminUserCard(user) {
    return `
        <div class="admin-user-card">
            <div class="user-info">
                <div class="user-avatar">
                    <i class="fas fa-user-circle"></i>
                </div>
                <div class="user-details">
                    <h3>${user.fullName || user.username}</h3>
                    <p><strong>Username:</strong> ${user.username}</p>
                    <p><strong>Email:</strong> ${user.email || 'N/A'}</p>
                    <p><strong>Phone:</strong> ${user.phone || 'N/A'}</p>
                    <p><strong>ID:</strong> ${user.id}</p>
                </div>
            </div>
            <div class="user-actions">
                <button class="btn btn-primary btn-sm" onclick="viewUserDetails(${user.id})">
                    <i class="fas fa-eye"></i> Xem chi tiết
                </button>
            </div>
        </div>
    `;
}

async function viewUserDetails(userId) {
    try {
        showLoading();
        const response = await apiCall(`/admin/users/${userId}`);
        const user = response.user;
        const userOrders = response.orders || [];
        const totalSpent = response.totalSpent || 0;
        
        const modal = document.createElement('div');
        modal.className = 'modal';
        modal.style.display = 'block';
        modal.innerHTML = `
            <div class="modal-content" style="max-width: 600px;">
                <span class="close" onclick="this.closest('.modal').remove()">&times;</span>
                <h2>Chi tiết người dùng</h2>
                <div class="user-detail-info">
                    <p><strong>Họ tên:</strong> ${user.fullName || 'N/A'}</p>
                    <p><strong>Username:</strong> ${user.username}</p>
                    <p><strong>Email:</strong> ${user.email || 'N/A'}</p>
                    <p><strong>Phone:</strong> ${user.phone || 'N/A'}</p>
                    <p><strong>Địa chỉ:</strong> ${user.address || 'N/A'}</p>
                    <p><strong>Tổng đơn hàng:</strong> ${userOrders.length}</p>
                    <p><strong>Tổng chi tiêu:</strong> ${formatPrice(totalSpent)} VNĐ</p>
                </div>
                <div class="user-orders">
                    <h3>Đơn hàng của người dùng</h3>
                    ${userOrders.length === 0 
                        ? '<p>Chưa có đơn hàng nào</p>' 
                        : userOrders.map(order => `
                            <div class="user-order-item">
                                <span>Đơn #${order.id} - ${formatPrice(order.totalAmount)} VNĐ</span>
                                <span class="status ${order.status}">${getStatusText(order.status)}</span>
                            </div>
                        `).join('')}
                </div>
                <button class="btn btn-secondary" onclick="this.closest('.modal').remove()">Đóng</button>
            </div>
        `;
        
        document.body.appendChild(modal);
        
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.remove();
            }
        });
    } catch (error) {
        console.error('Error loading user details:', error);
        showNotification('Lỗi tải thông tin người dùng', 'error');
    } finally {
        hideLoading();
    }
}

async function loadCategoriesIntoSelect(selectElement) {
    if (!selectElement) return;
    
    try {
        const categories = await apiCall('/products/categories');
        selectElement.innerHTML = '';
        
        if (categories && categories.length > 0) {
            categories.forEach(category => {
                const option = document.createElement('option');
                option.value = category.title;
                option.textContent = category.title;
                selectElement.appendChild(option);
            });
        } else {
            selectElement.innerHTML = '<option value="">Không có danh mục</option>';
        }
    } catch (error) {
        console.error('Error loading categories:', error);
        selectElement.innerHTML = '<option value="">Lỗi tải danh mục</option>';
    }
}

