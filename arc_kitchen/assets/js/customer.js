/* ============================================================
   ARC KITCHEN CATERING MANAGEMENT SYSTEM
   FILE: /assets/js/customer.js
   PURPOSE: Scripts for customer-facing pages
   ============================================================ */

document.addEventListener('DOMContentLoaded', function () {

    /* ============================================================
       INITIALIZE PAGE-SPECIFIC FUNCTIONS
       Detects which page is loaded and runs relevant scripts
       ============================================================ */
    const currentPage = window.location.pathname.split('/').pop();

    if (currentPage === 'home.html' || currentPage === '') {
        initHomePage();
    }

    if (currentPage === 'packages.html') {
        initPackagesPage();
    }

    if (currentPage === 'inquiry.html') {
        initInquiryPage();
    }

    if (currentPage === 'contact.html') {
        initContactPage();
    }

});

/* ============================================================
   HOME PAGE — INITIALIZATION
   Loads featured packages on homepage
   ============================================================ */
function initHomePage() {
    loadFeaturedPackages();
}

/* ============================================================
   HOME PAGE — LOAD FEATURED PACKAGES
   Fetches packages from backend and renders cards on homepage
   ============================================================ */
function loadFeaturedPackages() {
    const container = document.getElementById('featured-packages-container');
    if (!container) return;

    // Show loading state
    container.innerHTML = '<div class="spinner"></div>';

    apiGet('../../backend/packages/get_packages.php?limit=6')
        .then(function (response) {
            if (response.success && response.data.length > 0) {
                container.innerHTML = '';
                response.data.forEach(function (pkg) {
                    container.innerHTML += buildPackageCard(pkg);
                });
            } else {
                container.innerHTML = buildEmptyState('No packages available at the moment.');
            }
        })
        .catch(function () {
            container.innerHTML = buildEmptyState('Failed to load packages.');
        });
}

/* ============================================================
   PACKAGES PAGE — INITIALIZATION
   Loads all packages with filter support
   ============================================================ */
function initPackagesPage() {
    loadAllPackages();
}

/* ============================================================
   PACKAGES PAGE — LOAD ALL PACKAGES
   Fetches and renders all active catering packages
   ============================================================ */
function loadAllPackages() {
    const container = document.getElementById('packages-list-container');
    if (!container) return;

    container.innerHTML = '<div class="spinner"></div>';

    apiGet('../../backend/packages/get_packages.php')
        .then(function (response) {
            if (response.success && response.data.length > 0) {
                container.innerHTML = '';
                response.data.forEach(function (pkg) {
                    container.innerHTML += buildFullPackageCard(pkg);
                });

                // Attach inquiry buttons
                attachPackageInquiryButtons();

            } else {
                container.innerHTML = buildEmptyState('No packages found.');
            }
        })
        .catch(function () {
            container.innerHTML = buildEmptyState('Failed to load packages.');
        });
}

/* ============================================================
   PACKAGES PAGE — ATTACH INQUIRY BUTTONS
   Redirects user to inquiry page with preselected package
   ============================================================ */
function attachPackageInquiryButtons() {
    const buttons = document.querySelectorAll('.btn-inquire-package');
    buttons.forEach(function (btn) {
        btn.addEventListener('click', function () {
            const packageId = this.getAttribute('data-package-id');
            window.location.href = 'inquiry.html?package_id=' + packageId;
        });
    });
}

/* ============================================================
   BUILD PACKAGE CARD — Homepage (circular image style)
   Matches uploaded UI design
   ============================================================ */
function buildPackageCard(pkg) {
    /* Replace /assets/images/sample-food-1.jpg
       with actual package image from database */
    const imageSrc = pkg.image_path
        ? '../../' + pkg.image_path
        : '../../assets/images/sample-food-1.jpg';

    return `
        <div class="package-card">
            <div class="package-card-img-wrapper">
                <img
                    src="${imageSrc}"
                    alt="${sanitize(pkg.package_name)}"
                    class="package-card-img"
                    onerror="this.src='../../assets/images/sample-food-1.jpg'"
                />
                <!-- Replace image src with real catering food photo -->
            </div>
            <div class="package-card-body">
                <h4 class="package-card-title">${sanitize(pkg.package_name)}</h4>
                <p class="package-card-desc">${sanitize(pkg.description)}</p>
                <div class="package-card-footer">
                    <span class="package-price">
                        ${formatCurrency(pkg.price)}
                    </span>
                    <span class="package-pax">
                        ${pkg.min_pax}–${pkg.max_pax} pax
                    </span>
                </div>
            </div>
        </div>
    `;
}

