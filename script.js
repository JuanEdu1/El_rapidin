// Configuración
const WHATSAPP_NUMBER = "573104323019"; // o 573124879250, usamos el de wa.me indicado en instrucciones pero con formato internacional
const FORMATTER = new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0
});

// Base de datos de productos
const menuData = [
    {
        id: 1,
        name: "SENCILLITO",
        description: "Hamburguesa con todos los ingredientes base. Incluye gaseosa 250ml Postobón a elección.",
        price: 12000,
        category: "combos",
        image: "Rapidin/Sencillito.jpeg",
        hasSoda: true,
        hasFries: false
    },
    {
        id: 2,
        name: "INFALTABLE",
        description: "Hamburguesa con todos los ingredientes base, papas fritas y gaseosa 250ml Postobón a elección.",
        price: 15000,
        category: "combos",
        image: "Rapidin/Infaltable.jpeg",
        hasSoda: true,
        hasFries: true
    },
    {
        id: 3,
        name: "BIEN CARGADO",
        description: "Doble carne de res 150g c/u, doble queso, lechuga crespa, tomate fresco, cebolla caramelizada y piña caramelizada. Incluye gaseosa 250ml Postobón a elección.",
        price: 20000,
        category: "combos",
        image: "Rapidin/Bien cargado.jpeg",
        hasSoda: true,
        hasFries: false
    },
    {
        id: 4,
        name: "EL PATRÓN",
        description: "Doble carne de res, doble queso, ingredientes base, papas fritas y gaseosa 250ml Postobón a elección.",
        price: 23000,
        category: "combos",
        image: "",
        hasSoda: true,
        hasFries: true
    },
    {
        id: 5,
        name: "EL SUPREMO",
        description: "Lo máximo del menú. Doble carne, doble queso, tocineta crocante, ingredientes base, papas fritas y gaseosa 250ml Postobón a elección.",
        price: 25000,
        category: "combos",
        image: "Rapidin/IMG PRINCIPAL.jpeg",
        hasSoda: true,
        hasFries: true
    },
    {
        id: 6,
        name: "AHUMADITA",
        description: "Hamburguesa con ingredientes base más tocineta ahumada crocante. Incluye gaseosa 250ml Postobón a elección.",
        price: 15000,
        category: "combos",
        image: "",
        hasSoda: true,
        hasFries: false
    },
    {
        id: 7,
        name: "TOCHI-PAPA",
        description: "Hamburguesa con ingredientes base, tocineta ahumada y papas fritas. Incluye gaseosa 250ml Postobón a elección.",
        price: 17000,
        category: "combos",
        image: "",
        hasSoda: true,
        hasFries: true
    }
];

// Estado de la aplicación
let cart = [];
let currentCustomizingId = null; // Guardar ID de hamburguesa en proceso

// Elementos del DOM
const menuGrid = document.getElementById('menu-grid');
const filterBtns = document.querySelectorAll('.filter-btn');
const cartIcon = document.getElementById('cart-icon');
const cartBadge = document.getElementById('cart-badge');
const cartSidebar = document.getElementById('cart-sidebar');
const cartOverlay = document.getElementById('cart-overlay');
const btnCloseCart = document.getElementById('btn-close-cart');
const cartItemsContainer = document.getElementById('cart-items-container');
const cartSubtotal = document.getElementById('cart-subtotal');
const cartTotal = document.getElementById('cart-total');
const btnCheckout = document.getElementById('btn-checkout');
const toast = document.getElementById('toast');
const header = document.getElementById('header');

// Customization Modal Elements
const customModal = document.getElementById('custom-modal');
const customModalOverlay = document.getElementById('custom-modal-overlay');
const btnCloseModal = document.getElementById('btn-close-modal');
const modalStep1 = document.getElementById('modal-step-1');
const modalStep2 = document.getElementById('modal-step-2');
const modalFooter1 = document.getElementById('modal-footer-step-1');
const modalFooter2 = document.getElementById('modal-footer-step-2');
const btnNextStep = document.getElementById('btn-next-step');
const btnPrevStep = document.getElementById('btn-prev-step');
const btnConfirmAdd = document.getElementById('btn-confirm-add');
const drinkErrorMsg = document.getElementById('drink-error');
const modalTotalPrice = document.getElementById('modal-total-price');

// Selectors for inputs
const ingredientChecks = document.querySelectorAll('input[name="ingredient"]');
const sauceChecks = document.querySelectorAll('input[name="sauce"]');
const sinSalsasCheck = document.getElementById('sin-salsas');
const baseDrinkRadios = document.querySelectorAll('input[name="base_drink"]');
const drinkSizeRadios = document.querySelectorAll('input[name="drink_size"]');
const friesSizeRadios = document.querySelectorAll('input[name="fries_size"]');

