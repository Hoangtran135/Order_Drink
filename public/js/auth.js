async function checkAuthStatus() {
    try {
        const result = await apiCall('/auth/me');
        if (result.isAuthenticated && result.user) {
            currentUser = {
                id: result.user.id,
                username: result.user.username,
                email: result.user.email,
                fullName: result.user.fullName,
                phone: result.user.phone || '',
                address: result.user.address || '',
                role: result.user.role !== undefined ? result.user.role : 0
            };
            
            console.log('Auth status checked - User:', currentUser);
            updateAuthUI(true);
        } else {
            currentUser = null;
            updateAuthUI(false);
        }
    } catch (error) {
        console.error('Error checking auth status:', error);
        currentUser = null;
        updateAuthUI(false);
    }
}

async function logout() {
    try {
        await apiCall('/auth/logout', { method: 'POST' });
        currentUser = null;
        cart = [];
        updateAuthUI(false);
        showNotification('Đăng xuất thành công!', 'success');
        navigateToPage('home');
    } catch (error) {
        showNotification('Lỗi khi đăng xuất', 'error');
    }
}

async function handleLogin(e) {
    e.preventDefault();
    
    if (!validateForm('login-form')) {
        showNotification('Vui lòng kiểm tra lại thông tin', 'error');
        return;
    }

    const formData = new FormData(e.target);
    const data = Object.fromEntries(formData);
    
    try {
        showLoading();
        const result = await apiCall('/auth/login', {
            method: 'POST',
            body: JSON.stringify(data)
        });
        
        currentUser = {
            id: result.user.id,
            username: result.user.username,
            email: result.user.email,
            fullName: result.user.fullName,
            phone: result.user.phone || '',
            address: result.user.address || '',
            role: result.user.role !== undefined ? result.user.role : 0
        };
        
        console.log('User logged in:', currentUser);
        updateAuthUI(true);
        hideModal('login-modal');
        
        const userType = currentUser.role === 1 ? 'Admin' : 'Người dùng';
        showNotification(`Đăng nhập thành công! Chào mừng ${userType} ${currentUser.fullName || currentUser.username}`, 'success');
        
        await loadCart();
        await loadOrders();
        await loadFavorites();
        await loadNotifications();
        e.target.reset();
        navigateToPage('home');
    } catch (error) {
        showNotification(error.message, 'error');
    } finally {
        hideLoading();
    }
}

async function handleRegister(e) {
    e.preventDefault();
    
    if (!validateForm('register-form')) {
        showNotification('Vui lòng kiểm tra lại thông tin', 'error');
        return;
    }

    const formData = new FormData(e.target);
    const data = Object.fromEntries(formData);
    
    if (data.password !== data.confirmPassword) {
        showNotification('Mật khẩu không khớp', 'error');
        return;
    }
    
    try {
        showLoading();
        const result = await apiCall('/auth/register', {
            method: 'POST',
            body: JSON.stringify(data)
        });
        
        currentUser = {
            id: result.user.id,
            username: result.user.username,
            email: result.user.email,
            fullName: result.user.fullName,
            phone: result.user.phone || '',
            address: result.user.address || '',
            role: result.user.role !== undefined ? result.user.role : 0
        };
        
        console.log('User registered:', currentUser);
        updateAuthUI(true);
        hideModal('register-modal');
        showNotification('Đăng ký thành công!', 'success');
        await loadCart();
        await loadOrders();
        await loadFavorites();
        await loadNotifications();
        e.target.reset();
        navigateToPage('home');
    } catch (error) {
        showNotification(error.message, 'error');
    } finally {
        hideLoading();
    }
}

async function handleLoginPage(e) {
    e.preventDefault();
    
    if (!validateForm('login-page-form')) {
        showNotification('Vui lòng kiểm tra lại thông tin', 'error');
        return;
    }

    const formData = new FormData(e.target);
    const data = Object.fromEntries(formData);
    
    try {
        showLoading();
        const result = await apiCall('/auth/login', {
            method: 'POST',
            body: JSON.stringify(data)
        });
        
        currentUser = {
            id: result.user.id,
            username: result.user.username,
            email: result.user.email,
            fullName: result.user.fullName,
            phone: result.user.phone || '',
            address: result.user.address || '',
            role: result.user.role !== undefined ? result.user.role : 0
        };
        
        console.log('User logged in:', currentUser);
        updateAuthUI(true);
        
        const userType = currentUser.role === 1 ? 'Admin' : 'Người dùng';
        showNotification(`Đăng nhập thành công! Chào mừng ${userType} ${currentUser.fullName || currentUser.username}`, 'success');
        
        await loadCart();
        await loadOrders();
        await loadFavorites();
        await loadNotifications();
        e.target.reset();
        navigateToPage('home');
    } catch (error) {
        showNotification(error.message, 'error');
    } finally {
        hideLoading();
    }
}

async function handleRegisterPage(e) {
    e.preventDefault();
    
    if (!validateForm('register-page-form')) {
        showNotification('Vui lòng kiểm tra lại thông tin', 'error');
        return;
    }

    const formData = new FormData(e.target);
    const data = Object.fromEntries(formData);
    
    if (data.password !== data.confirmPassword) {
        showNotification('Mật khẩu không khớp', 'error');
        return;
    }
    
    try {
        showLoading();
        const result = await apiCall('/auth/register', {
            method: 'POST',
            body: JSON.stringify(data)
        });
        
        currentUser = {
            id: result.user.id,
            username: result.user.username,
            email: result.user.email,
            fullName: result.user.fullName,
            phone: result.user.phone || '',
            address: result.user.address || '',
            role: result.user.role !== undefined ? result.user.role : 0
        };
        
        console.log('User registered:', currentUser);
        updateAuthUI(true);
        showNotification('Đăng ký thành công!', 'success');
        await loadCart();
        await loadOrders();
        await loadFavorites();
        await loadNotifications();
        e.target.reset();
        navigateToPage('home');
    } catch (error) {
        showNotification(error.message, 'error');
    } finally {
        hideLoading();
    }
}

