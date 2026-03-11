/* ============================================================
   ARC KITCHEN CATERING MANAGEMENT SYSTEM
   FILE: /assets/js/main.js
   PURPOSE: Global scripts shared across all customer pages
   ============================================================ */

/* ============================================================
   NAVBAR — SCROLL BEHAVIOR
   Adds 'scrolled' class when user scrolls down
   ============================================================ */
document.addEventListener('DOMContentLoaded', function () {

    const navbar = document.querySelector('.navbar');

    if (navbar) {
        window.addEventListener('scroll', function () {
            if (window.scrollY > 50) {
                navbar.classList.add('scrolled');
            } else {
                navbar.classList.remove('scrolled');
            }
        });
    }

    /* ============================================================
       NAVBAR — MOBILE TOGGLE
       Opens and closes mobile nav menu
       ============================================================ */
    const navbarToggle = document.querySelector('.navbar-toggle');
    const navbarNav    = document.querySelector('.navbar-nav');

    if (navbarToggle && navbarNav) {
        navbarToggle.addEventListener('click', function () {
            navbarNav.classList.toggle('open');
            navbarToggle.classList.toggle('active');
        });

        // Close menu when a nav link is clicked
        const navLinks = navbarNav.querySelectorAll('.nav-link');
        navLinks.forEach(function (link) {
            link.addEventListener('click', function () {
                navbarNav.classList.remove('open');
                navbarToggle.classList.remove('active');
            });
        });
    }

    /* ============================================================
       NAVBAR — ACTIVE LINK DETECTION
       Highlights the current page's nav link
       ============================================================ */
    const currentPage = window.location.pathname.split('/').pop();
    const allNavLinks = document.querySelectorAll('.nav-link');

    allNavLinks.forEach(function (link) {
        const linkPage = link.getAttribute('href');
        if (linkPage && linkPage.includes(currentPage) && currentPage !== '') {
            link.classList.add('active');
        }
    });

    /* ============================================================
       SMOOTH SCROLL — Anchor Links
       ============================================================ */
    const anchorLinks = document.querySelectorAll('a[href^="#"]');
    anchorLinks.forEach(function (anchor) {
        anchor.addEventListener('click', function (e) {
            const targetId = this.getAttribute('href');
            if (targetId === '#') return;

            const target = document.querySelector(targetId);
            if (target) {
                e.preventDefault();
                const navbarHeight = navbar ? navbar.offsetHeight : 0;
                const targetPosition = target.getBoundingClientRect().top
                                     + window.pageYOffset
                                     - navbarHeight - 20;

                window.scrollTo({
                    top: targetPosition,
                    behavior: 'smooth'
                });
            }
        });
    });

    /* ============================================================
       ALERT — AUTO DISMISS
       Automatically hides alerts after 5 seconds
       ============================================================ */
    const alerts = document.querySelectorAll('.alert[data-auto-dismiss]');
    alerts.forEach(function (alert) {
        setTimeout(function () {
            alert.style.opacity = '0';
            alert.style.transition = 'opacity 0.5s ease';
            setTimeout(function () {
                alert.remove();
            }, 500);
        }, 5000);
    });

});

/* ============================================================
   UTILITY — FORMAT CURRENCY (Philippine Peso)
   Usage: formatCurrency(5000) → "₱5,000.00"
   ============================================================ */