// Inicializar
document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('current-year').textContent = new Date().getFullYear();
    renderMenu('all');
    setupScrollAnimations();
});

// Efecto scroll en el header
window.addEventListener('scroll', () => {
    if (window.scrollY > 50) {
        header.classList.add('scrolled');
    } else {
        header.classList.add('scrolled'); // mantengo en nav un look unificado
    }
});
// Aplicarlo inicialmente
header.classList.add('scrolled');

// Renderizar Menú
function renderMenu(category) {
    menuGrid.innerHTML = '';

    const filteredData = category === 'all'
        ? menuData
        : menuData.filter(item => item.category === category);

    filteredData.forEach(item => {
        const card = document.createElement('div');
        card.className = 'menu-card animate-up in-view';

        const sodaBadge = item.hasSoda ? '<div class="badge soda-badge">🥤 Gaseosa incluida</div>' : '';
        const friesBadge = item.hasFries ? '<div class="badge fries-badge">🍟 Papas incluidas</div>' : '';
        const badgesHtml = `<div class="badges-container">${sodaBadge}${friesBadge}</div>`;

        card.innerHTML = `
            <div class="menu-card-img-container" style="position: relative;">
                <img src="${item.image}" alt="${item.name}" class="menu-card-img" loading="lazy">
                ${badgesHtml}
            </div>
            <div class="menu-card-content">
                <h3 class="menu-card-title">${item.name}</h3>
                <p class="menu-card-desc">${item.description}</p>
                <div class="menu-card-footer">
                    <span class="menu-card-price">${FORMATTER.format(item.price)}</span>
                    <button class="btn-add" onclick="addToCart(${item.id})" title="Agregar al pedido">
                        <i class="fa-solid fa-plus"></i>
                    </button>
                </div>
            </div>
        `;
        menuGrid.appendChild(card);
    });
}

// Sistema de Filtros
filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        // Remover clase active de todos
        filterBtns.forEach(b => b.classList.remove('active'));
        // Añadir al clickeado
        btn.classList.add('active');

        const filter = btn.getAttribute('data-filter');
        renderMenu(filter);
    });
});

// Toggle Carrito
function toggleCart() {
    cartSidebar.classList.toggle('active');
    cartOverlay.classList.toggle('active');
}

cartIcon.addEventListener('click', toggleCart);
btnCloseCart.addEventListener('click', toggleCart);
cartOverlay.addEventListener('click', toggleCart);

// --- Lógica del Modal de Personalización ---

function openCustomModal(productId) {
    currentCustomizingId = productId;
    const baseProduct = menuData.find(item => item.id === productId);

    // Toggle fries section
    const friesSection = document.getElementById('fries-upgrade-section');
    if (friesSection) {
        friesSection.style.display = baseProduct.hasFries ? 'block' : 'none';
    }

    // Resetear formulario
    ingredientChecks.forEach(cb => cb.checked = true); // Por defecto marcados
    sauceChecks.forEach(cb => cb.checked = false); // Por defecto desmarcados
    if (sinSalsasCheck) sinSalsasCheck.checked = false;
    baseDrinkRadios.forEach(r => r.checked = false); // Gaseosa base vacía
    drinkErrorMsg.style.display = 'none';

    // Resetear Paso 2
    drinkSizeRadios.forEach(r => {
        if (r.value === '250ml') r.checked = true;
    });
    friesSizeRadios.forEach(r => {
        if (r.value === '90g') r.checked = true;
    });

    // Resetear a Paso 1
    goToStep(1);

    // Actualizar precio base visible en el botón del paso 2
    updateModalPricePreview();

    // Mostrar
    customModalOverlay.classList.add('active');
    customModal.classList.add('active');
}

function closeCustomModal() {
    customModalOverlay.classList.remove('active');
    customModal.classList.remove('active');
    setTimeout(() => {
        currentCustomizingId = null;
    }, 400); // limpiar después de la transición
}

function goToStep(step) {
    if (step === 2) {
        // Validación: Necesita elegir bebida
        let drinkSelected = false;
        baseDrinkRadios.forEach(r => {
            if (r.checked) drinkSelected = true;
        });

        if (!drinkSelected) {
            drinkErrorMsg.style.display = 'block';
            return;
        }
        drinkErrorMsg.style.display = 'none';

        modalStep1.classList.remove('active');
        modalFooter1.classList.remove('active');
        modalStep2.classList.add('active');
        modalFooter2.classList.add('active');
    } else {
        modalStep2.classList.remove('active');
        modalFooter2.classList.remove('active');
        modalStep1.classList.add('active');
        modalFooter1.classList.add('active');
    }
}

