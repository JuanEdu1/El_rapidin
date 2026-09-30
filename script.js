'use strict';

// Configuración
const WHATSAPP_NUMBER = "573104323019"; // o 573124879250, usamos el de wa.me indicado en instrucciones pero con formato internacional
const FORMATTER = new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0
});
const PLACEHOLDER_IMG = 'Rapidin/Logo a color el rapidin.png'; // para productos aún sin foto
const CART_STORAGE_KEY = 'rapidin_cart_v1';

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

// =====================================================================
// Motor de movimiento (principios de Apple, "Designing Fluid Interfaces")
// =====================================================================

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const compactLayout = window.matchMedia('(max-width: 640px)');

// Spring con los dos parámetros de diseño de Apple:
//   damping  → 1 = sin rebote (por defecto); < 1 rebota (solo tras un gesto con impulso)
//   response → qué tan rápido llega, en segundos (no es una duración fija)
// Siempre parte del valor actual en pantalla, así que se puede interrumpir en cualquier momento.
function animateSpring({ from, to, velocity = 0, damping = 1, response = 0.35, precision = 0.5, onUpdate, onComplete }) {
    const stiffness = Math.pow((2 * Math.PI) / response, 2);
    const friction = (4 * Math.PI * damping) / response;
    let value = from;
    let speed = velocity;
    let last = performance.now();
    let frame = 0;
    let running = true;

    const tick = (now) => {
        const dt = Math.min((now - last) / 1000, 1 / 30);
        last = now;
        // Sub-pasos para una integración estable a cualquier tasa de refresco
        const steps = Math.max(1, Math.ceil(dt * 240));
        const h = dt / steps;
        for (let i = 0; i < steps; i++) {
            speed += (-stiffness * (value - to) - friction * speed) * h;
            value += speed * h;
        }
        if (Math.abs(speed) < precision * 10 && Math.abs(value - to) < precision) {
            running = false;
            onUpdate(to);
            if (onComplete) onComplete();
            return;
        }
        onUpdate(value);
        frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);

    return {
        stop() {
            if (running) {
                running = false;
                cancelAnimationFrame(frame);
            }
        }
    };
}

// Fundido corto para "reducir movimiento": sin desplazamientos ni rebotes
function animateFade({ from, to, duration = 180, onUpdate, onComplete }) {
    const start = performance.now();
    let frame = 0;
    let running = true;

    const tick = (now) => {
        const t = Math.min(1, (now - start) / duration);
        onUpdate(from + (to - from) * (t * (2 - t)));
        if (t < 1) {
            frame = requestAnimationFrame(tick);
        } else {
            running = false;
            if (onComplete) onComplete();
        }
    };
    frame = requestAnimationFrame(tick);

    return {
        stop() {
            if (running) {
                running = false;
                cancelAnimationFrame(frame);
            }
        }
    };
}

// Proyección de momentum: a dónde llegaría el gesto si siguiera desacelerando (función de Apple)
function project(velocity, decelerationRate = 0.998) {
    return (velocity / 1000) * decelerationRate / (1 - decelerationRate);
}

// Resistencia progresiva al pasar un límite, en vez de un tope duro
function rubberband(overshoot, dimension, constant = 0.55) {
    return (overshoot * dimension * constant) / (dimension + constant * Math.abs(overshoot));
}

function releaseVelocity(samples, releaseTime) {
    if (samples.length < 2) return 0;
    const first = samples[0];
    const last = samples[samples.length - 1];
    if (releaseTime - last.t > 80) return 0; // el dedo se quedó quieto antes de soltar
    const dt = (last.t - first.t) / 1000;
    return dt > 0 ? (last.p - first.p) / dt : 0;
}

function haptic(pattern) {
    try {
        if (navigator.vibrate) navigator.vibrate(pattern);
    } catch (_) { /* no disponible */ }
}

// =====================================================================
// Hojas: panel lateral (escritorio), hoja inferior arrastrable (móvil)
// o diálogo centrado que nace del elemento tocado.
// =====================================================================

const openSheets = [];
let scrollLocks = 0;

function lockScroll(lock) {
    scrollLocks = Math.max(0, scrollLocks + (lock ? 1 : -1));
    document.documentElement.classList.toggle('scroll-locked', scrollLocks > 0);
}

