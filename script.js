// ===== Application State =====
const appState = {
    cart: JSON.parse(localStorage.getItem('cart')) || [],
    location: localStorage.getItem('userLocation') || 'hcm',
    wishlist: JSON.parse(localStorage.getItem('wishlist')) || []
};

// ===== Save State to LocalStorage =====
function saveState() {
    localStorage.setItem('cart', JSON.stringify(appState.cart));
    localStorage.setItem('userLocation', appState.location);
    localStorage.setItem('wishlist', JSON.stringify(appState.wishlist));
}

// ===== Modal Component =====
class Modal {
    constructor() {
        this.overlay = null;
        this.modal = null;
        this.init();
    }

    init() {
        // Create overlay
        this.overlay = document.createElement('div');
        this.overlay.className = 'modal-overlay';
        this.overlay.innerHTML = `
            <div class="modal-container">
                <button class="modal-close"><i class="fas fa-times"></i></button>
                <div class="modal-content"></div>
            </div>
        `;
        document.body.appendChild(this.overlay);

        this.modal = this.overlay.querySelector('.modal-container');
        this.content = this.overlay.querySelector('.modal-content');
        
        // Close events
        this.overlay.querySelector('.modal-close').addEventListener('click', () => this.close());
        this.overlay.addEventListener('click', (e) => {
            if (e.target === this.overlay) this.close();
        });
        
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') this.close();
        });
    }

    open(content) {
        this.content.innerHTML = content;
        this.overlay.classList.add('active');
        document.body.style.overflow = 'hidden';
    }

    close() {
        this.overlay.classList.remove('active');
        document.body.style.overflow = '';
    }
}

const modal = new Modal();

// ===== Toast Notification =====
function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `
        <i class="fas ${type === 'success' ? 'fa-check-circle' : type === 'error' ? 'fa-exclamation-circle' : 'fa-info-circle'}"></i>
        <span>${message}</span>
    `;
    
    document.body.appendChild(toast);
    
    setTimeout(() => toast.classList.add('show'), 10);
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// ===== Cart System =====
class CartSystem {
    constructor() {
        this.cartBtn = document.querySelector('.cart');
        this.cartCount = document.querySelector('.cart-count');
        this.init();
    }

    init() {
        this.updateCount();
        
        if (this.cartBtn) {
            this.cartBtn.addEventListener('click', () => this.openCartModal());
        }
    }

    addItem(product) {
        const existingItem = appState.cart.find(item => item.id === product.id);
        
        if (existingItem) {
            existingItem.quantity++;
        } else {
            appState.cart.push({ ...product, quantity: 1 });
        }
        
        this.updateCount();
        saveState();
        showToast(`Đã thêm "${product.name}" vào giỏ hàng!`);
    }

    removeItem(productId) {
        appState.cart = appState.cart.filter(item => item.id !== productId);
        this.updateCount();
        saveState();
        this.openCartModal(); // Refresh modal
        showToast('Đã xóa sản phẩm khỏi giỏ hàng', 'info');
    }

    updateQuantity(productId, change) {
        const item = appState.cart.find(item => item.id === productId);
        if (item) {
            item.quantity += change;
            if (item.quantity <= 0) {
                this.removeItem(productId);
                return;
            }
            this.updateCount();
            saveState();
            this.openCartModal(); // Refresh modal
        }
    }

    updateCount() {
        const total = appState.cart.reduce((sum, item) => sum + item.quantity, 0);
        if (this.cartCount) {
            this.cartCount.textContent = total;
            this.cartCount.style.transform = 'scale(1.3)';
            setTimeout(() => {
                this.cartCount.style.transform = 'scale(1)';
            }, 200);
        }
    }

    getTotal() {
        return appState.cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    }