function updateModalPricePreview() {
    if (!currentCustomizingId) return;
    const baseProduct = menuData.find(item => item.id === currentCustomizingId);
    let extraPrice = 0;

    drinkSizeRadios.forEach(r => {
        if (r.checked) extraPrice += parseInt(r.getAttribute('data-price'));
    });
    friesSizeRadios.forEach(r => {
        if (r.checked) extraPrice += parseInt(r.getAttribute('data-price'));
    });

    const total = baseProduct.price + extraPrice;
    modalTotalPrice.textContent = `- ${FORMATTER.format(total)}`;
}

// Eventos de Navegación del Modal
btnCloseModal.addEventListener('click', closeCustomModal);
customModalOverlay.addEventListener('click', closeCustomModal);
btnNextStep.addEventListener('click', () => goToStep(2));
btnPrevStep.addEventListener('click', () => goToStep(1));

// Actualizar preview de precio si cambia tamaño de agrandos
drinkSizeRadios.forEach(r => r.addEventListener('change', updateModalPricePreview));
friesSizeRadios.forEach(r => r.addEventListener('change', updateModalPricePreview));

// Mutuamente excluyentes la opción "Sin salsas" y las salsas individuales
if (sinSalsasCheck) {
    sinSalsasCheck.addEventListener('change', (e) => {
        if (e.target.checked) {
            sauceChecks.forEach(cb => cb.checked = false);
        }
    });

    sauceChecks.forEach(cb => {
        cb.addEventListener('change', (e) => {
            if (e.target.checked && sinSalsasCheck.checked) {
                sinSalsasCheck.checked = false;
            }
        });
    });
}

// Confirmar Personalización y Agregar al Carrito
btnConfirmAdd.addEventListener('click', () => {
    if (!currentCustomizingId) return;
    const baseProduct = menuData.find(item => item.id === currentCustomizingId);

    // Recopilar personalizaciones
    const missingIngredients = [];
    // Todos están por defecto, chequeamos los desmarcados
    ingredientChecks.forEach(cb => {
        if (!cb.checked) missingIngredients.push(`Sin ${cb.value.toLowerCase()}`);
    });

    const addedSauces = [];
    if (sinSalsasCheck && sinSalsasCheck.checked) {
        addedSauces.push("Sin salsas extras");
    } else {
        sauceChecks.forEach(cb => {
            if (cb.checked) addedSauces.push(`Con ${cb.value.toLowerCase()}`);
        });
    }

    let selectedDrink = "";
    baseDrinkRadios.forEach(r => {
        if (r.checked) selectedDrink = r.value;
    });

    let drinkSize = "250ml";
    let extraPrice = 0;
    drinkSizeRadios.forEach(r => {
        if (r.checked) {
            drinkSize = r.value;
            extraPrice += parseInt(r.getAttribute('data-price'));
        }
    });

    let friesSize = "90g";
    friesSizeRadios.forEach(r => {
        if (r.checked) {
            friesSize = r.value;
            extraPrice += parseInt(r.getAttribute('data-price'));
        }
    });

    // Construir String descriptivo
    const features = [];
    if (missingIngredients.length > 0) features.push(missingIngredients.join(', '));
    if (addedSauces.length > 0) features.push(addedSauces.join(', '));
    features.push(`${selectedDrink} ${drinkSize}`);
    if (baseProduct.hasFries) {
        features.push(`Papas ${friesSize}`);
    }

    const customString = features.join(', ');

    // Crear un identificador único que incluya la personalización
    // usamos hash simple o btoa para hacerlo string y corto
    const customHash = btoa(unescape(encodeURIComponent(customString)));
    const uniqueCartId = `${baseProduct.id}_${customHash}`;

    // Buscar si ya existe ESTA MISMA configuración exacta
    const existingItem = cart.find(item => item.uniqueId === uniqueCartId);

    if (existingItem) {
        existingItem.quantity += 1;
    } else {
        cart.push({
            ...baseProduct,
            uniqueId: uniqueCartId,
            quantity: 1,
            customString: customString,
            extraPrice: extraPrice,
            finalPrice: baseProduct.price + extraPrice
        });
    }

    updateCart();
    closeCustomModal();
    showToast();

    cartIcon.style.transform = 'scale(1.2)';
    setTimeout(() => {
        cartIcon.style.transform = '';
    }, 200);
});


// --- Funcionalidad General del Carrito ---

window.addToCart = function (id) {
    const product = menuData.find(item => item.id === id);
    if (!product) return;

    // Si es hamburguesa o un combo que requiere personalización
    if (product.category === 'hamburguesas' || product.category === 'combos') {
        openCustomModal(id);
        return;
    }

    // Para combos y bebidas, usar "uniqueId" igual a su "id" normal
    const uniqueCartId = `${id}_default`;

    const existingItem = cart.find(item => item.uniqueId === uniqueCartId);

    if (existingItem) {
        existingItem.quantity += 1;
    } else {
        cart.push({
            ...product,
            uniqueId: uniqueCartId,
            quantity: 1,
            extraPrice: 0,
            finalPrice: product.price
        });
    }

    updateCart();
    showToast();

    // Pequeña animación en el icono del carrito
    cartIcon.style.transform = 'scale(1.2)';
    setTimeout(() => {
        cartIcon.style.transform = '';
    }, 200);
};

