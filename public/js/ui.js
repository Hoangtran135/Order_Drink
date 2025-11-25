function showModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.style.display = 'block';
    }
}

function hideModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.style.display = 'none';
    }
}

function showLoading() {
    document.getElementById('loading').style.display = 'flex';
}

function hideLoading() {
    document.getElementById('loading').style.display = 'none';
}

function showNotification(message, type = 'info') {
    const notification = document.getElementById('notification');
    notification.textContent = message;
    notification.className = `notification ${type} show`;
    
    setTimeout(() => {
        notification.classList.remove('show');
    }, 3000);
}

function showPageLoading() {
    const loadingOverlay = document.getElementById('page-loading');
    if (loadingOverlay) {
        loadingOverlay.classList.remove('hide');
        loadingOverlay.classList.add('show');
        loadingOverlay.style.display = 'flex';
        console.log('Page loading shown');
    } else {
        console.error('Page loading overlay not found');
    }
}

function hidePageLoading() {
    const loadingOverlay = document.getElementById('page-loading');
    if (loadingOverlay) {
        loadingOverlay.classList.remove('show');
        loadingOverlay.classList.add('hide');
        
        setTimeout(() => {
            loadingOverlay.style.display = 'none';
        }, 300);
        
        console.log('Page loading hidden');
    } else {
        console.error('Page loading overlay not found');
    }
}

function updateAuthUI(isAuthenticated) {
    const authButtons = document.getElementById('auth-buttons');
    const userInfo = document.getElementById('user-info');
    const profileLink = document.getElementById('profile-link');
    const ordersLink = document.getElementById('orders-link');
    const favoritesLink = document.getElementById('favorites-link');
    const notificationsLink = document.getElementById('notifications-link');
    const adminLink = document.getElementById('admin-link');
    
    if (isAuthenticated) {
        authButtons.style.display = 'none';
        userInfo.style.display = 'flex';
        if (profileLink) profileLink.style.display = 'block';
        ordersLink.style.display = 'block';
        favoritesLink.style.display = 'block';
        notificationsLink.style.display = 'block';
        
        if (currentUser && currentUser.role === 1) {
            adminLink.style.display = 'block';
        }
        
        document.getElementById('user-display-name').textContent = currentUser.fullName;
    } else {
        authButtons.style.display = 'flex';
        userInfo.style.display = 'none';
        if (profileLink) profileLink.style.display = 'none';
        ordersLink.style.display = 'none';
        favoritesLink.style.display = 'none';
        notificationsLink.style.display = 'none';
        adminLink.style.display = 'none';
    }
}

function updateCartCount() {
    const count = cart.reduce((sum, item) => sum + item.quantity, 0);
    document.querySelector('.cart-count').textContent = count;
}

function updateNotificationCount(count) {
    const countElement = document.querySelector('.notification-count');
    if (countElement) {
        countElement.textContent = count;
        countElement.style.display = count > 0 ? 'inline' : 'none';
    }
}