    openCartModal() {
        const cartContent = `
            <div class="cart-modal">
                <h2><i class="fas fa-shopping-cart"></i> Giỏ hàng của bạn</h2>
                ${appState.cart.length === 0 ? `
                    <div class="cart-empty">
                        <i class="fas fa-shopping-basket"></i>
                        <p>Giỏ hàng trống</p>
                        <button class="btn-primary" onclick="modal.close()">Tiếp tục mua sắm</button>
                    </div>
                ` : `
                    <div class="cart-items">
                        ${appState.cart.map(item => `
                            <div class="cart-item">
                                <div class="cart-item-image ${!item.image ? 'placeholder-image' : ''}">
                                    ${item.image ? `<img src="${item.image}" alt="${item.name}">` : '<i class="fas fa-image"></i>'}
                                </div>
                                <div class="cart-item-info">
                                    <h4>${item.name}</h4>
                                    <p class="cart-item-price">${this.formatPrice(item.price)}</p>
                                </div>
                                <div class="cart-item-quantity">
                                    <button onclick="cart.updateQuantity('${item.id}', -1)">-</button>
                                    <span>${item.quantity}</span>
                                    <button onclick="cart.updateQuantity('${item.id}', 1)">+</button>
                                </div>
                                <div class="cart-item-total">
                                    ${this.formatPrice(item.price * item.quantity)}
                                </div>
                                <button class="cart-item-remove" onclick="cart.removeItem('${item.id}')">
                                    <i class="fas fa-trash"></i>
                                </button>
                            </div>
                        `).join('')}
                    </div>
                    <div class="cart-summary">
                        <div class="cart-total">
                            <span>Tổng cộng:</span>
                            <span class="total-price">${this.formatPrice(this.getTotal())}</span>
                        </div>
                        <button class="btn-checkout" onclick="cart.checkout()">
                            <i class="fas fa-credit-card"></i> Thanh toán
                        </button>
                    </div>
                `}
            </div>
        `;
        modal.open(cartContent);
    }

    formatPrice(price) {
        return new Intl.NumberFormat('vi-VN').format(price) + 'đ';
    }

    checkout() {
        if (appState.cart.length === 0) {
            showToast('Giỏ hàng trống!', 'error');
            return;
        }
        
        modal.open(`
            <div class="checkout-modal">
                <h2><i class="fas fa-credit-card"></i> Thanh toán</h2>
                <form id="checkoutForm" onsubmit="cart.processCheckout(event)">
                    <div class="form-group">
                        <label><i class="fas fa-user"></i> Họ và tên</label>
                        <input type="text" name="name" required placeholder="Nhập họ và tên">
                    </div>
                    <div class="form-group">
                        <label><i class="fas fa-phone"></i> Số điện thoại</label>
                        <input type="tel" name="phone" required placeholder="Nhập số điện thoại">
                    </div>
                    <div class="form-group">
                        <label><i class="fas fa-envelope"></i> Email</label>
                        <input type="email" name="email" required placeholder="Nhập email">
                    </div>
                    <div class="form-group">
                        <label><i class="fas fa-map-marker-alt"></i> Địa chỉ giao hàng</label>
                        <textarea name="address" required placeholder="Nhập địa chỉ chi tiết"></textarea>
                    </div>
                    <div class="form-group">
                        <label><i class="fas fa-sticky-note"></i> Ghi chú</label>
                        <textarea name="note" placeholder="Ghi chú thêm (không bắt buộc)"></textarea>
                    </div>
                    <div class="checkout-total">
                        <span>Tổng thanh toán:</span>
                        <span class="price">${this.formatPrice(this.getTotal())}</span>
                    </div>
                    <button type="submit" class="btn-submit">
                        <i class="fas fa-check"></i> Xác nhận đặt hàng
                    </button>
                </form>
            </div>
        `);
    }

    processCheckout(event) {
        event.preventDefault();
        const form = event.target;
        const formData = new FormData(form);
        
        // Simulate order processing
        modal.open(`
            <div class="order-success">
                <div class="success-icon">
                    <i class="fas fa-check-circle"></i>
                </div>
                <h2>Đặt hàng thành công!</h2>
                <p>Cảm ơn bạn đã đặt hàng. Chúng tôi sẽ liên hệ với bạn trong thời gian sớm nhất.</p>
                <div class="order-details">
                    <p><strong>Người nhận:</strong> ${formData.get('name')}</p>
                    <p><strong>Số điện thoại:</strong> ${formData.get('phone')}</p>
                    <p><strong>Địa chỉ:</strong> ${formData.get('address')}</p>
                    <p><strong>Tổng tiền:</strong> ${this.formatPrice(this.getTotal())}</p>
                </div>
                <button class="btn-primary" onclick="cart.clearCart(); modal.close();">
                    Hoàn tất
                </button>
            </div>
        `);
    }