window.updateQuantity = function (uniqueId, change) {
    const itemIndex = cart.findIndex(item => item.uniqueId === uniqueId);

    if (itemIndex > -1) {
        cart[itemIndex].quantity += change;

        if (cart[itemIndex].quantity <= 0) {
            cart.splice(itemIndex, 1);
        }

        updateCart();
    }
};

function updateCart() {
    // Actualizar Badge
    const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
    cartBadge.textContent = totalItems;

    if (totalItems > 0) {
        cartBadge.style.display = 'flex';
        btnCheckout.disabled = false;
        btnCheckout.style.opacity = '1';
    } else {
        btnCheckout.disabled = true;
        btnCheckout.style.opacity = '0.5';
    }

    // Renderizar Items
    if (cart.length === 0) {
        cartItemsContainer.innerHTML = `
            <div class="cart-empty">
                <i class="fa-solid fa-cart-arrow-down"></i>
                <p>Tu carrito está vacío</p>
                <p style="font-size: 14px;">¡Agrega algo delicioso del menú!</p>
            </div>
        `;
    } else {
        cartItemsContainer.innerHTML = '';
        cart.forEach(item => {
            const el = document.createElement('div');
            el.className = 'cart-item';

            // Si hay personalización, la mostramos chiquitica debajo
            const customDetailsHTML = item.customString
                ? `<div class="cart-item-customization">${item.customString}</div>`
                : '';

            el.innerHTML = `
                <img src="${item.image}" alt="${item.name}" class="cart-item-img">
                <div class="cart-item-info">
                    <h4 class="cart-item-title">${item.name}</h4>
                    ${customDetailsHTML}
                    <div class="cart-item-price">${FORMATTER.format(item.finalPrice * item.quantity)}</div>
                </div>
                <div class="cart-item-controls">
                    <button class="qty-btn" onclick="updateQuantity('${item.uniqueId}', -1)">
                        <i class="fa-solid fa-minus"></i>
                    </button>
                    <span class="qty-val">${item.quantity}</span>
                    <button class="qty-btn" onclick="updateQuantity('${item.uniqueId}', 1)">
                        <i class="fa-solid fa-plus"></i>
                    </button>
                </div>
            `;
            cartItemsContainer.appendChild(el);
        });
    }

    // Calcular y Mostrar Totales
    const subtotal = cart.reduce((sum, item) => sum + (item.finalPrice * item.quantity), 0);
    cartSubtotal.textContent = FORMATTER.format(subtotal);
    cartTotal.textContent = FORMATTER.format(subtotal);
}

// Mostrar Notificación Toast
let toastTimeout;
function showToast() {
    clearTimeout(toastTimeout);
    toast.classList.add('show');

    toastTimeout = setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

// Checkout y WhatsApp Formatter
btnCheckout.addEventListener('click', () => {
    if (cart.length === 0) return;

    let orderText = `*¡Hola El Rapidin Express!* 🍔🍟\nQuiero hacer el siguiente pedido:\n\n`;

    let total = 0;
    cart.forEach(item => {
        const subtotal = item.finalPrice * item.quantity;
        total += subtotal;
        orderText += `🔸 *${item.quantity}x ${item.name}*\n`;
        if (item.customString) {
            orderText += `   _${item.customString}_\n`;
        }
        orderText += `   ${FORMATTER.format(item.finalPrice)} c/u = ${FORMATTER.format(subtotal)}\n\n`;
    });

    orderText += `\n*Subtotal de productos:* ${FORMATTER.format(total)}\n`;
    orderText += `_(El valor del domicilio se añade según mi ubicación)_\n\n`;
    orderText += `*Mis datos para el envío son:*\n`;
    orderText += `📍 Dirección: \n`;
    orderText += `📝 Nombre: \n`;
    orderText += `💳 Medio de pago: (Efectivo / Transferencia)\n\n`;
    orderText += `¡Gracias!`;

    const whatsappUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(orderText)}`;
    window.open(whatsappUrl, '_blank');
});

// Scroll Animations (Intersection Observer)
function setupScrollAnimations() {
    const observerOptions = {
        root: null,
        rootMargin: '0px',
        threshold: 0.1
    };

    const observer = new IntersectionObserver((entries, observer) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('in-view');
                // Opcional: observer.unobserve(entry.target); para animar solo una vez
            }
        });
    }, observerOptions);

    const animElements = document.querySelectorAll('.animate-up');
    animElements.forEach(el => observer.observe(el));
}
