function editProfile() {
    document.querySelector('.profile-info').style.display = 'none';
    document.querySelector('.profile-actions').style.display = 'none';
    document.getElementById('edit-profile-form').style.display = 'block';
    
    if (currentUser) {
        document.getElementById('edit-name').value = currentUser.fullName || '';
        document.getElementById('edit-email').value = currentUser.email || '';
        document.getElementById('edit-phone').value = currentUser.phone || '';
        document.getElementById('edit-address').value = currentUser.address || '';
    }
}

function changePassword() {
    document.querySelector('.profile-info').style.display = 'none';
    document.querySelector('.profile-actions').style.display = 'none';
    document.getElementById('change-password-form').style.display = 'block';
}

function cancelEditProfile() {
    document.querySelector('.profile-info').style.display = 'flex';
    document.querySelector('.profile-actions').style.display = 'flex';
    document.getElementById('edit-profile-form').style.display = 'none';
}

function cancelChangePassword() {
    document.querySelector('.profile-info').style.display = 'flex';
    document.querySelector('.profile-actions').style.display = 'flex';
    document.getElementById('change-password-form').style.display = 'none';
}

function loadProfilePage() {
    console.log('Loading profile page...');
    
    if (currentUser) {
        document.getElementById('profile-name').textContent = currentUser.fullName || 'Tên người dùng';
        document.getElementById('profile-email').textContent = currentUser.email || 'Email người dùng';
        document.getElementById('profile-phone').textContent = currentUser.phone || 'Số điện thoại';
    } else {
        document.getElementById('profile-name').textContent = 'Chưa đăng nhập';
        document.getElementById('profile-email').textContent = 'Vui lòng đăng nhập để xem thông tin';
        document.getElementById('profile-phone').textContent = '';
    }
    
    setupProfileFormListeners();
}

function setupProfileFormListeners() {
    const profileEditForm = document.getElementById('profile-edit-form');
    if (profileEditForm) {
        profileEditForm.addEventListener('submit', handleProfileEdit);
    }
    
    const passwordChangeForm = document.getElementById('password-change-form');
    if (passwordChangeForm) {
        passwordChangeForm.addEventListener('submit', handlePasswordChange);
    }
}

async function handleProfileEdit(e) {
    e.preventDefault();
    
    const formData = new FormData(e.target);
    const profileData = {
        fullName: formData.get('name'),
        email: formData.get('email'),
        phone: formData.get('phone'),
        address: formData.get('address')
    };
    
    try {
        const response = await apiCall('/auth/profile', {
            method: 'PUT',
            body: JSON.stringify(profileData)
        });
        
        if (response.success) {
            currentUser = { ...currentUser, ...profileData };
            
            document.getElementById('profile-name').textContent = profileData.fullName;
            document.getElementById('profile-email').textContent = profileData.email;
            document.getElementById('profile-phone').textContent = profileData.phone;
            
            cancelEditProfile();
            
            showNotification('Cập nhật thông tin thành công!', 'success');
        } else {
            showNotification('Cập nhật thông tin thất bại: ' + response.message, 'error');
        }
    } catch (error) {
        console.error('Error updating profile:', error);
        showNotification('Lỗi cập nhật thông tin', 'error');
    }
}

async function handlePasswordChange(e) {
    e.preventDefault();
    
    const formData = new FormData(e.target);
    const passwordData = {
        currentPassword: formData.get('currentPassword'),
        newPassword: formData.get('newPassword'),
        confirmPassword: formData.get('confirmPassword')
    };
    
    if (passwordData.newPassword !== passwordData.confirmPassword) {
        showNotification('Mật khẩu mới và xác nhận mật khẩu không khớp', 'error');
        return;
    }
    
    if (passwordData.newPassword.length < 6) {
        showNotification('Mật khẩu mới phải có ít nhất 6 ký tự', 'error');
        return;
    }
    
    try {
        const response = await apiCall('/auth/change-password', {
            method: 'POST',
            body: JSON.stringify(passwordData)
        });
        
        if (response.success) {
            cancelChangePassword();
            
            e.target.reset();
            
            showNotification('Đổi mật khẩu thành công!', 'success');
        } else {
            showNotification('Đổi mật khẩu thất bại: ' + response.message, 'error');
        }
    } catch (error) {
        console.error('Error changing password:', error);
        showNotification('Lỗi đổi mật khẩu', 'error');
    }
}

