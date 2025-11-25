async function loadNotifications() {
    if (!currentUser) {
        notifications = [];
        return;
    }
    
    try {
        const result = await apiCall('/notifications');
        notifications = result.notifications || [];
        updateNotificationCount(result.unreadCount || 0);
    } catch (error) {
        console.error('Error loading notifications:', error);
        notifications = [];
    }
}

function loadNotificationsPage() {
    const container = document.getElementById('notifications-content');
    if (!container) return;
    
    if (notifications.length === 0) {
        container.innerHTML = '<p>Bạn chưa có thông báo nào</p>';
        return;
    }
    
    container.innerHTML = '';
    notifications.forEach(notif => {
        const notificationCard = createNotificationCard(notif);
        const cardElement = document.createElement('div');
        cardElement.innerHTML = notificationCard;
        container.appendChild(cardElement.firstElementChild);
    });
}

function createNotificationCard(notification) {
    const timeAgo = getTimeAgo(notification.createdAt);
    
    return `
        <div class="notification-card ${notification.isRead ? 'read' : 'unread'}">
            <div class="notification-icon">
                <i class="fas fa-${getNotificationIcon(notification.type)}"></i>
            </div>
            <div class="notification-content">
                <h4>${notification.title}</h4>
                <p>${notification.message}</p>
                <div class="notification-time">${timeAgo}</div>
            </div>
            <div class="notification-actions">
                ${!notification.isRead ? `
                    <button class="btn btn-sm" onclick="markNotificationRead(${notification.id})">
                        Đánh dấu đã đọc
                    </button>
                ` : ''}
                <button class="btn btn-sm btn-outline" onclick="deleteNotification(${notification.id})">
                    Xóa
                </button>
            </div>
        </div>
    `;
}

async function markNotificationRead(notificationId) {
    try {
        await apiCall(`/notifications/${notificationId}/read`, { method: 'PUT' });
        await loadNotifications();
        loadNotificationsPage();
    } catch (error) {
        showNotification(error.message, 'error');
    }
}

async function deleteNotification(notificationId) {
    try {
        await apiCall(`/notifications/${notificationId}`, { method: 'DELETE' });
        await loadNotifications();
        loadNotificationsPage();
        showNotification('Đã xóa thông báo', 'success');
    } catch (error) {
        showNotification(error.message, 'error');
    }
}