    clearCart() {
        appState.cart = [];
        this.updateCount();
        saveState();
        showToast('Đơn hàng đã được ghi nhận!', 'success');
    }
}

const cart = new CartSystem();

// ===== Product Cards Functionality =====
function initProductCards() {
    // Add to cart buttons
    document.querySelectorAll('.add-to-cart').forEach((button, index) => {
        button.addEventListener('click', (e) => {
            e.stopPropagation();
            const card = button.closest('.featured-card') || button.closest('.menu-card');
            const name = card.querySelector('h3').textContent;
            const priceElement = card.querySelector('.price');
            
            // Use data-price attribute if available, otherwise parse from text
            let price = 0;
            if (priceElement.dataset.price) {
                price = parseInt(priceElement.dataset.price);
            } else {
                // Fallback: Get only the current price text
                const currentPriceEl = priceElement.querySelector('.current-price');
                let priceText = currentPriceEl ? currentPriceEl.textContent : priceElement.textContent;
                // Remove dots and non-digit characters, keep only numbers
                price = parseInt(priceText.replace(/\./g, '').replace(/[^\d]/g, '')) || 0;
            }
            
            const imgSrc = card.querySelector('img')?.src;
            
            cart.addItem({
                id: `product-${index}-${Date.now()}`,
                name: name,
                price: price,
                image: imgSrc
            });

            // Button animation
            button.innerHTML = '<i class="fas fa-check"></i> Đã thêm!';
            button.style.background = '#43a047';
            
            setTimeout(() => {
                button.innerHTML = '<i class="fas fa-cart-plus"></i> Thêm vào giỏ';
                button.style.background = '';
            }, 1500);
        });
    });

    // Product card click - Quick View
    document.querySelectorAll('.menu-card, .featured-card').forEach((card, index) => {
        card.style.cursor = 'pointer';
        card.addEventListener('click', (e) => {
            if (e.target.closest('.add-to-cart')) return;
            
            const name = card.querySelector('h3').textContent;
            const priceText = card.querySelector('.price')?.textContent || '';
            const description = card.querySelector('.description')?.textContent || 'Sản phẩm chất lượng cao, được chọn lọc kỹ càng.';
            const imgSrc = card.querySelector('img')?.src;
            
            let imageHtml = '';
            if (imgSrc) {
                imageHtml = `
                    <div class="quick-view-image">
                        <img src="${imgSrc}" alt="${name}" style="width: 100%; height: 100%; object-fit: cover;">
                    </div>
                `;
            } else {
                imageHtml = `
                    <div class="quick-view-image placeholder-image">
                        <div class="placeholder-content">
                            <i class="fas fa-image"></i>
                            <span>Ảnh sản phẩm</span>
                        </div>
                    </div>
                `;
            }

            modal.open(`
                <div class="quick-view">
                    ${imageHtml}
                    <div class="quick-view-info">
                        <h2>${name}</h2>
                        <p class="quick-view-desc">${description}</p>
                        <p class="quick-view-price">${priceText}</p>
                        <div class="quick-view-quantity">
                            <label>Số lượng:</label>
                            <div class="quantity-selector">
                                <button onclick="this.nextElementSibling.stepDown()">-</button>
                                <input type="number" value="1" min="1" max="99" id="quickViewQty">
                                <button onclick="this.previousElementSibling.stepUp()">+</button>
                            </div>
                        </div>
                        <div class="quick-view-actions">
                            <button class="btn-add-cart" onclick="addFromQuickView('${name}', '${priceText}', '${imgSrc || ''}')">
                                <i class="fas fa-cart-plus"></i> Thêm vào giỏ
                            </button>
                            <button class="btn-wishlist" onclick="toggleWishlist('${name}')">
                                <i class="fas fa-heart"></i>
                            </button>
                        </div>
                    </div>
                </div>
            `);
        });
    });
}

