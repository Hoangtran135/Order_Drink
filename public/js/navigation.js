function navigateToPage(pageName) {
    console.log('Navigating to page:', pageName, 'Current page:', currentPage);
    
    // Ẩn thông báo khi chuyển trang
    hideNotification();
    
    if (currentPage === pageName) {
        console.log('Already on page:', pageName);
        return;
    }
    
    if (!pages[pageName]) {
        console.error('Page not found:', pageName, 'Available pages:', Object.keys(pages));
        showNotification(`Trang ${pageName} không tồn tại`, 'error');
        return;
    }
    
    showPageLoading();
    
    const currentPageElement = pages[currentPage];
    if (currentPageElement) {
        currentPageElement.classList.add('page-exit');
    }
    
    setTimeout(() => {
        try {
            Object.values(pages).forEach(page => {
                if (page) {
                    page.classList.remove('active', 'page-enter', 'page-exit');
                    page.style.display = 'none';
                }
            });

            if (pages[pageName]) {
                pages[pageName].style.display = 'block';
                pages[pageName].classList.add('active');
                currentPage = pageName;
                
                updateNavigationActiveState(pageName);
                
                loadPageContent(pageName);
                
                setTimeout(() => {
                    pages[pageName].classList.add('page-enter');
                }, 50);
                
                console.log('Successfully navigated to:', pageName);
            } else {
                console.error('Page element not found:', pageName);
                showNotification(`Lỗi chuyển đến trang ${pageName}`, 'error');
            }
        } catch (error) {
            console.error('Error during navigation:', error);
            showNotification('Lỗi chuyển trang', 'error');
        } finally {
            hidePageLoading();
        }
    }, 200);
}

function updateNavigationActiveState(pageName) {
    try {
        document.querySelectorAll('.nav-link').forEach(link => {
            link.classList.remove('active');
        });
        
        const activeLink = document.querySelector(`[data-page="${pageName}"]`);
        if (activeLink) {
            activeLink.classList.add('active');
            console.log('Updated active nav link for:', pageName);
        } else {
            console.warn('No nav link found for page:', pageName);
        }
    } catch (error) {
        console.error('Error updating navigation state:', error);
    }
}

async function loadPageContent(pageName) {
    console.log('Loading page content for:', pageName);
    
    try {
        switch (pageName) {
            case 'home':
                console.log('Loading home page content...');
                await loadFeaturedProducts();
                break;
            case 'products':
                console.log('Loading products page content...');
                await loadProductsPage();
                break;
            case 'cart':
                console.log('Loading cart page content...');
                await loadCartPage();
                break;
            case 'orders':
                console.log('Loading orders page content...');
                await loadOrdersPage();
                break;
            case 'favorites':
                console.log('Loading favorites page content...');
                await loadFavoritesPage();
                break;
            case 'notifications':
                console.log('Loading notifications page content...');
                await loadNotificationsPage();
                break;
            case 'admin':
                console.log('Loading admin page content...');
                await loadAdminPage();
                break;
            case 'productDetail':
                console.log('Product detail page content loaded by viewProductDetails');
                break;
            case 'profile':
                console.log('Loading profile page content...');
                loadProfilePage();
                break;
            case 'about':
                console.log('About page - no data loading needed');
                break;
            default:
                console.warn('Unknown page:', pageName);
                break;
        }
        console.log('Page content loaded successfully for:', pageName);
    } catch (error) {
        console.error(`Error loading ${pageName} page:`, error);
        showNotification(`Lỗi tải trang ${pageName}`, 'error');
    }
}

function handleNavigationClick(e) {
    e.preventDefault();
    const page = e.target.dataset.page || e.target.closest('[data-page]')?.dataset.page;
    if (page) {
        console.log('Navigating to:', page);
        navigateToPage(page);
    }
}