/* ============================================================
   BUILD FULL PACKAGE CARD — Packages Page (full image style)
   ============================================================ */
function buildFullPackageCard(pkg) {
    /* Replace /assets/images/sample-food-1.jpg
       with actual package image from database */
    const imageSrc = pkg.image_path
        ? '../../' + pkg.image_path
        : '../../assets/images/sample-food-1.jpg';

    return `
        <div class="package-full-card">
            <img
                src="${imageSrc}"
                alt="${sanitize(pkg.package_name)}"
                class="package-full-card-img"
                onerror="this.src='../../assets/images/sample-food-1.jpg'"
            />
            <!-- Replace image src with actual catering package photo -->
            <div class="package-full-card-body">
                <h3>${sanitize(pkg.package_name)}</h3>
                <p>${sanitize(pkg.description)}</p>
                <div class="package-details-row">
                    <div class="package-detail-item">
                        <span>Guest Capacity</span>
                        <strong>${pkg.min_pax} – ${pkg.max_pax} pax</strong>
                    </div>
                    <div class="package-detail-item">
                        <span>Starting at</span>
                        <strong class="package-full-price">
                            ${formatCurrency(pkg.price)}
                        </strong>
                    </div>
                </div>
                <button
                    class="btn btn-primary w-100 mt-2 btn-inquire-package"
                    data-package-id="${pkg.package_id}"
                    style="margin-top: 1rem;">
                    Book This Package
                </button>
            </div>
        </div>
    `;
}

/* ============================================================
   INQUIRY PAGE — INITIALIZATION
   Sets up the inquiry form with validation and submission
   ============================================================ */
function initInquiryPage() {
    loadPackageOptions();
    restrictEventDate();
    setupInquiryForm();

    // Pre-select package if redirected from packages page
    const preselectedPackageId = getParam('package_id');
    if (preselectedPackageId) {
        preselectPackage(preselectedPackageId);
    }
}

/* ============================================================
   INQUIRY PAGE — LOAD PACKAGE OPTIONS
   Fetches packages and populates package selection cards
   ============================================================ */
function loadPackageOptions() {
    const container = document.getElementById('package-options-container');
    if (!container) return;

    apiGet('../../backend/packages/get_packages.php')
        .then(function (response) {
            if (response.success && response.data.length > 0) {
                container.innerHTML = '';
                response.data.forEach(function (pkg) {
                    container.innerHTML += buildPackageOption(pkg);
                });

                // Attach selection behavior
                attachPackageOptionSelection();

            } else {
                container.innerHTML = '<p class="text-muted">No packages available.</p>';
            }
        });
}

/* ============================================================
   INQUIRY PAGE — BUILD PACKAGE OPTION CARD
   Renders a selectable package radio card
   ============================================================ */
function buildPackageOption(pkg) {
    return `
        <label class="package-select-card" data-package-id="${pkg.package_id}">
            <input
                type="radio"
                name="package_id"
                value="${pkg.package_id}"
                required
            />
            <div class="package-select-info">
                <h5>${sanitize(pkg.package_name)}</h5>
                <span>${formatCurrency(pkg.price)} &middot; ${pkg.min_pax}–${pkg.max_pax} pax</span>
            </div>
        </label>
    `;
}

/* ============================================================
   INQUIRY PAGE — PACKAGE OPTION SELECTION BEHAVIOR
   Highlights selected package card
   ============================================================ */
function attachPackageOptionSelection() {
    const cards = document.querySelectorAll('.package-select-card');
    cards.forEach(function (card) {
        const radio = card.querySelector('input[type="radio"]');
        radio.addEventListener('change', function () {
            cards.forEach(c => c.classList.remove('selected'));
            if (this.checked) {
                card.classList.add('selected');
            }
        });
    });
}