function addFromQuickView(name, priceText, imageSrc) {
    const quantity = parseInt(document.getElementById('quickViewQty')?.value || 1);
    const price = parseInt(priceText.replace(/[^\d]/g, ''));
    
    for (let i = 0; i < quantity; i++) {
        cart.addItem({
            id: `product-${name}-${Date.now()}`,
            name: name,
            price: price,
            image: imageSrc
        });
    }
    modal.close();
}

function toggleWishlist(productName) {
    const index = appState.wishlist.indexOf(productName);
    if (index > -1) {
        appState.wishlist.splice(index, 1);
        showToast(`Đã xóa "${productName}" khỏi yêu thích`, 'info');
    } else {
        appState.wishlist.push(productName);
        showToast(`Đã thêm "${productName}" vào yêu thích!`);
    }
    saveState();
}

// ===== Category Dropdown Menu =====
function initCategoryMenu() {
    const menuToggle = document.getElementById('menuToggle');
    const navMenu = document.getElementById('navMenu');
    
    if (menuToggle) {
        // Create dropdown content
        const dropdown = document.createElement('div');
        dropdown.className = 'category-dropdown';
        dropdown.innerHTML = `
            <div class="dropdown-content">
                <div class="dropdown-column">
                    <h4><i class="fas fa-utensils"></i> Món Việt</h4>
                    <ul>
                        <li><a href="#">Bánh chưng, bánh tét</a></li>
                        <li><a href="#">Giò, chả</a></li>
                        <li><a href="#">Nem, cuốn</a></li>
                        <li><a href="#">Phở, bún</a></li>
                    </ul>
                </div>
                <div class="dropdown-column">
                    <h4><i class="fas fa-apple-alt"></i> Trái cây</h4>
                    <ul>
                        <li><a href="#">Bưởi Diễn</a></li>
                        <li><a href="#">Cam Cao Phong</a></li>
                        <li><a href="#">Xoài cát Hòa Lộc</a></li>
                        <li><a href="#">Vải thiều Bắc Giang</a></li>
                    </ul>
                </div>
                <div class="dropdown-column">
                    <h4><i class="fas fa-cookie"></i> Bánh kẹo</h4>
                    <ul>
                        <li><a href="#">Bánh cốm</a></li>
                        <li><a href="#">Kẹo dừa</a></li>
                        <li><a href="#">Mứt Tết</a></li>
                        <li><a href="#">Hạt điều</a></li>
                    </ul>
                </div>
                <div class="dropdown-column">
                    <h4><i class="fas fa-gift"></i> Quà tặng</h4>
                    <ul>
                        <li><a href="#">Hộp quà Tết</a></li>
                        <li><a href="#">Giỏ quà biếu</a></li>
                        <li><a href="#">Combo đặc sản</a></li>
                        <li><a href="#">Quà doanh nghiệp</a></li>
                    </ul>
                </div>
            </div>
        `;
        
        menuToggle.parentNode.insertBefore(dropdown, menuToggle.nextSibling);
        
        menuToggle.addEventListener('click', () => {
            dropdown.classList.toggle('active');
            menuToggle.classList.toggle('active');
        });
        
        // Close dropdown when clicking outside
        document.addEventListener('click', (e) => {
            if (!menuToggle.contains(e.target) && !dropdown.contains(e.target)) {
                dropdown.classList.remove('active');
                menuToggle.classList.remove('active');
            }
        });
    }

    // Mobile menu toggle
    if (navMenu) {
        const mobileMenuBtn = document.createElement('button');
        mobileMenuBtn.className = 'mobile-menu-btn';
        mobileMenuBtn.innerHTML = '<i class="fas fa-bars"></i>';
        
        document.querySelector('.nav-container')?.prepend(mobileMenuBtn);
        
        mobileMenuBtn.addEventListener('click', () => {
            navMenu.classList.toggle('mobile-active');
        });
    }
}