function formatCurrency(amount) {
    return '₱' + parseFloat(amount).toLocaleString('en-PH', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
}

/* ============================================================
   UTILITY — FORMAT DATE
   Usage: formatDate('2024-12-25') → "December 25, 2024"
   ============================================================ */
function formatDate(dateString) {
    if (!dateString) return 'N/A';
    const options = { year: 'numeric', month: 'long', day: 'numeric' };
    return new Date(dateString).toLocaleDateString('en-PH', options);
}

/* ============================================================
   UTILITY — SHOW ALERT MESSAGE
   Creates and inserts an alert into a target container
   Usage: showAlert('containerSelector', 'Message', 'success')
   Types: success | error | info | warning
   ============================================================ */
function showAlert(containerSelector, message, type = 'info') {
    const container = document.querySelector(containerSelector);
    if (!container) return;

    // Remove existing alerts first
    const existing = container.querySelector('.alert');
    if (existing) existing.remove();

    const alert = document.createElement('div');
    alert.className = 'alert alert-' + type;
    alert.setAttribute('data-auto-dismiss', 'true');
    alert.innerHTML = getAlertIcon(type) + ' ' + message;

    container.insertAdjacentElement('afterbegin', alert);

    // Auto dismiss after 5 seconds
    setTimeout(function () {
        alert.style.opacity = '0';
        alert.style.transition = 'opacity 0.5s ease';
        setTimeout(function () { alert.remove(); }, 500);
    }, 5000);
}

/* ============================================================
   UTILITY — GET ALERT ICON (SVG inline)
   Returns an SVG icon string based on alert type
   ============================================================ */
function getAlertIcon(type) {
    const icons = {
        success: '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/></svg>',
        error:   '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>',
        info:    '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z"/></svg>',
        warning: '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z"/></svg>'
    };
    return icons[type] || icons['info'];
}

/* ============================================================
   UTILITY — VALIDATE EMAIL FORMAT
   Usage: isValidEmail('test@email.com') → true/false
   ============================================================ */
function isValidEmail(email) {
    const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return regex.test(email.trim());
}

/* ============================================================
   UTILITY — VALIDATE PHONE NUMBER (PH Format)
   Usage: isValidPhone('09171234567') → true/false
   ============================================================ */
function isValidPhone(phone) {
    const regex = /^(09|\+639)\d{9}$/;
    return regex.test(phone.trim());
}

/* ============================================================
   UTILITY — SANITIZE INPUT
   Strips HTML tags to prevent XSS on frontend
   Usage: sanitize('<script>alert(1)</script>') → ''
   ============================================================ */
function sanitize(input) {
    const div = document.createElement('div');
    div.appendChild(document.createTextNode(input));
    return div.innerHTML;
}

/* ============================================================
   UTILITY — DEBOUNCE
   Limits how often a function fires (e.g. search inputs)
   Usage: input.addEventListener('input', debounce(fn, 300))
   ============================================================ */
function debounce(func, delay) {
    let timeout;
    return function (...args) {
        clearTimeout(timeout);
        timeout = setTimeout(() => func.apply(this, args), delay);
    };
}

/* ============================================================
   UTILITY — GET URL PARAMETER
   Usage: getParam('page') → value from URL query string
   ============================================================ */
function getParam(name) {
    const params = new URLSearchParams(window.location.search);
    return params.get(name);
}

/* ============================================================
   UTILITY — LOADING SPINNER
   Show or hide a loading spinner inside a container
   Usage: showSpinner('#container') / hideSpinner('#container')
   ============================================================ */
function showSpinner(containerSelector) {
    const container = document.querySelector(containerSelector);
    if (!container) return;
    const spinner = document.createElement('div');
    spinner.className = 'spinner';
    spinner.id = 'loading-spinner';
    container.appendChild(spinner);
}

function hideSpinner(containerSelector) {
    const container = document.querySelector(containerSelector);
    if (!container) return;
    const spinner = container.querySelector('#loading-spinner');
    if (spinner) spinner.remove();
}

/* ============================================================
   UTILITY — FETCH WRAPPER
   Simplified fetch with JSON parsing and error handling
   Usage: apiGet('/backend/packages/get_packages.php')
          apiPost('/backend/inquiries/submit_inquiry.php', data)
   ============================================================ */
async function apiGet(url) {
    try {
        const response = await fetch(url, {
            method: 'GET',
            headers: { 'Content-Type': 'application/json' }
        });
        const data = await response.json();
        return data;
    } catch (error) {
        console.error('API GET Error:', error);
        return { success: false, message: 'Network error. Please try again.' };
    }
}

async function apiPost(url, body) {
    try {
        const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body)
        });
        const data = await response.json();
        return data;
    } catch (error) {
        console.error('API POST Error:', error);
        return { success: false, message: 'Network error. Please try again.' };
    }
}

/* ============================================================
   UTILITY — CONFIRM DIALOG
   Shows a styled browser confirm dialog
   Usage: if (confirmAction('Are you sure?')) { ... }
   ============================================================ */
function confirmAction(message) {
    return window.confirm(message);
}