function createSheet({ panel, scrim, dragArea, desktopMode = 'right', onOpen, onClosed }) {
    let mode = desktopMode;
    let size = 1;      // distancia entre abierto (0) y cerrado (size)
    let pos = 0;       // posición actual en pantalla
    let fade = 1;      // opacidad extra usada con "reducir movimiento"
    let isOpen = false;
    let locked = false;
    let anim = null;
    let drag = null;
    let returnFocus = null;

    const resolveMode = () => (compactLayout.matches ? 'bottom' : desktopMode);
    const measure = () => {
        if (mode === 'center') return 100;
        return (mode === 'bottom' ? panel.offsetHeight : panel.offsetWidth) + 16;
    };
    const axis = (e) => (mode === 'bottom' ? e.clientY : e.clientX);

    function render(p) {
        pos = p;
        const progress = Math.min(1, Math.max(0, 1 - p / size));
        if (mode === 'bottom') {
            panel.style.transform = `translate3d(0, ${p}px, 0)`;
            panel.style.opacity = fade;
        } else if (mode === 'right') {
            panel.style.transform = `translate3d(${p}px, 0, 0)`;
            panel.style.opacity = fade;
        } else {
            panel.style.transform = `scale(${0.92 + 0.08 * progress})`;
            panel.style.opacity = progress * fade;
        }
        // El scrim sigue al panel cuadro a cuadro, también durante el arrastre
        scrim.style.opacity = progress * fade;
    }

    function applyMode() {
        mode = resolveMode();
        panel.classList.remove('sheet--bottom', 'sheet--right', 'sheet--center');
        panel.classList.add(`sheet--${mode}`);
        size = measure();
    }

    // El diálogo crece desde el elemento que lo abrió (consistencia espacial)
    function setOrigin(originEl) {
        panel.style.transformOrigin = '';
        if (mode !== 'center' || !originEl) return;
        const t = originEl.getBoundingClientRect();
        panel.style.transform = 'none';
        const p = panel.getBoundingClientRect();
        panel.style.transformOrigin = `${t.left + t.width / 2 - p.left}px ${t.top + t.height / 2 - p.top}px`;
    }

    function finishClose() {
        anim = null;
        drag = null;
        panel.hidden = true;
        scrim.hidden = true;
        panel.classList.remove('is-dragging');
        const index = openSheets.indexOf(api);
        if (index > -1) openSheets.splice(index, 1);
        if (locked) {
            locked = false;
            lockScroll(false);
        }
        if (returnFocus && document.contains(returnFocus)) returnFocus.focus({ preventScroll: true });
        if (onClosed) onClosed();
    }

    function animateTo(target, velocity = 0, damping = 1) {
        if (anim) anim.stop();
        const done = () => {
            anim = null;
            if (!isOpen) finishClose();
        };

        if (reducedMotion.matches) {
            if (target === 0) render(0);
            anim = animateFade({
                from: fade,
                to: target === 0 ? 1 : 0,
                onUpdate: (f) => { fade = f; render(pos); },
                onComplete: done
            });
            return;
        }

        fade = 1;
        anim = animateSpring({
            from: pos,
            to: target,
            velocity,
            damping,
            response: mode === 'center' ? 0.3 : 0.4,
            onUpdate: render,
            onComplete: done
        });
    }

    function open(trigger, originEl = trigger) {
        const fresh = panel.hidden;
        isOpen = true;
        if (fresh) {
            returnFocus = trigger || document.activeElement;
            panel.hidden = false;
            scrim.hidden = false;
            applyMode();
            setOrigin(originEl);
            fade = reducedMotion.matches ? 0 : 1;
            render(reducedMotion.matches ? 0 : size);
            openSheets.push(api);
            if (!locked) {
                locked = true;
                lockScroll(true);
            }
            panel.focus({ preventScroll: true });
        }
        // Si se estaba cerrando, continúa desde donde está: sin saltos
        animateTo(0);
        if (onOpen) onOpen();
    }

    function close() {
        if (panel.hidden || !isOpen) return;
        isOpen = false;
        if (mode !== 'center') size = measure();
        animateTo(size);
    }

    function trapFocus(e) {
        const focusables = [...panel.querySelectorAll('button:not([disabled]), [href], input:not([disabled]), [tabindex]:not([tabindex="-1"])')]
            .filter((el) => el.offsetParent !== null);
        if (!focusables.length) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && (document.activeElement === first || document.activeElement === panel)) {
            e.preventDefault();
            last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
            e.preventDefault();
            first.focus();
        }
    }

    // --- Arrastre 1:1 con histéresis, rubber-band, velocidad y proyección ---
    if (dragArea) {
        dragArea.addEventListener('pointerdown', (e) => {
            if (mode === 'center' || panel.hidden || e.button !== 0) return;
            if (e.target.closest('button, a, input, label')) return;
            size = measure();
            drag = { id: e.pointerId, origin: axis(e), startPos: pos, active: false, samples: [] };
            // Atrapar la hoja en pleno vuelo: se detiene donde está y sigue al dedo
            if (anim) {
                anim.stop();
                anim = null;
            }
            dragArea.setPointerCapture(e.pointerId);
        });

        dragArea.addEventListener('pointermove', (e) => {
            if (!drag || e.pointerId !== drag.id) return;
            const delta = axis(e) - drag.origin;
            if (!drag.active) {
                if (Math.abs(delta) < 10) return; // confirmar intención antes de mover
                drag.active = true;
                drag.origin += Math.sign(delta) * 10; // sin salto al superar el umbral
                panel.classList.add('is-dragging');
            }
            const raw = drag.startPos + (axis(e) - drag.origin); // respeta el punto donde se agarró
            render(raw < 0 ? rubberband(raw, size) : raw);
            drag.samples.push({ t: e.timeStamp, p: raw });
            while (drag.samples.length > 2 && drag.samples[0].t < e.timeStamp - 100) drag.samples.shift();
        });

        const endDrag = (e) => {
            if (!drag || e.pointerId !== drag.id) return;
            const { active, samples } = drag;
            drag = null;
            panel.classList.remove('is-dragging');
            if (!active) {
                animateTo(isOpen ? 0 : size);
                return;
            }
            const velocity = releaseVelocity(samples, e.timeStamp);
            // Decidir con el punto proyectado, no con el punto donde se soltó
            if (pos + project(velocity) > size / 2) {
                isOpen = false;
                animateTo(size, velocity, 1);
            } else {
                isOpen = true;
                animateTo(0, velocity, Math.abs(velocity) > 300 ? 0.8 : 1);
            }
        };
        dragArea.addEventListener('pointerup', endDrag);
        dragArea.addEventListener('pointercancel', endDrag);
    }

    scrim.addEventListener('click', close);

    // Si cambia el layout con la hoja abierta (rotación, redimensionar), reacomodar
    compactLayout.addEventListener('change', () => {
        if (panel.hidden) return;
        if (anim) anim.stop();
        if (!isOpen) {
            finishClose();
            return;
        }
        applyMode();
        panel.style.transformOrigin = '';
        fade = 1;
        render(0);
    });

    const api = { open, close, trapFocus, get isOpen() { return isOpen; } };
    return api;
}

