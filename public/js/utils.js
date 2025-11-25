function formatPrice(price) {
    return new Intl.NumberFormat('vi-VN').format(price);
}

function createProductImageHtml(product, fallbackClass = 'product-image-fallback', fallbackIcon = 'fas fa-coffee') {
    if (!product) return '';
    
    let imageUrl = product.image || '';
    const altText = product.name || 'Sản phẩm';
    
    // Đảm bảo đường dẫn ảnh đầy đủ và hợp lệ
    if (imageUrl) {
        // Loại bỏ khoảng trắng
        imageUrl = imageUrl.trim();
        
        // Nếu không bắt đầu bằng /images/, thêm vào
        if (imageUrl && !imageUrl.startsWith('/images/') && !imageUrl.startsWith('http')) {
            // Nếu chỉ có tên file, thêm /images/
            if (!imageUrl.includes('/')) {
                imageUrl = `/images/${imageUrl}`;
            } else if (imageUrl.startsWith('images/')) {
                imageUrl = `/${imageUrl}`;
            }
        }
        
        // Tạo HTML với error handling tốt hơn
        return `
            <img src="${imageUrl}" alt="${altText}" 
                 onerror="this.onerror=null; this.style.display='none'; const fallback = this.nextElementSibling; if(fallback) fallback.style.display='flex';"
                 loading="lazy"
                 style="width: 100%; height: 100%; object-fit: cover;">
            <div class="${fallbackClass}" style="display: none;">
                <i class="${fallbackIcon}"></i>
            </div>
        `;
    } else {
        // Không có ảnh, hiển thị fallback ngay
        return `
            <div class="${fallbackClass}">
                <i class="${fallbackIcon}"></i>
            </div>
        `;
    }
}

function getTimeAgo(date) {
    const now = new Date();
    const diff = now - new Date(date);
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);
    
    if (minutes < 1) return 'Vừa xong';
    if (minutes < 60) return `${minutes} phút trước`;
    if (hours < 24) return `${hours} giờ trước`;
    return `${days} ngày trước`;
}

function getNotificationIcon(type) {
    const icons = {
        'info': 'info-circle',
        'success': 'check-circle',
        'warning': 'exclamation-triangle',
        'error': 'times-circle'
    };
    return icons[type] || 'bell';
}

function getStatusText(status) {
    const statusText = {
        pending: 'Đang chờ',
        confirmed: 'Đã xử lý',
        preparing: 'Đã xử lý',
        ready: 'Đã xử lý',
        delivered: 'Đã hoàn tất',
        cancelled: 'Đã hủy'
    };
    return statusText[status] || status;
}

function debugAppState() {
    console.log('Current page:', currentPage);
    console.log('Products count:', products.length);
    console.log('Cart count:', cart.length);
    console.log('Current user:', currentUser);
    console.log('Available pages:', Object.keys(pages));
}

function checkDOMElements() {
    const featuredContainer = document.getElementById('featured-products');
    const productsContainer = document.getElementById('products-grid');
    
    console.log('DOM Elements Check:');
    console.log('Featured products container:', !!featuredContainer);
    console.log('Products grid container:', !!productsContainer);
    
    if (featuredContainer) {
        console.log('Featured container children:', featuredContainer.children.length);
    }
    
    if (productsContainer) {
        console.log('Products container children:', productsContainer.children.length);
    }
}