// ===== Search Functionality =====
function initSearch() {
    const searchInput = document.querySelector('.search-box input');
    const searchButton = document.querySelector('.search-box button');
    
    // Sample products for search
    const products = [
        'Bánh chưng truyền thống', 'Giò lụa cao cấp', 'Nem rán Hà Nội', 'Bánh tét lá chuối',
        'Bưởi Diễn', 'Cam Cao Phong', 'Xoài cát Hòa Lộc', 'Vải thiều Bắc Giang',
        'Bánh cốm', 'Kẹo dừa Bến Tre', 'Mứt gừng', 'Hạt điều rang muối'
    ];
    
    if (searchInput) {
        // Create search suggestions
        const suggestions = document.createElement('div');
        suggestions.className = 'search-suggestions';
        searchInput.parentNode.appendChild(suggestions);
        
        searchInput.addEventListener('input', () => {
            const query = searchInput.value.toLowerCase().trim();
            
            if (query.length < 2) {
                suggestions.classList.remove('active');
                return;
            }
            
            const matches = products.filter(p => 
                p.toLowerCase().includes(query)
            );
            
            if (matches.length > 0) {
                suggestions.innerHTML = matches.map(p => 
                    `<div class="suggestion-item" onclick="selectSuggestion('${p}')">${p}</div>`
                ).join('');
                suggestions.classList.add('active');
            } else {
                suggestions.classList.remove('active');
            }
        });
        
        // Close suggestions on blur
        searchInput.addEventListener('blur', () => {
            setTimeout(() => suggestions.classList.remove('active'), 200);
        });
    }
    
    if (searchButton) {
        searchButton.addEventListener('click', performSearch);
    }
    
    if (searchInput) {
        searchInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') performSearch();
        });
    }
}

function selectSuggestion(product) {
    document.querySelector('.search-box input').value = product;
    document.querySelector('.search-suggestions').classList.remove('active');
    performSearch();
}

function performSearch() {
    const query = document.querySelector('.search-box input').value.trim();
    if (query) {
        modal.open(`
            <div class="search-results">
                <h2><i class="fas fa-search"></i> Kết quả tìm kiếm: "${query}"</h2>
                <div class="results-grid">
                    <div class="result-item">
                        <div class="result-image placeholder-image">
                            <i class="fas fa-image"></i>
                        </div>
                        <h4>${query}</h4>
                        <p class="result-price">150.000đ</p>
                        <button class="btn-small" onclick="cart.addItem({id: 'search-1', name: '${query}', price: 150000}); modal.close();">
                            Thêm vào giỏ
                        </button>
                    </div>
                </div>
                <p class="search-note">* Đây là kết quả mẫu. Tính năng tìm kiếm đầy đủ cần kết nối backend.</p>
            </div>
        `);
    }
}

// ===== Location Selector =====
function initLocationSelector() {
    const locationSelect = document.getElementById('location');
    
    if (locationSelect) {
        // Set saved location
        locationSelect.value = appState.location;
        
        locationSelect.addEventListener('change', (e) => {
            const location = e.target.value;
            const locationNames = {
                'hcm': 'Hồ Chí Minh',
                'hn': 'Hà Nội', 
                'dn': 'Đà Nẵng'
            };
            
            appState.location = location;
            saveState();
            showToast(`Đã đổi khu vực: ${locationNames[location]}`);
        });
    }
}

// ===== Phone Call Button =====
function initPhoneButton() {
    const phoneBtn = document.querySelector('.phone');
    
    if (phoneBtn) {
        phoneBtn.style.cursor = 'pointer';
        phoneBtn.addEventListener('click', () => {
            modal.open(`
                <div class="contact-modal">
                    <h2><i class="fas fa-phone-alt"></i> Liên hệ với chúng tôi</h2>
                    <div class="contact-options">
                        <a href="tel:0888151618" class="contact-option">
                            <i class="fas fa-phone"></i>
                            <span>Gọi điện: 088.815.1618</span>
                        </a>
                        <a href="https://zalo.me/0888151618" target="_blank" class="contact-option zalo">
                            <i class="fas fa-comment-dots"></i>
                            <span>Chat Zalo</span>
                        </a>
                        <a href="mailto:info@dacsanviet.vn" class="contact-option email">
                            <i class="fas fa-envelope"></i>
                            <span>Email: info@dacsanviet.vn</span>
                        </a>
                    </div>
                    <div class="working-hours">
                        <h4><i class="fas fa-clock"></i> Giờ làm việc</h4>
                        <p>Thứ 2 - Chủ nhật: 8:00 - 22:00</p>
                    </div>
                </div>
            `);
        });
    }
}

