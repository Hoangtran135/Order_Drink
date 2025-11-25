let currentUser = null;
let products = [];
let cart = [];
let orders = [];
let favorites = [];
let notifications = [];
let currentPage = 'home';

const pages = {
    home: document.getElementById('home-page'),
    products: document.getElementById('products-page'),
    productDetail: document.getElementById('product-detail-page'),
    cart: document.getElementById('cart-page'),
    checkout: document.getElementById('checkout-page'),
    orders: document.getElementById('orders-page'),
    favorites: document.getElementById('favorites-page'),
    notifications: document.getElementById('notifications-page'),
    login: document.getElementById('login-page'),
    register: document.getElementById('register-page'),
    admin: document.getElementById('admin-page'),
    profile: document.getElementById('profile-page'),
    about: document.getElementById('about-page')
};

const modals = {
    login: document.getElementById('login-modal'),
    register: document.getElementById('register-modal')
};

function initializePages() {
    const pageElements = {
        home: document.getElementById('home-page'),
        products: document.getElementById('products-page'),
        productDetail: document.getElementById('product-detail-page'),
        cart: document.getElementById('cart-page'),
        checkout: document.getElementById('checkout-page'),
        orders: document.getElementById('orders-page'),
        favorites: document.getElementById('favorites-page'),
        notifications: document.getElementById('notifications-page'),
        login: document.getElementById('login-page'),
        register: document.getElementById('register-page'),
        admin: document.getElementById('admin-page'),
        profile: document.getElementById('profile-page'),
        about: document.getElementById('about-page')
    };
    
    return pageElements;
}