document.addEventListener('keydown', (e) => {
    const top = openSheets[openSheets.length - 1];
    if (!top) return;
    if (e.key === 'Escape') {
        e.preventDefault();
        top.close();
    } else if (e.key === 'Tab') {
        top.trapFocus(e);
    }
});

// Safari iOS solo aplica :active si existe un listener de touch
document.addEventListener('touchstart', () => { }, { passive: true });

// =====================================================================
// Estado y elementos del DOM
// =====================================================================

let cart = loadCart();
let currentCustomizingId = null; // Guardar ID de hamburguesa en proceso
let currentStep = 1;

const header = document.getElementById('header');
const menuGrid = document.getElementById('menu-grid');
const filtersEl = document.getElementById('category-filters');
const cartIcon = document.getElementById('cart-icon');
const cartBadge = document.getElementById('cart-badge');
const cartBar = document.getElementById('cart-bar');
const cartBarCount = document.getElementById('cart-bar-count');
const cartBarTotal = document.getElementById('cart-bar-total');
const cartSidebar = document.getElementById('cart-sidebar');
const cartOverlay = document.getElementById('cart-overlay');
const btnCloseCart = document.getElementById('btn-close-cart');
const cartItemsContainer = document.getElementById('cart-items-container');
const cartSubtotal = document.getElementById('cart-subtotal');
const cartTotal = document.getElementById('cart-total');
const btnCheckout = document.getElementById('btn-checkout');
const toast = document.getElementById('toast');
const toastText = document.getElementById('toast-text');