// ===== Category Cards =====
function initCategoryCards() {
    document.querySelectorAll('.category-card').forEach(card => {
        card.addEventListener('click', () => {
            const categoryName = card.querySelector('h3').textContent;
            showToast(`Đang xem danh mục: ${categoryName}`, 'info');
            // In real app, this would navigate to category page
        });
    });
}

// ===== Banner Click =====
function initBanners() {
    document.querySelectorAll('.banner-item').forEach((banner, index) => {
        banner.addEventListener('click', () => {
            showToast(`Xem chi tiết khuyến mãi ${index + 1}`, 'info');
        });
    });
}



// ===== Back to Top Button =====
function initBackToTop() {
    const backToTopBtn = document.getElementById('backToTop');
    
    if (backToTopBtn) {
        window.addEventListener('scroll', () => {
            if (window.scrollY > 300) {
                backToTopBtn.classList.add('visible');
            } else {
                backToTopBtn.classList.remove('visible');
            }
        });
        
        backToTopBtn.addEventListener('click', () => {
            window.scrollTo({ top: 0, behavior: 'smooth' });
        });
    }
}

// ===== Hero Banner Slider =====
function initHeroSlider() {
    const slides = document.querySelectorAll('.hero-slide');
    const dots = document.querySelectorAll('.hero-dots .dot');
    const prevBtn = document.querySelector('.hero-prev');
    const nextBtn = document.querySelector('.hero-next');
    let currentSlide = 0;
    let autoSlideInterval;

    if (slides.length === 0) return;

    function showSlide(index) {
        // Handle wrap around
        if (index >= slides.length) index = 0;
        if (index < 0) index = slides.length - 1;
        
        // Update slides
        slides.forEach(slide => slide.classList.remove('active'));
        slides[index].classList.add('active');
        
        // Update dots
        dots.forEach(dot => dot.classList.remove('active'));
        if (dots[index]) dots[index].classList.add('active');
        
        currentSlide = index;
    }

    function nextSlide() {
        showSlide(currentSlide + 1);
    }

    function prevSlide() {
        showSlide(currentSlide - 1);
    }

    function startAutoSlide() {
        autoSlideInterval = setInterval(nextSlide, 5000);
    }

    function stopAutoSlide() {
        clearInterval(autoSlideInterval);
    }

    // Arrow buttons
    if (prevBtn) {
        prevBtn.addEventListener('click', () => {
            prevSlide();
            stopAutoSlide();
            startAutoSlide();
        });
    }

    if (nextBtn) {
        nextBtn.addEventListener('click', () => {
            nextSlide();
            stopAutoSlide();
            startAutoSlide();
        });
    }

    // Dot navigation
    dots.forEach((dot, index) => {
        dot.addEventListener('click', () => {
            showSlide(index);
            stopAutoSlide();
            startAutoSlide();
        });
    });

    // Start auto slide
    startAutoSlide();

    // Pause on hover
    const heroSection = document.querySelector('.hero');
    if (heroSection) {
        heroSection.addEventListener('mouseenter', stopAutoSlide);
        heroSection.addEventListener('mouseleave', startAutoSlide);
    }
}

// ===== Scroll Animations =====
function initScrollAnimations() {
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('animate-in');
            }
        });
    }, { threshold: 0.1 });
    
    document.querySelectorAll('.menu-card, .featured-card, .category-card, .why-us-card').forEach(card => {
        card.classList.add('animate-ready');
        observer.observe(card);
    });
}

// ===== Navigation Active State =====
function initNavigation() {
    const navLinks = document.querySelectorAll('.nav-menu a');
    
    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            navLinks.forEach(l => l.classList.remove('active'));
            link.classList.add('active');
        });
    });
}



// ===== Initialize All =====
document.addEventListener('DOMContentLoaded', () => {
    initProductCards();
    initCategoryMenu();
    initSearch();
    initLocationSelector();
    initPhoneButton();
    initCategoryCards();
    initBanners();

    initBackToTop();
    initHeroSlider();
    initScrollAnimations();
    initNavigation();

    
    console.log('%c🍜 Đặc Sản Việt - Hương Vị Quê Hương', 'font-size: 24px; color: #c62828; font-weight: bold;');
    console.log('%cWebsite được tạo với ❤️', 'font-size: 14px; color: #666;');
});
