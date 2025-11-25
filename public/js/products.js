async function loadProducts() {
    try {
        products = await apiCall('/products');
    } catch (error) {
        console.error('Error loading products:', error);
        showNotification('Lỗi tải sản phẩm', 'error');
    }
}

async function loadFeaturedProducts() {
    const container = document.getElementById('featured-products');
    if (!container) {
        console.error('Featured products container not found!');
        checkDOMElements();
        return;
    }
    
    try {
        // Show loading state
        container.innerHTML = '<div class="loading"><div class="spinner"></div></div>';
        
        // Fetch fresh products data
        let freshProducts;
        try {
            const response = await apiCall('/api/products');
            freshProducts = response || products;
        } catch (apiError) {
            console.warn('API call failed, using cached products:', apiError);
            freshProducts = products;
        }
        
        if (freshProducts.length === 0) {
            container.innerHTML = '<p class="text-center">Không có sản phẩm nào</p>';
            return;
        }
        
        const featuredProducts = freshProducts.slice(0, 6);
        container.innerHTML = '';
        
        if (!featuredProducts || featuredProducts.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <p>Không có sản phẩm nổi bật</p>
                    <button class="btn btn-primary" onclick="navigateToPage('products')">Xem tất cả sản phẩm</button>
                </div>
            `;
            return;
        }
        
        console.log('Loading featured products:', featuredProducts.length);
        console.log('Featured products:', featuredProducts);
        
        featuredProducts.forEach((product, index) => {
            try {
                const productCard = createProductCard(product);
                if (!productCard) {
                    console.error('Empty product card for product:', product);
                    return;
                }
                
                const cardElement = document.createElement('div');
                cardElement.innerHTML = productCard;
                const card = cardElement.firstElementChild;
                
                if (card) {
                    card.style.animationDelay = `${index * 0.1}s`;
                    card.classList.add('fade-in-up');
                    container.appendChild(card);
                    
                    addProductCardEventListeners(card);
                    
                    updateFavoriteButtonState(product.id);
                } else {
                    console.error('Failed to create featured card for product:', product);
                }
            } catch (cardError) {
                console.error('Error creating featured card for product:', product, cardError);
            }
        });
    } catch (error) {
        console.error('Error loading featured products:', error);
        container.innerHTML = `
            <div class="error-state">
                <p>Lỗi tải sản phẩm: ${error.message}</p>
                <button class="btn btn-secondary" onclick="loadFeaturedProducts()">Thử lại</button>
            </div>
        `;
        showNotification('Lỗi tải sản phẩm nổi bật', 'error');
    }
}

async function loadProductsPage() {
    const container = document.getElementById('products-grid');
    if (!container) return;
    
    try {
        // Show loading state
        container.innerHTML = '<div class="loading"><div class="spinner"></div></div>';
        
        // Fetch fresh products data
        let freshProducts;
        try {
            const response = await apiCall('/api/products');
            freshProducts = response || products;
        } catch (apiError) {
            console.warn('API call failed, using cached products:', apiError);
            freshProducts = products;
        }
        
        if (freshProducts.length === 0) {
            container.innerHTML = '<p class="text-center">Không có sản phẩm nào</p>';
            return;
        }
        
        container.innerHTML = '';
        
        console.log('Loading products:', freshProducts.length);
        console.log('Fresh products:', freshProducts);
        debugAppState();
        
        freshProducts.forEach((product, index) => {
            try {
                const productCard = createProductCard(product);
                if (!productCard) {
                    console.error('Empty product card for product:', product);
                    return;
                }
                
                const cardElement = document.createElement('div');
                cardElement.innerHTML = productCard;
                const card = cardElement.firstElementChild;
                
                if (card) {
                    card.style.animationDelay = `${index * 0.05}s`;
                    card.classList.add('fade-in-up');
                    container.appendChild(card);
                    
                    addProductCardEventListeners(card);
                    
                    updateFavoriteButtonState(product.id);
                } else {
                    console.error('Failed to create card for product:', product);
                }
            } catch (cardError) {
                console.error('Error creating card for product:', product, cardError);
            }
        });
    } catch (error) {
        console.error('Error loading products page:', error);
        container.innerHTML = `
            <div class="error-state">
                <p>Lỗi tải sản phẩm: ${error.message}</p>
                <button class="btn btn-secondary" onclick="loadProductsPage()">Thử lại</button>
            </div>
        `;
        showNotification('Lỗi tải trang sản phẩm', 'error');
    }
}

function createProductCard(product) {
    if (!product || !product.id || !product.name) {
        console.error('Invalid product data:', product);
        return '';
    }
    
    try {
        const isFavorite = favorites.some(fav => fav.productId === product.id);
        const favoriteIcon = isFavorite ? 'fas fa-heart' : 'far fa-heart';
        const favoriteClass = isFavorite ? 'favorite-btn favorited' : 'favorite-btn';
        
        const imageHtml = createProductImageHtml(product);
        
        return `
            <div class="product-card" data-product-id="${product.id}">
                <div class="product-image">
                    ${imageHtml}
                    <button class="${favoriteClass}" data-product-id="${product.id}" title="${isFavorite ? 'Bỏ yêu thích' : 'Thêm vào yêu thích'}">
                        <i class="${favoriteIcon}"></i>
                    </button>
                </div>
                <div class="product-info">
                    <h3 class="product-name">${product.name || 'Sản phẩm'}</h3>
                    <p class="product-description">${product.description || 'Mô tả sản phẩm'}</p>
                    <div class="product-price">${formatPrice(product.price || 0)} VNĐ</div>
                    <div class="product-actions">
                        <button class="btn btn-primary btn-add-cart" data-product-id="${product.id}" ${!product.available ? 'disabled' : ''}>
                            ${product.available ? 'Thêm vào giỏ' : 'Hết hàng'}
                        </button>
                    </div>
                </div>
            </div>
        `;
    } catch (error) {
        console.error('Error creating product card:', error, product);
        return '';
    }
}

function addProductCardEventListeners(card) {
    if (!card) {
        console.error('Card element is null');
        return;
    }
    
    try {
        const addToCartBtn = card.querySelector('.btn-add-cart');
        if (addToCartBtn) {
            addToCartBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                const productId = parseInt(addToCartBtn.dataset.productId);
                if (productId && !isNaN(productId)) {
                    addToCart(productId);
                } else {
                    console.error('Invalid product ID for add to cart:', addToCartBtn.dataset.productId);
                }
            });
        }
        
        const favoriteBtn = card.querySelector('.favorite-btn');
        if (favoriteBtn) {
            favoriteBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                const productId = parseInt(favoriteBtn.dataset.productId);
                if (productId && !isNaN(productId)) {
                    toggleFavorite(productId);
                } else {
                    console.error('Invalid product ID for favorite:', favoriteBtn.dataset.productId);
                }
            });
        }
        
        card.addEventListener('click', (e) => {
            if (e.target.closest('button') || e.target.closest('.favorite-btn')) return;
            
            const productId = parseInt(card.dataset.productId);
            if (productId && !isNaN(productId)) {
                viewProductDetails(productId);
            } else {
                console.error('Invalid product ID for view details:', card.dataset.productId);
            }
        });
    } catch (error) {
        console.error('Error adding event listeners to card:', error);
    }
}

function viewProductDetails(productId) {
    const product = products.find(p => p.id === productId);
    if (product) {
        navigateToPage('productDetail');
        loadProductDetail(product);
    }
}

function loadProductDetail(product) {
    const container = document.getElementById('product-detail');
    if (!container) return;
    
    const imageHtml = createProductImageHtml(product, 'product-detail-image-fallback', 'fas fa-coffee');
    
    const isFavorite = favorites.some(fav => fav.productId === product.id);
    const favoriteText = isFavorite ? 'Bỏ yêu thích' : 'Yêu thích';
    const favoriteIcon = isFavorite ? 'fas fa-heart' : 'far fa-heart';
    const favoriteClass = isFavorite ? 'btn btn-secondary favorited' : 'btn btn-secondary';
    
    container.innerHTML = `
        <div class="product-detail">
            <div class="product-detail-image">
                ${imageHtml}
            </div>
            <div class="product-detail-info">
                <h1>${product.name}</h1>
                <p class="product-detail-description">${product.description}</p>
                <div class="product-detail-price">${formatPrice(product.price)} VNĐ</div>
                <div class="product-detail-actions">
                    <button class="btn btn-primary" onclick="addToCart(${product.id})" ${!product.available ? 'disabled' : ''}>
                        ${product.available ? 'Thêm vào giỏ' : 'Hết hàng'}
                    </button>
                    <button class="${favoriteClass}" id="product-detail-favorite-btn" onclick="toggleFavorite(${product.id})">
                        <i class="${favoriteIcon}"></i> ${favoriteText}
                    </button>
                </div>
            </div>
        </div>
    `;
}

function filterProducts(category) {
    const container = document.getElementById('products-grid');
    if (!container) return;
    
    const filteredProducts = category === 'all' 
        ? products 
        : products.filter(product => product.category === category);
    
    container.innerHTML = '';
    filteredProducts.forEach((product, index) => {
        const productCard = createProductCard(product);
        const cardElement = document.createElement('div');
        cardElement.innerHTML = productCard;
        const card = cardElement.firstElementChild;
        if (card) {
            card.style.animationDelay = `${index * 0.05}s`;
            card.classList.add('fade-in-up');
            container.appendChild(card);
            addProductCardEventListeners(card);
            updateFavoriteButtonState(product.id);
        }
    });
}

function showProductDetail(productId) {
    const product = products.find(p => p.id === productId);
    if (!product) return;
    
    const container = document.getElementById('product-detail');
    if (!container) return;
    
    const imageHtml = createProductImageHtml(product, 'product-detail-image-fallback', 'fas fa-coffee');
    
    container.innerHTML = `
        <div class="product-detail-image">
            ${imageHtml}
        </div>
        <div class="product-detail-info">
            <h1>${product.name}</h1>
            <div class="product-detail-price">${formatPrice(product.price)} VNĐ</div>
            <p class="product-detail-description">${product.description}</p>
            <div class="quantity-selector">
                <button class="quantity-btn" onclick="changeQuantity(-1)">-</button>
                <input type="number" class="quantity-input" id="product-quantity" value="1" min="1">
                <button class="quantity-btn" onclick="changeQuantity(1)">+</button>
            </div>
            <button class="btn btn-primary btn-large" onclick="addToCartFromDetail(${product.id})" ${!product.available ? 'disabled' : ''}>
                ${product.available ? 'Thêm vào giỏ hàng' : 'Hết hàng'}
            </button>
        </div>
    `;
    
    navigateToPage('productDetail');
}

function changeQuantity(delta) {
    const input = document.getElementById('product-quantity');
    const newValue = parseInt(input.value) + delta;
    if (newValue >= 1) {
        input.value = newValue;
    }
}

function handleSearch() {
    const query = document.getElementById('search-input').value.trim();
    if (query) {
        searchProducts(query);
        navigateToPage('products');
    }
}

function searchProducts(query) {
    const filteredProducts = products.filter(product => 
        product.name.toLowerCase().includes(query.toLowerCase()) ||
        product.description.toLowerCase().includes(query.toLowerCase()) ||
        product.category.toLowerCase().includes(query.toLowerCase())
    );
    
    const container = document.getElementById('products-grid');
    if (!container) return;
    
    if (filteredProducts.length === 0) {
        container.innerHTML = `
            <div style="grid-column: 1/-1; text-align: center; padding: 2rem;">
                <i class="fas fa-search" style="font-size: 3rem; color: #ccc; margin-bottom: 1rem;"></i>
                <h3>Không tìm thấy sản phẩm</h3>
                <p>Thử tìm kiếm với từ khóa khác</p>
            </div>
        `;
    } else {
        container.innerHTML = '';
        filteredProducts.forEach((product, index) => {
            const productCard = createProductCard(product);
            const cardElement = document.createElement('div');
            cardElement.innerHTML = productCard;
            const card = cardElement.firstElementChild;
            if (card) {
                card.style.animationDelay = `${index * 0.05}s`;
                card.classList.add('fade-in-up');
                container.appendChild(card);
                addProductCardEventListeners(card);
                updateFavoriteButtonState(product.id);
            }
        });
    }
}