// Customization Modal Elements
const customModal = document.getElementById('custom-modal');
const customModalOverlay = document.getElementById('custom-modal-overlay');
const btnCloseModal = document.getElementById('btn-close-modal');
const modalTitle = document.getElementById('modal-title');
const modalStepLabel = document.getElementById('modal-step-label');
const modalProgress = document.getElementById('modal-progress');
const modalBody = document.getElementById('modal-body');
const modalStep1 = document.getElementById('modal-step-1');
const modalStep2 = document.getElementById('modal-step-2');
const modalFooter1 = document.getElementById('modal-footer-step-1');
const modalFooter2 = document.getElementById('modal-footer-step-2');
const btnNextStep = document.getElementById('btn-next-step');
const btnPrevStep = document.getElementById('btn-prev-step');
const btnConfirmAdd = document.getElementById('btn-confirm-add');
const drinkSection = document.getElementById('drink-section');
const drinkErrorMsg = document.getElementById('drink-error');
const modalTotalPrice = document.getElementById('modal-total-price');

// Selectors for inputs
const ingredientChecks = document.querySelectorAll('input[name="ingredient"]');
const sauceChecks = document.querySelectorAll('input[name="sauce"]');
const sinSalsasCheck = document.getElementById('sin-salsas');
const baseDrinkRadios = document.querySelectorAll('input[name="base_drink"]');
const drinkSizeRadios = document.querySelectorAll('input[name="drink_size"]');
const friesSizeRadios = document.querySelectorAll('input[name="fries_size"]');

const cartSheet = createSheet({
    panel: cartSidebar,
    scrim: cartOverlay,
    dragArea: document.getElementById('cart-drag-area'),
    desktopMode: 'right',
    onOpen: () => setCartExpanded(true),
    onClosed: () => setCartExpanded(false)
});

const modalSheet = createSheet({
    panel: customModal,
    scrim: customModalOverlay,
    dragArea: document.getElementById('modal-drag-area'),
    desktopMode: 'center',
    onClosed: () => { currentCustomizingId = null; }
});

// =====================================================================
// Utilidades
// =====================================================================

function escapeHtml(text) {
    return String(text).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function productImage(item) {
    return item.image || PLACEHOLDER_IMG;
}

function loadCart() {
    try {
        const saved = JSON.parse(localStorage.getItem(CART_STORAGE_KEY) || '[]');
        if (!Array.isArray(saved)) return [];
        return saved.map((entry) => {
            const product = menuData.find((p) => p.id === entry.id);
            if (!product || !(entry.quantity > 0)) return null;
            const extraPrice = Number(entry.extraPrice) || 0;
            return {
                ...product,
                uniqueId: String(entry.uniqueId),
                quantity: Math.floor(entry.quantity),
                customString: entry.customString ? String(entry.customString) : '',
                extraPrice,
                finalPrice: product.price + extraPrice // precio siempre desde el menú vigente
            };
        }).filter(Boolean);
    } catch (_) {
        return [];
    }
}

function saveCart() {
    try {
        const slim = cart.map(({ id, uniqueId, quantity, customString, extraPrice }) => ({ id, uniqueId, quantity, customString, extraPrice }));
        localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(slim));
    } catch (_) { /* almacenamiento no disponible */ }
}

// =====================================================================
// Header: borde de scroll solo cuando hay contenido debajo
// =====================================================================

function onScroll() {
    header.classList.toggle('is-scrolled', window.scrollY > 4);
}
window.addEventListener('scroll', onScroll, { passive: true });

// =====================================================================
// Menú
// =====================================================================

function renderFilters() {
    const categories = [...new Set(menuData.map((item) => item.category))];
    // Con una sola categoría el filtro no aporta nada: se oculta
    if (categories.length < 2) {
        filtersEl.hidden = true;
        return;
    }
    filtersEl.hidden = false;
    filtersEl.innerHTML = ['all', ...categories].map((cat, i) => `
        <button class="filter-btn${i === 0 ? ' active' : ''}" type="button" data-filter="${cat}" aria-pressed="${i === 0}">
            ${cat === 'all' ? 'Todo' : cat.charAt(0).toUpperCase() + cat.slice(1)}
        </button>`).join('');
}

filtersEl.addEventListener('click', (e) => {
    const btn = e.target.closest('.filter-btn');
    if (!btn) return;
    filtersEl.querySelectorAll('.filter-btn').forEach((b) => {
        b.classList.toggle('active', b === btn);
        b.setAttribute('aria-pressed', String(b === btn));
    });
    renderMenu(btn.dataset.filter);
});

