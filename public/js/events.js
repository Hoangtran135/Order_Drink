function setupEventListeners() {
    const mobileMenuToggle = document.getElementById('mobile-menu-toggle');
    const nav = document.getElementById('nav');
    
    if (mobileMenuToggle && nav) {
        mobileMenuToggle.addEventListener('click', () => {
            nav.classList.toggle('active');
            const icon = mobileMenuToggle.querySelector('i');
            if (nav.classList.contains('active')) {
                icon.className = 'fas fa-times';
            } else {
                icon.className = 'fas fa-bars';
            }
        });
        
        document.querySelectorAll('.nav-link').forEach(link => {
            link.addEventListener('click', () => {
                nav.classList.remove('active');
                const icon = mobileMenuToggle.querySelector('i');
                icon.className = 'fas fa-bars';
            });
        });
        
        document.addEventListener('click', (e) => {
            if (!nav.contains(e.target) && !mobileMenuToggle.contains(e.target)) {
                nav.classList.remove('active');
                const icon = mobileMenuToggle.querySelector('i');
                icon.className = 'fas fa-bars';
            }
        });
    }

    document.querySelectorAll('.nav-link').forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const page = link.dataset.page;
            if (page) {
                navigateToPage(page);
            }
        });
    });
    
    document.querySelectorAll('.dropdown-item').forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            const page = item.dataset.page;
            if (page) {
                navigateToPage(page);
            }
        });
    });

    document.querySelectorAll('[data-page="login"]').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            if (btn.id === 'login-btn') {
                showModal('login-modal');
            } else {
                navigateToPage('login');
            }
        });
    });

    document.querySelectorAll('[data-page="register"]').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            if (btn.id === 'register-btn') {
                showModal('register-modal');
            } else {
                navigateToPage('register');
            }
        });
    });

    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', (e) => {
            e.preventDefault();
            logout();
        });
    }

    document.querySelectorAll('.close').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const modal = e.target.closest('.modal');
            if (modal) {
                hideModal(modal.id);
            }
        });
    });

    document.querySelectorAll('.modal').forEach(modal => {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                hideModal(modal.id);
            }
        });
    });

    const loginForm = document.getElementById('login-form');
    if (loginForm) {
        loginForm.addEventListener('submit', handleLogin);
    }
    
    const registerForm = document.getElementById('register-form');
    if (registerForm) {
        registerForm.addEventListener('submit', handleRegister);
    }
    
    const loginPageForm = document.getElementById('login-page-form');
    if (loginPageForm) {
        loginPageForm.addEventListener('submit', handleLoginPage);
    }
    
    const registerPageForm = document.getElementById('register-page-form');
    if (registerPageForm) {
        registerPageForm.addEventListener('submit', handleRegisterPage);
    }
    
    const checkoutForm = document.getElementById('checkout-form');
    if (checkoutForm) {
        checkoutForm.addEventListener('submit', handleCheckout);
    }

    const switchToRegister = document.getElementById('switch-to-register');
    if (switchToRegister) {
        switchToRegister.addEventListener('click', (e) => {
            e.preventDefault();
            hideModal('login-modal');
            showModal('register-modal');
        });
    }

    const switchToLogin = document.getElementById('switch-to-login');
    if (switchToLogin) {
        switchToLogin.addEventListener('click', (e) => {
            e.preventDefault();
            hideModal('register-modal');
            showModal('login-modal');
        });
    }

    const searchBtn = document.getElementById('search-btn');
    if (searchBtn) {
        searchBtn.addEventListener('click', handleSearch);
    }
    
    const searchInput = document.getElementById('search-input');
    if (searchInput) {
        searchInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                handleSearch();
            }
        });

        searchInput.addEventListener('input', (e) => {
            const query = e.target.value.trim();
            if (query.length > 2) {
                searchProducts(query);
            } else if (query.length === 0) {
                loadProductsPage();
            }
        });
    }

    const backToProducts = document.getElementById('back-to-products');
    if (backToProducts) {
        backToProducts.addEventListener('click', (e) => {
            e.preventDefault();
            navigateToPage('products');
        });
    }

    document.querySelectorAll('.dropdown-menu a[data-page]').forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const page = link.dataset.page;
            if (page) {
                navigateToPage(page);
            }
        });
    });

    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            const category = e.target.dataset.category;
            if (category) {
                filterProducts(category);
                
                document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
                e.target.classList.add('active');
            }
        });
    });

    document.querySelectorAll('.hero button[data-page]').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            const page = btn.dataset.page;
            if (page) {
                navigateToPage(page);
            }
        });
    });

    setupFormValidation();
}

document.addEventListener('click', (e) => {
    if (e.target.id === 'checkout-btn' || e.target.closest('#checkout-btn')) {
        e.preventDefault();
        const btn = e.target.closest('#checkout-btn') || e.target;
        if (!currentUser) {
            showNotification('Vui lòng đăng nhập để thanh toán', 'error');
            showModal('login-modal');
            return;
        }
        
        if (cart.length === 0) {
            showNotification('Giỏ hàng trống', 'error');
            return;
        }
        
        loadCheckoutPage();
        navigateToPage('checkout');
    }
    
    if (e.target.classList.contains('btn-add-cart') || e.target.closest('.btn-add-cart')) {
        e.preventDefault();
        e.stopPropagation();
        const btn = e.target.closest('.btn-add-cart') || e.target;
        const productId = parseInt(btn.dataset.productId);
        if (productId && !isNaN(productId)) {
            addToCart(productId);
        }
    }
    
    if (e.target.classList.contains('btn-add-favorite') || e.target.closest('.btn-add-favorite')) {
        e.preventDefault();
        e.stopPropagation();
        const btn = e.target.closest('.btn-add-favorite') || e.target;
        const productId = parseInt(btn.dataset.productId);
        if (productId && !isNaN(productId)) {
            addToFavorites(productId);
        }
    }
    
    if (e.target.classList.contains('btn-remove-favorite') || e.target.closest('.btn-remove-favorite')) {
        e.preventDefault();
        e.stopPropagation();
        const btn = e.target.closest('.btn-remove-favorite') || e.target;
        const productId = parseInt(btn.dataset.productId);
        if (productId && !isNaN(productId)) {
            removeFromFavorites(productId);
        }
    }
    
    if (e.target.closest('.product-card')) {
        const productCard = e.target.closest('.product-card');
        if (!e.target.closest('button') && !e.target.closest('.favorite-btn')) {
            const productId = parseInt(productCard.dataset.productId);
            if (productId && !isNaN(productId)) {
                viewProductDetails(productId);
            }
        }
    }
    
    if (e.target.matches('[data-page]') && !e.target.closest('.dropdown-menu')) {
        const page = e.target.dataset.page;
        if (page && !e.defaultPrevented) {
            e.preventDefault();
            navigateToPage(page);
        }
    }
    
    if (e.target.classList.contains('terms-link') || e.target.closest('.terms-link')) {
        e.preventDefault();
        showNotification('Điều khoản sử dụng đang được cập nhật', 'info');
    }
    
    if (e.target.textContent && e.target.textContent.includes('Quay lại trang chủ')) {
        e.preventDefault();
        navigateToPage('home');
    }
});