/* ============================================================
   INQUIRY PAGE — PRE-SELECT PACKAGE
   Auto-selects a package card based on URL param
   ============================================================ */
function preselectPackage(packageId) {
    // Wait for package options to render
    setTimeout(function () {
        const radio = document.querySelector(
            `input[name="package_id"][value="${packageId}"]`
        );
        if (radio) {
            radio.checked = true;
            const card = radio.closest('.package-select-card');
            if (card) card.classList.add('selected');
        }
    }, 800);
}

/* ============================================================
   INQUIRY PAGE — RESTRICT EVENT DATE
   Prevents selecting past dates on the date input
   ============================================================ */
function restrictEventDate() {
    const dateInput = document.getElementById('event_date');
    if (!dateInput) return;

    // Set minimum date to tomorrow
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const minDate = tomorrow.toISOString().split('T')[0];
    dateInput.setAttribute('min', minDate);
}

/* ============================================================
   INQUIRY PAGE — FORM SETUP AND SUBMISSION
   Validates all fields and submits inquiry via fetch API
   ============================================================ */
function setupInquiryForm() {
    const form = document.getElementById('inquiry-form');
    if (!form) return;

    form.addEventListener('submit', function (e) {
        e.preventDefault();

        if (!validateInquiryForm()) return;

        submitInquiry();
    });

    // Live validation on blur
    const fields = form.querySelectorAll('.form-control, input[type="radio"]');
    fields.forEach(function (field) {
        field.addEventListener('blur', function () {
            validateField(this);
        });
    });
}

/* ============================================================
   INQUIRY PAGE — FORM VALIDATION
   Validates all inquiry form fields
   Returns true if valid, false if errors found
   ============================================================ */
function validateInquiryForm() {
    let isValid = true;

    // Full name
    const fullName = document.getElementById('full_name');
    if (fullName && fullName.value.trim().length < 2) {
        showFieldError('full_name', 'Please enter your full name.');
        isValid = false;
    } else {
        clearFieldError('full_name');
    }

    // Email
    const email = document.getElementById('email');
    if (email && !isValidEmail(email.value)) {
        showFieldError('email', 'Please enter a valid email address.');
        isValid = false;
    } else {
        clearFieldError('email');
    }

    // Phone
    const phone = document.getElementById('phone');
    if (phone && !isValidPhone(phone.value)) {
        showFieldError('phone', 'Please enter a valid PH phone number (e.g. 09171234567).');
        isValid = false;
    } else {
        clearFieldError('phone');
    }

    // Package selection
    const packageSelected = document.querySelector('input[name="package_id"]:checked');
    if (!packageSelected) {
        showFieldError('package_options', 'Please select a catering package.');
        isValid = false;
    } else {
        clearFieldError('package_options');
    }

    // Event date
    const eventDate = document.getElementById('event_date');
    if (eventDate && !eventDate.value) {
        showFieldError('event_date', 'Please select your preferred event date.');
        isValid = false;
    } else {
        clearFieldError('event_date');
    }

    // Event type
    const eventType = document.getElementById('event_type');
    if (eventType && eventType.value.trim().length < 2) {
        showFieldError('event_type', 'Please specify the type of event.');
        isValid = false;
    } else {
        clearFieldError('event_type');
    }

    // Number of guests
    const guests = document.getElementById('number_of_guests');
    if (guests && (isNaN(guests.value) || parseInt(guests.value) < 1)) {
        showFieldError('number_of_guests', 'Please enter a valid number of guests.');
        isValid = false;
    } else {
        clearFieldError('number_of_guests');
    }

    return isValid;
}

/* ============================================================
   INQUIRY PAGE — SINGLE FIELD VALIDATION
   Validates a single form field on blur
   ============================================================ */