function renderMenu(category) {
    const filteredData = category === 'all'
        ? menuData
        : menuData.filter((item) => item.category === category);

    menuGrid.innerHTML = filteredData.map((item) => `
        <article class="menu-card" data-id="${item.id}">
            <div class="menu-card-img-container">
                <img src="${productImage(item)}" alt="${item.image ? item.name : ''}" class="menu-card-img${item.image ? '' : ' is-placeholder'}" loading="lazy" decoding="async">
                <div class="badges-container">
                    ${item.hasSoda ? '<span class="badge soda-badge">🥤 Gaseosa incluida</span>' : ''}
                    ${item.hasFries ? '<span class="badge fries-badge">🍟 Papas incluidas</span>' : ''}
                </div>
            </div>
            <div class="menu-card-content">
                <h3 class="menu-card-title">${item.name}</h3>
                <p class="menu-card-desc">${item.description}</p>
                <div class="menu-card-footer">
                    <span class="menu-card-price">${FORMATTER.format(item.price)}</span>
                    <button class="btn-add" type="button" aria-label="Agregar ${item.name} al pedido">
                        <i class="fa-solid fa-plus" aria-hidden="true"></i>
                    </button>
                </div>
            </div>
        </article>`).join('');
}

// Toda la tarjeta es tocable; el botón + queda como acceso por teclado
menuGrid.addEventListener('click', (e) => {
    const card = e.target.closest('.menu-card');
    if (!card) return;
    const addBtn = card.querySelector('.btn-add');
    addToCart(Number(card.dataset.id), addBtn, e.target.closest('.btn-add') || card);
});

// =====================================================================
// Carrito (apertura)
// =====================================================================

function setCartExpanded(expanded) {
    cartIcon.setAttribute('aria-expanded', String(expanded));
    cartBar.setAttribute('aria-expanded', String(expanded));
}

cartIcon.addEventListener('click', () => cartSheet.open(cartIcon));
cartBar.addEventListener('click', () => cartSheet.open(cartBar));
btnCloseCart.addEventListener('click', () => cartSheet.close());

// =====================================================================
// Lógica del Modal de Personalización
// =====================================================================

function openCustomModal(productId, trigger, originEl) {
    currentCustomizingId = productId;
    const baseProduct = menuData.find((item) => item.id === productId);

    modalTitle.textContent = baseProduct.name;

    // Toggle fries section
    const friesSection = document.getElementById('fries-upgrade-section');
    if (friesSection) friesSection.hidden = !baseProduct.hasFries;

    // Resetear formulario
    ingredientChecks.forEach((cb) => { cb.checked = true; }); // Por defecto marcados
    sauceChecks.forEach((cb) => { cb.checked = false; }); // Por defecto desmarcados
    if (sinSalsasCheck) sinSalsasCheck.checked = false;
    baseDrinkRadios.forEach((r) => { r.checked = false; }); // Gaseosa base vacía
    clearDrinkError();

    // Resetear Paso 2
    drinkSizeRadios.forEach((r) => { r.checked = r.value === '250ml'; });
    friesSizeRadios.forEach((r) => { r.checked = r.value === '90g'; });

    // Resetear a Paso 1
    goToStep(1, { instant: true });

    // Actualizar precio base visible en el botón del paso 2
    updateModalPricePreview();

    modalSheet.open(trigger, originEl);
}

function clearDrinkError() {
    drinkErrorMsg.hidden = true;
    drinkSection.classList.remove('has-error');
}

// Validación en línea: se señala el campo, se lleva la vista hasta él y se enfoca
function validateDrink() {
    const ok = [...baseDrinkRadios].some((r) => r.checked);
    if (ok) {
        clearDrinkError();
        return true;
    }
    drinkErrorMsg.hidden = false;
    drinkSection.classList.add('has-error');
    drinkSection.scrollIntoView({ block: 'center', behavior: reducedMotion.matches ? 'auto' : 'smooth' });
    baseDrinkRadios[0].focus({ preventScroll: true });
    haptic([12, 60, 12]);
    return false;
}

