async function initializeApp() {
    showLoading();
    try {
        console.log('Initializing app...');
        
        const pageElements = initializePages();
        Object.assign(pages, pageElements);
        
        await checkAuthStatus();
        await loadProducts();
        await loadCart();
        await loadOrders();
        await loadFavorites();
        await loadNotifications();
        
        if (currentPage === 'home') {
            setTimeout(async () => {
                await loadFeaturedProducts();
            }, 100);
        }
        
        console.log('App initialized successfully');
        debugAppState();
        
        fixButtonIssues();
    } catch (error) {
        console.error('Error initializing app:', error);
        showNotification('Lỗi khởi tạo ứng dụng', 'error');
    } finally {
        hideLoading();
    }
}

function fixButtonIssues() {
    console.log('Fixing button issues...');
    
    document.querySelectorAll('[data-page]').forEach(element => {
        element.removeEventListener('click', handleNavigationClick);
        element.addEventListener('click', handleNavigationClick);
    });
    
    const editProfileBtn = document.querySelector('button[onclick="editProfile()"]');
    if (editProfileBtn) {
        editProfileBtn.removeEventListener('click', editProfile);
        editProfileBtn.addEventListener('click', editProfile);
    }
    
    const changePasswordBtn = document.querySelector('button[onclick="changePassword()"]');
    if (changePasswordBtn) {
        changePasswordBtn.removeEventListener('click', changePassword);
        changePasswordBtn.addEventListener('click', changePassword);
    }
    
    const cancelEditBtn = document.querySelector('button[onclick="cancelEditProfile()"]');
    if (cancelEditBtn) {
        cancelEditBtn.removeEventListener('click', cancelEditProfile);
        cancelEditBtn.addEventListener('click', cancelEditProfile);
    }
    
    const cancelPasswordBtn = document.querySelector('button[onclick="cancelChangePassword()"]');
    if (cancelPasswordBtn) {
        cancelPasswordBtn.removeEventListener('click', cancelChangePassword);
        cancelPasswordBtn.addEventListener('click', cancelChangePassword);
    }
    
    console.log('Button issues fixed');
}

document.addEventListener('DOMContentLoaded', () => {
    initializeApp();
    setupEventListeners();
});
