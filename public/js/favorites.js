async function loadFavorites() {
    if (!currentUser) {
        favorites = [];
        return;
    }
    
    try {
        favorites = await apiCall('/favorites');
        updateAllFavoriteButtons();
    } catch (error) {
        console.error('Error loading favorites:', error);
        favorites = [];
    }
}

function loadFavoritesPage() {
    const container = document.getElementById('favorites-content');
    if (!container) return;
    
    if (favorites.length === 0) {
        container.innerHTML = '<p>Bạn chưa có sản phẩm yêu thích nào</p>';
        return;
    }
    
    container.innerHTML = '';
    favorites.forEach(fav => {
        const favoriteCard = createFavoriteCard(fav);
        const cardElement = document.createElement('div');
        cardElement.innerHTML = favoriteCard;
        container.appendChild(cardElement.firstElementChild);
    });
}

function createFavoriteCard(favorite) {
    const product = favorite.product;
    if (!product) return '';
    
    const imageHtml = createProductImageHtml(product, 'favorite-image-fallback', 'fas fa-coffee');
    
    return `
        <div class="favorite-card">
            <div class="favorite-image">
                ${imageHtml}
            </div>
            <div class="favorite-info">
                <h3>${product.name}</h3>
                <p>${product.description}</p>
                <div class="favorite-price">${formatPrice(product.price)} VNĐ</div>
                <div class="favorite-actions">
                    <button class="btn btn-primary" onclick="addToCart(${product.id})">
                        Thêm vào giỏ
                    </button>
                    <button class="btn btn-outline" onclick="removeFromFavorites(${product.id})">
                        <i class="fas fa-heart-broken"></i> Bỏ yêu thích
                    </button>
                </div>
            </div>
        </div>
    `;
}

async function addToFavorites(productId) {
    if (!currentUser) {
        showNotification('Vui lòng đăng nhập để thêm vào yêu thích', 'error');
        return;
    }
    
    try {
        await apiCall('/favorites/add', {
            method: 'POST',
            body: JSON.stringify({ productId })
        });
        
        await loadFavorites();
        showNotification('Đã thêm vào danh sách yêu thích!', 'success');
    } catch (error) {
        showNotification(error.message, 'error');
    }
}

async function removeFromFavorites(productId) {
    if (!currentUser) return;
    
    try {
        await apiCall(`/favorites/remove/${productId}`, { method: 'DELETE' });
        await loadFavorites();
        loadFavoritesPage();
        showNotification('Đã xóa khỏi danh sách yêu thích', 'success');
    } catch (error) {
        showNotification(error.message, 'error');
    }
}

async function toggleFavorite(productId) {
    if (!currentUser) {
        showNotification('Vui lòng đăng nhập để thêm vào yêu thích', 'error');
        showModal('login');
        return;
    }
    
    try {
        const result = await apiCall('/favorites/toggle', {
            method: 'POST',
            body: JSON.stringify({ productId })
        });
        
        await loadFavorites();
        updateFavoriteButton(productId, result.isFavorite);
        
        const detailBtn = document.getElementById('product-detail-favorite-btn');
        if (detailBtn) {
            const isFavorite = result.isFavorite;
            detailBtn.className = isFavorite ? 'btn btn-secondary favorited' : 'btn btn-secondary';
            detailBtn.innerHTML = `<i class="${isFavorite ? 'fas' : 'far'} fa-heart"></i> ${isFavorite ? 'Bỏ yêu thích' : 'Yêu thích'}`;
        }
        
        showNotification(result.isFavorite ? 'Đã thêm vào yêu thích!' : 'Đã xóa khỏi yêu thích!', 'success');
    } catch (error) {
        showNotification(error.message, 'error');
    }
}

function updateFavoriteButton(productId, isFavorite) {
    const buttons = document.querySelectorAll(`[data-product-id="${productId}"].favorite-btn`);
    buttons.forEach(btn => {
        if (isFavorite) {
            btn.classList.add('favorited');
            btn.innerHTML = '<i class="fas fa-heart"></i>';
            btn.title = 'Bỏ yêu thích';
        } else {
            btn.classList.remove('favorited');
            btn.innerHTML = '<i class="far fa-heart"></i>';
            btn.title = 'Thêm vào yêu thích';
        }
    });
}

function updateFavoriteButtonState(productId) {
    const isFavorite = favorites.some(fav => fav.productId === productId);
    updateFavoriteButton(productId, isFavorite);
}

function updateAllFavoriteButtons() {
    if (!currentUser) return;
    
    products.forEach(product => {
        updateFavoriteButtonState(product.id);
    });
}