function validateField(field) {
    const id = field.id || field.name;

    if (field.type === 'email') {
        if (!isValidEmail(field.value)) {
            showFieldError(id, 'Please enter a valid email address.');
        } else {
            clearFieldError(id);
        }
    } else if (field.type === 'tel') {
        if (!isValidPhone(field.value)) {
            showFieldError(id, 'Please enter a valid PH phone number.');
        } else {
            clearFieldError(id);
        }
    } else if (field.value && field.value.trim() === '') {
        showFieldError(id, 'This field is required.');
    } else {
        clearFieldError(id);
    }
}

/* ============================================================
   INQUIRY PAGE — SUBMIT INQUIRY
   Collects form data and sends to backend via fetch
   ============================================================ */
function submitInquiry() {
    const submitBtn = document.getElementById('submit-inquiry-btn');
    if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Submitting...';
    }

    // Collect form values
    const packageSelected = document.querySelector('input[name="package_id"]:checked');

    const formData = {
        full_name:        document.getElementById('full_name')?.value.trim(),
        email:            document.getElementById('email')?.value.trim(),
        phone:            document.getElementById('phone')?.value.trim(),
        address:          document.getElementById('address')?.value.trim(),
        package_id:       packageSelected ? packageSelected.value : null,
        event_date:       document.getElementById('event_date')?.value,
        event_type:       document.getElementById('event_type')?.value.trim(),
        number_of_guests: document.getElementById('number_of_guests')?.value,
        venue:            document.getElementById('venue')?.value.trim(),
        special_requests: document.getElementById('special_requests')?.value.trim()
    };

    apiPost('../../backend/inquiries/submit_inquiry.php', formData)
        .then(function (response) {
            if (response.success) {
                // Redirect to success state
                showInquirySuccess();
            } else {
                showAlert('#inquiry-alert-container', response.message, 'error');
                if (submitBtn) {
                    submitBtn.disabled = false;
                    submitBtn.textContent = 'Submit Inquiry';
                }
            }
        })
        .catch(function () {
            showAlert(
                '#inquiry-alert-container',
                'Something went wrong. Please try again.',
                'error'
            );
            if (submitBtn) {
                submitBtn.disabled = false;
                submitBtn.textContent = 'Submit Inquiry';
            }
        });
}

/* ============================================================
   INQUIRY PAGE — SHOW SUCCESS STATE
   Hides the form and shows confirmation message
   ============================================================ */
function showInquirySuccess() {
    const formCard   = document.getElementById('inquiry-form-card');
    const successMsg = document.getElementById('inquiry-success-message');

    if (formCard)   formCard.style.display   = 'none';
    if (successMsg) successMsg.style.display = 'block';

    // Scroll to success message
    if (successMsg) {
        successMsg.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
}

/* ============================================================
   CONTACT PAGE — INITIALIZATION
   ============================================================ */
function initContactPage() {
    // Currently loads static contact info
    // Future: add contact form if needed
    console.log('ARC Kitchen — Contact page loaded.');
}

/* ============================================================
   HELPER — SHOW FIELD ERROR
   Displays an error message below a form field
   ============================================================ */
function showFieldError(fieldId, message) {
    const errorEl = document.getElementById(fieldId + '-error');
    if (errorEl) {
        errorEl.textContent = message;
        errorEl.classList.add('visible');
    }

    const field = document.getElementById(fieldId);
    if (field) {
        field.style.borderColor = '#dc3545';
    }
}

/* ============================================================
   HELPER — CLEAR FIELD ERROR
   Removes the error message and styling from a form field
   ============================================================ */
function clearFieldError(fieldId) {
    const errorEl = document.getElementById(fieldId + '-error');
    if (errorEl) {
        errorEl.textContent = '';
        errorEl.classList.remove('visible');
    }

    const field = document.getElementById(fieldId);
    if (field) {
        field.style.borderColor = '';
    }
}

/* ============================================================
   HELPER — BUILD EMPTY STATE
   Returns an HTML string for empty content areas
   ============================================================ */
function buildEmptyState(message) {
    return `
        <div class="table-empty" style="grid-column: 1/-1;">
            <svg viewBox="0 0 24 24">
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10
                10 10 10-4.48 10-10S17.52 2 12 2zm1
                15h-2v-2h2v2zm0-4h-2V7h2v6z"/>
            </svg>
            <p>${message}</p>
        </div>
    `;
}