function goToStep(step, { instant = false } = {}) {
    if (step === 2 && !validateDrink()) return;
    if (step === currentStep && !instant) return;

    const entering = step === 2 ? modalStep2 : modalStep1;
    const leaving = step === 2 ? modalStep1 : modalStep2;
    leaving.classList.remove('active');
    entering.classList.add('active');
    modalFooter1.classList.toggle('active', step === 1);
    modalFooter2.classList.toggle('active', step === 2);
    modalProgress.dataset.step = String(step);
    modalStepLabel.textContent = `Paso ${step} de 2`;
    modalBody.scrollTop = 0;
    currentStep = step;

    if (instant) return;

    // Avanzar entra desde la derecha; volver entra desde la izquierda (mismo camino de ida y vuelta)
    const direction = step === 2 ? 1 : -1;
    const keyframes = reducedMotion.matches
        ? [{ opacity: 0 }, { opacity: 1 }]
        : [{ opacity: 0, transform: `translateX(${32 * direction}px)` }, { opacity: 1, transform: 'none' }];
    entering.animate(keyframes, { duration: reducedMotion.matches ? 150 : 320, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });

    // El botón pulsado desaparece: llevar el foco a la acción principal del nuevo paso
    (step === 2 ? btnConfirmAdd : btnNextStep).focus({ preventScroll: true });
}

function updateModalPricePreview() {
    if (!currentCustomizingId) return;
    const baseProduct = menuData.find((item) => item.id === currentCustomizingId);
    let extraPrice = 0;

    drinkSizeRadios.forEach((r) => {
        if (r.checked) extraPrice += parseInt(r.getAttribute('data-price'), 10);
    });
    if (baseProduct.hasFries) {
        friesSizeRadios.forEach((r) => {
            if (r.checked) extraPrice += parseInt(r.getAttribute('data-price'), 10);
        });
    }

    modalTotalPrice.textContent = FORMATTER.format(baseProduct.price + extraPrice);
}

// Eventos de Navegación del Modal
btnCloseModal.addEventListener('click', () => modalSheet.close());
btnNextStep.addEventListener('click', () => goToStep(2));
btnPrevStep.addEventListener('click', () => goToStep(1));

// Al elegir bebida, el error desaparece de inmediato
baseDrinkRadios.forEach((r) => r.addEventListener('change', clearDrinkError));

// Actualizar preview de precio si cambia tamaño de agrandos
drinkSizeRadios.forEach((r) => r.addEventListener('change', updateModalPricePreview));
friesSizeRadios.forEach((r) => r.addEventListener('change', updateModalPricePreview));

// Mutuamente excluyentes la opción "Sin salsas" y las salsas individuales
if (sinSalsasCheck) {
    sinSalsasCheck.addEventListener('change', (e) => {
        if (e.target.checked) {
            sauceChecks.forEach((cb) => { cb.checked = false; });
        }
    });

    sauceChecks.forEach((cb) => {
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
    const baseProduct = menuData.find((item) => item.id === currentCustomizingId);

    // Recopilar personalizaciones
    const missingIngredients = [];
    // Todos están por defecto, chequeamos los desmarcados
    ingredientChecks.forEach((cb) => {
        if (!cb.checked) missingIngredients.push(`Sin ${cb.value.toLowerCase()}`);
    });

    const addedSauces = [];
    if (sinSalsasCheck && sinSalsasCheck.checked) {
        addedSauces.push("Sin salsas extras");
    } else {
        sauceChecks.forEach((cb) => {
            if (cb.checked) addedSauces.push(`Con ${cb.value.toLowerCase()}`);
        });
    }

    let selectedDrink = "";
    baseDrinkRadios.forEach((r) => {
        if (r.checked) selectedDrink = r.value;
    });

    let drinkSize = "250ml";
    let extraPrice = 0;
    drinkSizeRadios.forEach((r) => {
        if (r.checked) {
            drinkSize = r.value;
            extraPrice += parseInt(r.getAttribute('data-price'), 10);
        }
    });

    let friesSize = "90g";
    if (baseProduct.hasFries) {
        friesSizeRadios.forEach((r) => {
            if (r.checked) {
                friesSize = r.value;
                extraPrice += parseInt(r.getAttribute('data-price'), 10);
            }
        });
    }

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
    const customHash = btoa(unescape(encodeURIComponent(customString)));
    const uniqueCartId = `${baseProduct.id}_${customHash}`;

    // Buscar si ya existe ESTA MISMA configuración exacta
    const existingItem = cart.find((item) => item.uniqueId === uniqueCartId);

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
    modalSheet.close();
    celebrateAdd(baseProduct);
});

// =====================================================================
// Funcionalidad General del Carrito
// =====================================================================

function addToCart(id, trigger, originEl) {
    const product = menuData.find((item) => item.id === id);
    if (!product) return;

    // Si es hamburguesa o un combo que requiere personalización
    if (product.category === 'hamburguesas' || product.category === 'combos') {
        openCustomModal(id, trigger, originEl);
        return;
    }

    // Para otros productos, usar "uniqueId" igual a su "id" normal
    const uniqueCartId = `${id}_default`;
    const existingItem = cart.find((item) => item.uniqueId === uniqueCartId);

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
    celebrateAdd(product);
}

function updateQuantity(uniqueId, change) {
    const itemIndex = cart.findIndex((item) => item.uniqueId === uniqueId);
    if (itemIndex === -1) return;

    cart[itemIndex].quantity += change;
    if (cart[itemIndex].quantity <= 0) {
        cart.splice(itemIndex, 1);
    }
    updateCart();
}

cartItemsContainer.addEventListener('click', (e) => {
    const btn = e.target.closest('.qty-btn');
    if (!btn) return;
    const hadFocus = document.activeElement === btn;
    const uid = btn.dataset.uid;
    const change = Number(btn.dataset.change);
    updateQuantity(uid, change);
    // Tras re-renderizar, devolver el foco al mismo control (uso con teclado)
    if (hadFocus) {
        const again = [...cartItemsContainer.querySelectorAll('.qty-btn')]
            .find((b) => b.dataset.uid === uid && Number(b.dataset.change) === change);
        (again || cartSidebar).focus({ preventScroll: true });
    }
});

function updateCart() {
    const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
    const subtotal = cart.reduce((sum, item) => sum + (item.finalPrice * item.quantity), 0);

    // Badge, barra móvil y estado del botón de pedido
    cartBadge.textContent = totalItems;
    cartBadge.hidden = totalItems === 0;
    cartIcon.setAttribute('aria-label', totalItems
        ? `Abrir pedido, ${totalItems} producto${totalItems === 1 ? '' : 's'}`
        : 'Abrir pedido, vacío');
    btnCheckout.disabled = totalItems === 0;
    cartBar.hidden = totalItems === 0;
    document.body.classList.toggle('has-cart-bar', totalItems > 0);
    cartBarCount.textContent = totalItems;
    cartBarTotal.textContent = FORMATTER.format(subtotal);

    // Renderizar Items
    if (cart.length === 0) {
        cartItemsContainer.innerHTML = `
            <div class="cart-empty">
                <i class="fa-solid fa-cart-arrow-down" aria-hidden="true"></i>
                <p>Tu carrito está vacío</p>
                <p class="cart-empty-hint">¡Agrega algo delicioso del menú!</p>
            </div>`;
    } else {
        cartItemsContainer.innerHTML = cart.map((item) => {
            const uid = escapeHtml(item.uniqueId);
            const name = escapeHtml(item.name);
            // Si hay personalización, la mostramos chiquitica debajo
            const customDetailsHTML = item.customString
                ? `<div class="cart-item-customization">${escapeHtml(item.customString)}</div>`
                : '';
            return `
                <div class="cart-item">
                    <img src="${productImage(item)}" alt="" class="cart-item-img${item.image ? '' : ' is-placeholder'}">
                    <div class="cart-item-info">
                        <h4 class="cart-item-title">${name}</h4>
                        ${customDetailsHTML}
                        <div class="cart-item-price">${FORMATTER.format(item.finalPrice * item.quantity)}</div>
                    </div>
                    <div class="cart-item-controls">
                        <button class="qty-btn" type="button" data-uid="${uid}" data-change="-1" aria-label="Quitar un ${name}">
                            <i class="fa-solid fa-minus" aria-hidden="true"></i>
                        </button>
                        <span class="qty-val">${item.quantity}</span>
                        <button class="qty-btn" type="button" data-uid="${uid}" data-change="1" aria-label="Agregar otro ${name}">
                            <i class="fa-solid fa-plus" aria-hidden="true"></i>
                        </button>
                    </div>
                </div>`;
        }).join('');
    }

    // Calcular y Mostrar Totales
    cartSubtotal.textContent = FORMATTER.format(subtotal);
    cartTotal.textContent = FORMATTER.format(subtotal);

    saveCart();
}

// =====================================================================
// Feedback al agregar: vuelo al carrito + rebote + vibración en el mismo cuadro
// =====================================================================

function celebrateAdd(product) {
    showToast(`${product.name} agregado a tu pedido`);
    flyToCart(product.id);
}

function cartTarget() {
    return compactLayout.matches && !cartBar.hidden ? cartBar.querySelector('.cart-bar-count') : cartIcon;
}

function flyToCart(productId) {
    const source = menuGrid.querySelector(`.menu-card[data-id="${productId}"] .menu-card-img`);
    if (reducedMotion.matches || !source || typeof source.animate !== 'function') {
        bumpCart();
        return;
    }
    const from = source.getBoundingClientRect();
    const to = cartTarget().getBoundingClientRect();
    if (from.bottom < 0 || from.top > window.innerHeight) {
        bumpCart();
        return;
    }

    const ghostSize = 64;
    const x0 = from.left + from.width / 2 - ghostSize / 2;
    const y0 = from.top + from.height / 2 - ghostSize / 2;
    const dx = to.left + to.width / 2 - ghostSize / 2 - x0;
    const dy = to.top + to.height / 2 - ghostSize / 2 - y0;

    const outer = document.createElement('div');
    outer.className = 'fly-x';
    outer.style.left = `${x0}px`;
    outer.style.top = `${y0}px`;
    const inner = document.createElement('div');
    inner.className = 'fly-y';
    const img = document.createElement('img');
    img.className = 'fly-ghost';
    img.src = source.currentSrc || source.src;
    img.alt = '';
    inner.appendChild(img);
    outer.appendChild(inner);
    document.body.appendChild(outer);

    // X e Y con curvas distintas: la trayectoria forma un arco natural
    const duration = 560;
    outer.animate(
        [{ transform: 'translateX(0)' }, { transform: `translateX(${dx}px)` }],
        { duration, easing: 'cubic-bezier(0.3, 0, 0.2, 1)', fill: 'forwards' }
    );
    const flight = inner.animate(
        [{ transform: 'translateY(0) scale(1)' }, { transform: `translateY(${dy}px) scale(0.35)` }],
        { duration, easing: dy < 0 ? 'cubic-bezier(0.2, 0.7, 0.4, 1)' : 'cubic-bezier(0.55, 0, 0.8, 0.4)', fill: 'forwards' }
    );
    flight.onfinish = () => {
        outer.remove();
        bumpCart();
    };
}

let bumpAnimations = [];
function bumpCart() {
    haptic(10); // háptica en el mismo instante del rebote visual
    if (reducedMotion.matches) return;
    bumpAnimations.forEach((a) => a.stop());
    const targets = [cartIcon];
    if (compactLayout.matches && !cartBar.hidden) targets.push(cartBar);
    // El impacto trae impulso: aquí sí se justifica un poco de rebote
    bumpAnimations = targets.map((el) => animateSpring({
        from: 1,
        to: 1,
        velocity: 4,
        damping: 0.5,
        response: 0.35,
        precision: 0.001,
        onUpdate: (v) => { el.style.transform = `scale(${v})`; },
        onComplete: () => { el.style.transform = ''; }
    }));
}

// Mostrar Notificación Toast
let toastTimeout;
function showToast(message) {
    clearTimeout(toastTimeout);
    toastText.textContent = message;
    toast.classList.add('show');
    toastTimeout = setTimeout(() => {
        toast.classList.remove('show');
    }, 2600);
}

// =====================================================================
// Checkout y WhatsApp Formatter
// =====================================================================

btnCheckout.addEventListener('click', () => {
    if (cart.length === 0) return;

    let orderText = `*¡Hola El Rapidin Express!* 🍔🍟\nQuiero hacer el siguiente pedido:\n\n`;

    let total = 0;
    cart.forEach((item) => {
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
    window.open(whatsappUrl, '_blank', 'noopener');
});

// =====================================================================
// Scroll Animations (Intersection Observer) — una sola vez por elemento
// =====================================================================

function setupScrollAnimations() {
    const animElements = document.querySelectorAll('.animate-up');
    if (!('IntersectionObserver' in window)) {
        animElements.forEach((el) => el.classList.add('in-view'));
        return;
    }
    const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (entry.isIntersecting) {
                entry.target.classList.add('in-view');
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.1 });
    animElements.forEach((el) => observer.observe(el));
}

// Inicializar
document.getElementById('current-year').textContent = new Date().getFullYear();
renderFilters();
renderMenu('all');
updateCart();
setupScrollAnimations();
onScroll();
