/* ============================================================
   ARC KITCHEN CATERING MANAGEMENT SYSTEM
   FILE: /assets/js/admin.js
   PURPOSE: Scripts for all admin panel pages
   ============================================================ */

document.addEventListener('DOMContentLoaded', function () {

    /* ============================================================
       INITIALIZE — SIDEBAR TOGGLE
       ============================================================ */
    initSidebar();

    /* ============================================================
       INITIALIZE — ADMIN HEADER DATE
       Displays current date in admin header
       ============================================================ */
    const dateEl = document.getElementById('admin-current-date');
    if (dateEl) {
        dateEl.textContent = formatDate(new Date().toISOString().split('T')[0]);
    }

    /* ============================================================
       INITIALIZE — PAGE-SPECIFIC SCRIPTS
       Detects which admin page is loaded
       ============================================================ */
    const currentPage = window.location.pathname.split('/').pop();

    if (currentPage === 'dashboard.html')  initDashboard();
    if (currentPage === 'inquiries.html')  initInquiries();
    if (currentPage === 'bookings.html')   initBookings();
    if (currentPage === 'packages.html')   initPackagesAdmin();
    if (currentPage === 'calendar.html')   initCalendar();
    if (currentPage === 'sales.html')      initSales();
    if (currentPage === 'archives.html')   initArchives();

});

/* ============================================================
   SIDEBAR — TOGGLE COLLAPSE / EXPAND
   ============================================================ */
function initSidebar() {
    const sidebar     = document.getElementById('admin-sidebar');
    const adminMain   = document.getElementById('admin-main');
    const toggleBtn   = document.getElementById('sidebar-toggle-btn');

    if (!sidebar || !toggleBtn) return;

    toggleBtn.addEventListener('click', function () {
        sidebar.classList.toggle('collapsed');
        if (adminMain) adminMain.classList.toggle('expanded');
    });

    // Mobile sidebar toggle
    const mobileToggle = document.getElementById('mobile-sidebar-toggle');
    if (mobileToggle) {
        mobileToggle.addEventListener('click', function () {
            sidebar.classList.toggle('mobile-open');
        });

        // Close sidebar when clicking outside on mobile
        document.addEventListener('click', function (e) {
            if (
                window.innerWidth <= 768 &&
                !sidebar.contains(e.target) &&
                !mobileToggle.contains(e.target)
            ) {
                sidebar.classList.remove('mobile-open');
            }
        });
    }

    // Highlight active sidebar link
    const currentPage = window.location.pathname.split('/').pop();
    const sidebarLinks = document.querySelectorAll('.sidebar-nav-link');
    sidebarLinks.forEach(function (link) {
        if (link.getAttribute('href') &&
            link.getAttribute('href').includes(currentPage)) {
            link.classList.add('active');
        }
    });

    // Logout button
    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', function () {
            if (confirmAction('Are you sure you want to logout?')) {
                window.location.href = '../../backend/auth/logout.php';
            }
        });
    }
}

/* ============================================================
   DASHBOARD — INITIALIZATION
   Loads stats and recent records
   ============================================================ */
function initDashboard() {
    loadDashboardStats();
    loadRecentInquiries();
    loadUpcomingBookings();
}

/* ============================================================
   DASHBOARD — LOAD STATS CARDS
   Fetches counts for inquiries, bookings, sales, packages
   ============================================================ */
function loadDashboardStats() {
    apiGet('../../backend/inquiries/get_inquiries.php?stats=1')
        .then(function (response) {
            if (response.success && response.data) {
                setStatValue('stat-inquiries', response.data.total_inquiries   || 0);
                setStatValue('stat-bookings',  response.data.total_bookings    || 0);
                setStatValue('stat-sales',     formatCurrency(response.data.total_sales || 0));
                setStatValue('stat-packages',  response.data.total_packages    || 0);
            }
        });
}

/* ============================================================
   DASHBOARD — SET STAT VALUE
   Updates a stat card's displayed number
   ============================================================ */
function setStatValue(elementId, value) {
    const el = document.getElementById(elementId);
    if (el) el.textContent = value;
}

/* ============================================================
   DASHBOARD — LOAD RECENT INQUIRIES
   Shows latest 5 inquiries in dashboard table
   ============================================================ */
function loadRecentInquiries() {
    const tbody = document.getElementById('recent-inquiries-tbody');
    if (!tbody) return;

    tbody.innerHTML = buildTableLoadingRow(5);

    apiGet('../../backend/inquiries/get_inquiries.php?limit=5')
        .then(function (response) {
            if (response.success && response.data.length > 0) {
                tbody.innerHTML = '';
                response.data.forEach(function (inquiry) {
                    tbody.innerHTML += buildInquiryRow(inquiry, false);
                });
            } else {
                tbody.innerHTML = buildTableEmptyRow(
                    5, 'No inquiries yet.'
                );
            }
        });
}

/* ============================================================
   DASHBOARD — LOAD UPCOMING BOOKINGS
   Shows next 5 confirmed bookings
   ============================================================ */
function loadUpcomingBookings() {
    const tbody = document.getElementById('upcoming-bookings-tbody');
    if (!tbody) return;

    tbody.innerHTML = buildTableLoadingRow(5);

    apiGet('../../backend/bookings/get_bookings.php?upcoming=1&limit=5')
        .then(function (response) {
            if (response.success && response.data.length > 0) {
                tbody.innerHTML = '';
                response.data.forEach(function (booking) {
                    tbody.innerHTML += buildBookingRow(booking, false);
                });
            } else {
                tbody.innerHTML = buildTableEmptyRow(
                    5, 'No upcoming bookings.'
                );
            }
        });
}

/* ============================================================
   INQUIRIES PAGE — INITIALIZATION
   ============================================================ */
function initInquiries() {
    loadAllInquiries();
    setupInquirySearch();
}

/* ============================================================
   INQUIRIES PAGE — LOAD ALL INQUIRIES
   ============================================================ */
function loadAllInquiries(status = '', search = '') {
    const tbody = document.getElementById('inquiries-tbody');
    if (!tbody) return;

    tbody.innerHTML = buildTableLoadingRow(7);

    let url = '../../backend/inquiries/get_inquiries.php';
    const params = [];
    if (status) params.push('status=' + status);
    if (search) params.push('search=' + encodeURIComponent(search));
    if (params.length) url += '?' + params.join('&');

    apiGet(url)
        .then(function (response) {
            if (response.success && response.data.length > 0) {
                tbody.innerHTML = '';
                response.data.forEach(function (inquiry) {
                    tbody.innerHTML += buildInquiryRow(inquiry, true);
                });
                attachInquiryActions();
            } else {
                tbody.innerHTML = buildTableEmptyRow(7, 'No inquiries found.');
            }
        });
}

/* ============================================================
   INQUIRIES PAGE — SETUP SEARCH & FILTER
   ============================================================ */
function setupInquirySearch() {
    const searchInput = document.getElementById('inquiry-search');
    const statusFilter = document.getElementById('inquiry-status-filter');

    if (searchInput) {
        searchInput.addEventListener(
            'input',
            debounce(function () {
                const status = statusFilter ? statusFilter.value : '';
                loadAllInquiries(status, this.value);
            }, 300)
        );
    }

    if (statusFilter) {
        statusFilter.addEventListener('change', function () {
            const search = searchInput ? searchInput.value : '';
            loadAllInquiries(this.value, search);
        });
    }
}

/* ============================================================
   INQUIRIES PAGE — ATTACH ROW ACTION BUTTONS
   View details and approve/reject actions
   ============================================================ */
function attachInquiryActions() {
    // View inquiry details
    document.querySelectorAll('.btn-view-inquiry').forEach(function (btn) {
        btn.addEventListener('click', function () {
            const id = this.getAttribute('data-id');
            openInquiryModal(id);
        });
    });

    // Approve inquiry → convert to booking
    document.querySelectorAll('.btn-approve-inquiry').forEach(function (btn) {
        btn.addEventListener('click', function () {
            const id = this.getAttribute('data-id');
            if (confirmAction('Approve this inquiry and create a booking?')) {
                approveInquiry(id);
            }
        });
    });

    // Reject inquiry
    document.querySelectorAll('.btn-reject-inquiry').forEach(function (btn) {
        btn.addEventListener('click', function () {
            const id = this.getAttribute('data-id');
            if (confirmAction('Reject this inquiry?')) {
                rejectInquiry(id);
            }
        });
    });
}

/* ============================================================
   INQUIRIES PAGE — OPEN INQUIRY DETAIL MODAL
   ============================================================ */
function openInquiryModal(inquiryId) {
    const overlay = document.getElementById('inquiry-modal-overlay');
    const body    = document.getElementById('inquiry-modal-body');
    if (!overlay || !body) return;

    body.innerHTML = '<div class="spinner"></div>';
    overlay.classList.add('open');

    apiGet('../../backend/inquiries/get_inquiries.php?id=' + inquiryId)
        .then(function (response) {
            if (response.success && response.data) {
                body.innerHTML = buildInquiryDetail(response.data);
            } else {
                body.innerHTML = '<p class="text-muted">Could not load inquiry details.</p>';
            }
        });

    // Close modal
    document.getElementById('inquiry-modal-close')
        ?.addEventListener('click', function () {
            overlay.classList.remove('open');
        });

    overlay.addEventListener('click', function (e) {
        if (e.target === overlay) overlay.classList.remove('open');
    });
}

/* ============================================================
   INQUIRIES PAGE — APPROVE INQUIRY
   ============================================================ */
function approveInquiry(inquiryId) {
    apiPost('../../backend/bookings/approve_booking.php', {
        inquiry_id: inquiryId
    }).then(function (response) {
        if (response.success) {
            showAlert('#admin-alert-container', 'Inquiry approved and booking created!', 'success');
            loadAllInquiries();
        } else {
            showAlert('#admin-alert-container', response.message, 'error');
        }
    });
}

/* ============================================================
   INQUIRIES PAGE — REJECT INQUIRY
   ============================================================ */
function rejectInquiry(inquiryId) {
    apiPost('../../backend/inquiries/get_inquiries.php', {
        action:     'reject',
        inquiry_id: inquiryId
    }).then(function (response) {
        if (response.success) {
            showAlert('#admin-alert-container', 'Inquiry has been rejected.', 'info');
            loadAllInquiries();
        } else {
            showAlert('#admin-alert-container', response.message, 'error');
        }
    });
}

/* ============================================================
   BOOKINGS PAGE — INITIALIZATION
   ============================================================ */
function initBookings() {
    loadAllBookings();
    setupBookingSearch();
}

/* ============================================================
   BOOKINGS PAGE — LOAD ALL BOOKINGS
   ============================================================ */
function loadAllBookings(status = '', search = '') {
    const tbody = document.getElementById('bookings-tbody');
    if (!tbody) return;

    tbody.innerHTML = buildTableLoadingRow(8);

    let url = '../../backend/bookings/get_bookings.php';
    const params = [];
    if (status) params.push('status=' + status);
    if (search) params.push('search=' + encodeURIComponent(search));
    if (params.length) url += '?' + params.join('&');

    apiGet(url)
        .then(function (response) {
            if (response.success && response.data.length > 0) {
                tbody.innerHTML = '';
                response.data.forEach(function (booking) {
                    tbody.innerHTML += buildBookingRow(booking, true);
                });
                attachBookingActions();
            } else {
                tbody.innerHTML = buildTableEmptyRow(8, 'No bookings found.');
            }
        });
}

/* ============================================================
   BOOKINGS PAGE — SETUP SEARCH & FILTER
   ============================================================ */
function setupBookingSearch() {
    const searchInput  = document.getElementById('booking-search');
    const statusFilter = document.getElementById('booking-status-filter');

    if (searchInput) {
        searchInput.addEventListener(
            'input',
            debounce(function () {
                const status = statusFilter ? statusFilter.value : '';
                loadAllBookings(status, this.value);
            }, 300)
        );
    }

    if (statusFilter) {
        statusFilter.addEventListener('change', function () {
            const search = searchInput ? searchInput.value : '';
            loadAllBookings(this.value, search);
        });
    }
}

/* ============================================================
   BOOKINGS PAGE — ATTACH ROW ACTION BUTTONS
   ============================================================ */
function attachBookingActions() {
    // View booking details
    document.querySelectorAll('.btn-view-booking').forEach(function (btn) {
        btn.addEventListener('click', function () {
            const id = this.getAttribute('data-id');
            openBookingModal(id);
        });
    });

    // Mark as completed
    document.querySelectorAll('.btn-complete-booking').forEach(function (btn) {
        btn.addEventListener('click', function () {
            const id = this.getAttribute('data-id');
            if (confirmAction('Mark this booking as completed?')) {
                completeBooking(id);
            }
        });
    });

    // Cancel booking
    document.querySelectorAll('.btn-cancel-booking').forEach(function (btn) {
        btn.addEventListener('click', function () {
            const id = this.getAttribute('data-id');
            if (confirmAction('Cancel this booking?')) {
                cancelBooking(id);
            }
        });
    });
}

/* ============================================================
   BOOKINGS PAGE — OPEN BOOKING DETAIL MODAL
   ============================================================ */
function openBookingModal(bookingId) {
    const overlay = document.getElementById('booking-modal-overlay');
    const body    = document.getElementById('booking-modal-body');
    if (!overlay || !body) return;

    body.innerHTML = '<div class="spinner"></div>';
    overlay.classList.add('open');

    apiGet('../../backend/bookings/get_bookings.php?id=' + bookingId)
        .then(function (response) {
            if (response.success && response.data) {
                body.innerHTML = buildBookingDetail(response.data);
            } else {
                body.innerHTML = '<p class="text-muted">Could not load booking details.</p>';
            }
        });

    document.getElementById('booking-modal-close')
        ?.addEventListener('click', function () {
            overlay.classList.remove('open');
        });

    overlay.addEventListener('click', function (e) {
        if (e.target === overlay) overlay.classList.remove('open');
    });
}

/* ============================================================
   BOOKINGS PAGE — COMPLETE BOOKING
   ============================================================ */
function completeBooking(bookingId) {
    apiPost('../../backend/bookings/approve_booking.php', {
        action:     'complete',
        booking_id: bookingId
    }).then(function (response) {
        if (response.success) {
            showAlert('#admin-alert-container', 'Booking marked as completed!', 'success');
            loadAllBookings();
        } else {
            showAlert('#admin-alert-container', response.message, 'error');
        }
    });
}

/* ============================================================
   BOOKINGS PAGE — CANCEL BOOKING
   ============================================================ */
function cancelBooking(bookingId) {
    apiPost('../../backend/bookings/approve_booking.php', {
        action:     'cancel',
        booking_id: bookingId
    }).then(function (response) {
        if (response.success) {
            showAlert('#admin-alert-container', 'Booking has been cancelled.', 'info');
            loadAllBookings();
        } else {
            showAlert('#admin-alert-container', response.message, 'error');
        }
    });
}

/* ============================================================
   PACKAGES ADMIN PAGE — INITIALIZATION
   ============================================================ */
function initPackagesAdmin() {
    loadAdminPackages();
    setupPackageModal();
}

/* ============================================================
   PACKAGES ADMIN PAGE — LOAD PACKAGES TABLE
   ============================================================ */
function loadAdminPackages() {
    const tbody = document.getElementById('packages-tbody');
    if (!tbody) return;

    tbody.innerHTML = buildTableLoadingRow(6);

    apiGet('../../backend/packages/get_packages.php?all=1')
        .then(function (response) {
            if (response.success && response.data.length > 0) {
                tbody.innerHTML = '';
                response.data.forEach(function (pkg) {
                    tbody.innerHTML += buildPackageTableRow(pkg);
                });
                attachPackageActions();
            } else {
                tbody.innerHTML = buildTableEmptyRow(6, 'No packages found.');
            }
        });
}

/* ============================================================
   PACKAGES ADMIN PAGE — SETUP ADD/EDIT MODAL
   ============================================================ */
function setupPackageModal() {
    const addBtn  = document.getElementById('add-package-btn');
    const overlay = document.getElementById('package-modal-overlay');
    const form    = document.getElementById('package-form');
    const closeBtn = document.getElementById('package-modal-close');

    if (addBtn) {
        addBtn.addEventListener('click', function () {
            resetPackageForm();
            document.getElementById('package-modal-title').textContent = 'Add New Package';
            if (overlay) overlay.classList.add('open');
        });
    }

    if (closeBtn) {
        closeBtn.addEventListener('click', function () {
            if (overlay) overlay.classList.remove('open');
        });
    }

    if (overlay) {
        overlay.addEventListener('click', function (e) {
            if (e.target === overlay) overlay.classList.remove('open');
        });
    }

    if (form) {
        form.addEventListener('submit', function (e) {
            e.preventDefault();
            submitPackageForm();
        });
    }

    // Image preview
    const imgInput = document.getElementById('package-image-input');
    if (imgInput) {
        imgInput.addEventListener('change', function () {
            previewPackageImage(this);
        });
    }
}

/* ============================================================
   PACKAGES ADMIN PAGE — ATTACH ROW ACTIONS
   ============================================================ */
function attachPackageActions() {
    // Edit package
    document.querySelectorAll('.btn-edit-package').forEach(function (btn) {
        btn.addEventListener('click', function () {
            const id = this.getAttribute('data-id');
            openEditPackageModal(id);
        });
    });

    // Toggle active/inactive
    document.querySelectorAll('.btn-toggle-package').forEach(function (btn) {
        btn.addEventListener('click', function () {
            const id     = this.getAttribute('data-id');
            const status = this.getAttribute('data-status');
            const action = status === '1' ? 'deactivate' : 'activate';
            if (confirmAction(action.charAt(0).toUpperCase() + action.slice(1) + ' this package?')) {
                togglePackageStatus(id, action);
            }
        });
    });

    // Delete package
    document.querySelectorAll('.btn-delete-package').forEach(function (btn) {
        btn.addEventListener('click', function () {
            const id = this.getAttribute('data-id');
            if (confirmAction('Delete this package? This cannot be undone.')) {
                deletePackage(id);
            }
        });
    });
}

/* ============================================================
   PACKAGES ADMIN PAGE — OPEN EDIT MODAL
   ============================================================ */
function openEditPackageModal(packageId) {
    const overlay = document.getElementById('package-modal-overlay');

    apiGet('../../backend/packages/get_packages.php?id=' + packageId)
        .then(function (response) {
            if (response.success && response.data) {
                populatePackageForm(response.data);
                document.getElementById('package-modal-title').textContent = 'Edit Package';
                if (overlay) overlay.classList.add('open');
            }
        });
}

/* ============================================================
   PACKAGES ADMIN PAGE — SUBMIT PACKAGE FORM
   ============================================================ */
function submitPackageForm() {
    const packageId = document.getElementById('package-id')?.value;

    const formData = {
        package_id:   packageId || null,
        package_name: document.getElementById('package-name')?.value.trim(),
        description:  document.getElementById('package-description')?.value.trim(),
        price:        document.getElementById('package-price')?.value,
        min_pax:      document.getElementById('package-min-pax')?.value,
        max_pax:      document.getElementById('package-max-pax')?.value,
        is_active:    document.getElementById('package-active')?.checked ? 1 : 0
    };

    const url = packageId
        ? '../../backend/packages/manage_packages.php?action=update'
        : '../../backend/packages/manage_packages.php?action=add';

    apiPost(url, formData)
        .then(function (response) {
            if (response.success) {
                showAlert(
                    '#admin-alert-container',
                    packageId ? 'Package updated successfully!' : 'Package added successfully!',
                    'success'
                );
                document.getElementById('package-modal-overlay').classList.remove('open');
                loadAdminPackages();
            } else {
                showAlert('#admin-alert-container', response.message, 'error');
            }
        });
}

/* ============================================================
   PACKAGES ADMIN PAGE — TOGGLE STATUS / DELETE
   ============================================================ */
function togglePackageStatus(packageId, action) {
    apiPost('../../backend/packages/manage_packages.php?action=' + action, {
        package_id: packageId
    }).then(function (response) {
        if (response.success) {
            showAlert('#admin-alert-container', 'Package status updated.', 'success');
            loadAdminPackages();
        } else {
            showAlert('#admin-alert-container', response.message, 'error');
        }
    });
}

function deletePackage(packageId) {
    apiPost('../../backend/packages/manage_packages.php?action=delete', {
        package_id: packageId
    }).then(function (response) {
        if (response.success) {
            showAlert('#admin-alert-container', 'Package deleted.', 'info');
            loadAdminPackages();
        } else {
            showAlert('#admin-alert-container', response.message, 'error');
        }
    });
}

/* ============================================================
   CALENDAR PAGE — INITIALIZATION
   ============================================================ */
function initCalendar() {
    // Track current displayed month
    window.calendarYear  = new Date().getFullYear();
    window.calendarMonth = new Date().getMonth(); // 0-indexed

    renderCalendar(window.calendarYear, window.calendarMonth);
    setupCalendarNavigation();
}

/* ============================================================
   CALENDAR PAGE — RENDER CALENDAR GRID
   ============================================================ */
function renderCalendar(year, month) {
    const grid        = document.getElementById('calendar-grid-body');
    const monthLabel  = document.getElementById('calendar-month-label');
    if (!grid || !monthLabel) return;

    const monthNames = [
        'January','February','March','April',
        'May','June','July','August',
        'September','October','November','December'
    ];

    monthLabel.textContent = monthNames[month] + ' ' + year;

    // Fetch booked dates for this month
    apiGet(
        '../../backend/calendar/get_calendar.php?year=' + year + '&month=' + (month + 1)
    ).then(function (response) {
        const bookedDates  = {};
        const blockedDates = {};

        if (response.success && response.data) {
            response.data.forEach(function (entry) {
                if (entry.status === 'booked')   bookedDates[entry.event_date]  = entry;
                if (entry.status === 'blocked')  blockedDates[entry.event_date] = entry;
            });
        }

        grid.innerHTML = '';

        const firstDay   = new Date(year, month, 1).getDay();
        const daysInMonth = new Date(year, month + 1, 0).getDate();
        const today       = new Date().toISOString().split('T')[0];

        // Fill empty cells before first day
        for (let i = 0; i < firstDay; i++) {
            grid.innerHTML += '<div class="calendar-day other-month"></div>';
        }

        // Render days
        for (let day = 1; day <= daysInMonth; day++) {
            const dateStr = year + '-'
                + String(month + 1).padStart(2, '0') + '-'
                + String(day).padStart(2, '0');

            let classes = 'calendar-day';
            let tagHtml = '';

            if (dateStr === today)             classes += ' today';
            if (bookedDates[dateStr])          classes += ' booked';
            if (blockedDates[dateStr])         classes += ' blocked';

            if (bookedDates[dateStr]) {
                tagHtml = `<span class="calendar-event-tag booked">
                    ${sanitize(bookedDates[dateStr].notes || 'Booked')}
                </span>`;
            } else if (blockedDates[dateStr]) {
                tagHtml = `<span class="calendar-event-tag blocked">Blocked</span>`;
            }

            grid.innerHTML += `
                <div class="${classes}" data-date="${dateStr}">
                    <div class="day-number">${day}</div>
                    ${tagHtml}
                </div>
            `;
        }

        // Attach day click events
        attachCalendarDayClicks();
    });
}

/* ============================================================
   CALENDAR PAGE — NAVIGATION (prev/next month)
   ============================================================ */
function setupCalendarNavigation() {
    document.getElementById('calendar-prev-btn')
        ?.addEventListener('click', function () {
            window.calendarMonth--;
            if (window.calendarMonth < 0) {
                window.calendarMonth = 11;
                window.calendarYear--;
            }
            renderCalendar(window.calendarYear, window.calendarMonth);
        });

    document.getElementById('calendar-next-btn')
        ?.addEventListener('click', function () {
            window.calendarMonth++;
            if (window.calendarMonth > 11) {
                window.calendarMonth = 0;
                window.calendarYear++;
            }
            renderCalendar(window.calendarYear, window.calendarMonth);
        });
}

/* ============================================================
   CALENDAR PAGE — DAY CLICK — SHOW DATE INFO
   ============================================================ */
function attachCalendarDayClicks() {
    document.querySelectorAll('.calendar-day:not(.other-month)').forEach(function (day) {
        day.addEventListener('click', function () {
            const dateStr = this.getAttribute('data-date');
            if (dateStr) showCalendarDayInfo(dateStr);
        });
    });
}

/* ============================================================
   CALENDAR PAGE — SHOW DAY INFO IN MODAL
   ============================================================ */
function showCalendarDayInfo(dateStr) {
    const overlay = document.getElementById('calendar-modal-overlay');
    const body    = document.getElementById('calendar-modal-body');
    const title   = document.getElementById('calendar-modal-title');
    if (!overlay || !body) return;

    if (title) title.textContent = formatDate(dateStr);
    body.innerHTML = '<div class="spinner"></div>';
    overlay.classList.add('open');

    apiGet('../../backend/calendar/get_calendar.php?date=' + dateStr)
        .then(function (response) {
            if (response.success && response.data) {
                body.innerHTML = buildCalendarDayDetail(response.data, dateStr);
            } else {
                body.innerHTML = `
                    <p class="text-muted">No bookings on this date.</p>
                    <button class="btn btn-sm btn-outline"
                        onclick="blockDate('${dateStr}')">
                        Block This Date
                    </button>`;
            }
        });

    document.getElementById('calendar-modal-close')
        ?.addEventListener('click', function () {
            overlay.classList.remove('open');
        });

    overlay.addEventListener('click', function (e) {
        if (e.target === overlay) overlay.classList.remove('open');
    });
}

/* ============================================================
   CALENDAR PAGE — BLOCK A DATE
   ============================================================ */
function blockDate(dateStr) {
    if (!confirmAction('Block ' + formatDate(dateStr) + '? No bookings will be allowed.')) return;

    apiPost('../../backend/calendar/get_calendar.php', {
        action: 'block',
        date:   dateStr
    }).then(function (response) {
        if (response.success) {
            showAlert('#admin-alert-container', 'Date blocked successfully.', 'info');
            document.getElementById('calendar-modal-overlay')?.classList.remove('open');
            renderCalendar(window.calendarYear, window.calendarMonth);
        } else {
            showAlert('#admin-alert-container', response.message, 'error');
        }
    });
}

/* ============================================================
   SALES PAGE — INITIALIZATION
   ============================================================ */
function initSales() {
    loadSalesSummary();
    loadSalesTable();
    setupSalesDateFilter();
}

/* ============================================================
   SALES PAGE — LOAD SUMMARY CARDS
   ============================================================ */
function loadSalesSummary() {
    apiGet('../../backend/sales/get_sales.php?summary=1')
        .then(function (response) {
            if (response.success && response.data) {
                setStatValue('sales-today',  formatCurrency(response.data.today   || 0));
                setStatValue('sales-month',  formatCurrency(response.data.month   || 0));
                setStatValue('sales-total',  formatCurrency(response.data.total   || 0));
            }
        });
}

/* ============================================================
   SALES PAGE — LOAD SALES TABLE
   ============================================================ */
function loadSalesTable(dateFrom = '', dateTo = '') {
    const tbody = document.getElementById('sales-tbody');
    if (!tbody) return;

    tbody.innerHTML = buildTableLoadingRow(7);

    let url = '../../backend/sales/get_sales.php';
    const params = [];
    if (dateFrom) params.push('date_from=' + dateFrom);
    if (dateTo)   params.push('date_to='   + dateTo);
    if (params.length) url += '?' + params.join('&');

    apiGet(url)
        .then(function (response) {
            if (response.success && response.data.length > 0) {
                tbody.innerHTML = '';
                response.data.forEach(function (sale) {
                    tbody.innerHTML += buildSalesRow(sale);
                });
            } else {
                tbody.innerHTML = buildTableEmptyRow(7, 'No sales records found.');
            }
        });
}

/* ============================================================
   SALES PAGE — DATE FILTER
   ============================================================ */
function setupSalesDateFilter() {
    const filterBtn = document.getElementById('sales-filter-btn');
    if (!filterBtn) return;

    filterBtn.addEventListener('click', function () {
        const dateFrom = document.getElementById('sales-date-from')?.value;
        const dateTo   = document.getElementById('sales-date-to')?.value;
        loadSalesTable(dateFrom, dateTo);
    });

    const resetBtn = document.getElementById('sales-reset-btn');
    if (resetBtn) {
        resetBtn.addEventListener('click', function () {
            const dateFromInput = document.getElementById('sales-date-from');
            const dateToInput   = document.getElementById('sales-date-to');
            if (dateFromInput) dateFromInput.value = '';
            if (dateToInput)   dateToInput.value   = '';
            loadSalesTable();
        });
    }
}

/* ============================================================
   ARCHIVES PAGE — INITIALIZATION
   ============================================================ */
function initArchives() {
    loadArchivedRecords();
    setupArchiveSearch();
    setupArchiveButton();
}

/* ============================================================
   ARCHIVES PAGE — LOAD ARCHIVED RECORDS
   ============================================================ */
function loadArchivedRecords(search = '') {
    const tbody = document.getElementById('archives-tbody');
    if (!tbody) return;

    tbody.innerHTML = buildTableLoadingRow(8);

    let url = '../../backend/sales/archive_sales.php?fetch=1';
    if (search) url += '&search=' + encodeURIComponent(search);

    apiGet(url)
        .then(function (response) {
            if (response.success && response.data.length > 0) {
                tbody.innerHTML = '';
                response.data.forEach(function (record) {
                    tbody.innerHTML += buildArchiveRow(record);
                });
            } else {
                tbody.innerHTML = buildTableEmptyRow(8, 'No archived records found.');
            }
        });
}

/* ============================================================
   ARCHIVES PAGE — SEARCH
   ============================================================ */
function setupArchiveSearch() {
    const searchInput = document.getElementById('archive-search');
    if (!searchInput) return;

    searchInput.addEventListener(
        'input',
        debounce(function () {
            loadArchivedRecords(this.value);
        }, 300)
    );
}

/* ============================================================
   ARCHIVES PAGE — ARCHIVE NOW BUTTON
   Moves completed sales to archive
   ============================================================ */
function setupArchiveButton() {
    const archiveBtn = document.getElementById('archive-now-btn');
    if (!archiveBtn) return;

    archiveBtn.addEventListener('click', function () {
        if (confirmAction(
            'Archive all completed sales records? ' +
            'This will move them to the historical archive.'
        )) {
            archiveNow();
        }
    });
}

function archiveNow() {
    apiPost('../../backend/sales/archive_sales.php', {
        action: 'archive_completed'
    }).then(function (response) {
        if (response.success) {
            showAlert(
                '#admin-alert-container',
                'Sales records archived successfully! ' + (response.data?.count || 0) + ' records moved.',
                'success'
            );
            loadArchivedRecords();
        } else {
            showAlert('#admin-alert-container', response.message, 'error');
        }
    });
}

/* ============================================================
   TABLE ROW BUILDERS
   ============================================================ */

/* Inquiry table row */
function buildInquiryRow(inquiry, showActions) {
    const actions = showActions ? `
        <div class="table-actions">
            <button class="btn-table btn-table-view btn-view-inquiry"
                data-id="${inquiry.inquiry_id}" title="View">
                ${iconEye()}
            </button>
            ${inquiry.status === 'pending' ? `
            <button class="btn-table btn-table-approve btn-approve-inquiry"
                data-id="${inquiry.inquiry_id}" title="Approve">
                ${iconCheck()}
            </button>
            <button class="btn-table btn-table-delete btn-reject-inquiry"
                data-id="${inquiry.inquiry_id}" title="Reject">
                ${iconX()}
            </button>` : ''}
        </div>` : '';

    return `
        <tr>
            <td class="td-name">${sanitize(inquiry.full_name)}</td>
            <td>${sanitize(inquiry.email)}</td>
            <td>${sanitize(inquiry.package_name || 'N/A')}</td>
            <td>${formatDate(inquiry.event_date)}</td>
            <td>${sanitize(inquiry.event_type)}</td>
            <td><span class="badge badge-${inquiry.status}">${inquiry.status}</span></td>
            ${showActions ? `<td>${actions}</td>` : ''}
        </tr>
    `;
}

/* Booking table row */
function buildBookingRow(booking, showActions) {
    const actions = showActions ? `
        <div class="table-actions">
            <button class="btn-table btn-table-view btn-view-booking"
                data-id="${booking.booking_id}" title="View">
                ${iconEye()}
            </button>
            ${booking.booking_status === 'confirmed' ? `
            <button class="btn-table btn-table-approve btn-complete-booking"
                data-id="${booking.booking_id}" title="Mark Complete">
                ${iconCheck()}
            </button>
            <button class="btn-table btn-table-delete btn-cancel-booking"
                data-id="${booking.booking_id}" title="Cancel">
                ${iconX()}
            </button>` : ''}
        </div>` : '';

    return `
        <tr>
            <td class="td-name">${sanitize(booking.full_name)}</td>
            <td>${sanitize(booking.package_name)}</td>
            <td>${formatDate(booking.event_date)}</td>
            <td>${sanitize(booking.event_type)}</td>
            <td>${booking.number_of_guests}</td>
            <td>${formatCurrency(booking.total_amount)}</td>
            <td>
                <span class="badge badge-${booking.booking_status}">
                    ${booking.booking_status}
                </span>
            </td>
            ${showActions ? `<td>${actions}</td>` : ''}
        </tr>
    `;
}

/* Package table row */
function buildPackageTableRow(pkg) {
    const statusLabel = pkg.is_active == 1 ? 'Active' : 'Inactive';
    const statusClass = pkg.is_active == 1 ? 'badge-approved' : 'badge-rejected';

    return `
        <tr>
            <td class="td-name">${sanitize(pkg.package_name)}</td>
            <td>${sanitize(pkg.description?.substring(0, 60))}...</td>
            <td>${formatCurrency(pkg.price)}</td>
            <td>${pkg.min_pax} – ${pkg.max_pax}</td>
            <td><span class="badge ${statusClass}">${statusLabel}</span></td>
            <td>
                <div class="table-actions">
                    <button class="btn-table btn-table-edit btn-edit-package"
                        data-id="${pkg.package_id}" title="Edit">
                        ${iconEdit()}
                    </button>
                    <button class="btn-table btn-table-approve btn-toggle-package"
                        data-id="${pkg.package_id}"
                        data-status="${pkg.is_active}" title="Toggle Status">
                        ${iconToggle()}
                    </button>
                    <button class="btn-table btn-table-delete btn-delete-package"
                        data-id="${pkg.package_id}" title="Delete">
                        ${iconTrash()}
                    </button>
                </div>
            </td>
        </tr>
    `;
}

/* Sales table row */
function buildSalesRow(sale) {
    return `
        <tr>
            <td>${sale.transaction_id}</td>
            <td class="td-name">${sanitize(sale.full_name)}</td>
            <td>${sanitize(sale.package_name)}</td>
            <td>${formatDate(sale.payment_date)}</td>
            <td>${sanitize(sale.payment_type)}</td>
            <td class="fw-bold">${formatCurrency(sale.amount_paid)}</td>
            <td class="td-muted">${sanitize(sale.notes || '—')}</td>
        </tr>
    `;
}

/* Archive table row */
function buildArchiveRow(record) {
    return `
        <tr>
            <td>${record.archive_id}</td>
            <td class="td-name">${sanitize(record.customer_full_name)}</td>
            <td>${sanitize(record.package_name)}</td>
            <td>${formatDate(record.event_date)}</td>
            <td>${formatCurrency(record.total_amount)}</td>
            <td>${formatCurrency(record.amount_paid)}</td>
            <td>${formatDate(record.archived_at)}</td>
            <td class="td-muted">${sanitize(record.notes || '—')}</td>
        </tr>
    `;
}

/* ============================================================
   DETAIL BUILDERS (for modals)
   ============================================================ */
function buildInquiryDetail(i) {
    return `
        <div class="detail-grid">
            <div class="detail-item">
                <span class="detail-label">Full Name</span>
                <span class="detail-value">${sanitize(i.full_name)}</span>
            </div>
            <div class="detail-item">
                <span class="detail-label">Email</span>
                <span class="detail-value">${sanitize(i.email)}</span>
            </div>
            <div class="detail-item">
                <span class="detail-label">Phone</span>
                <span class="detail-value">${sanitize(i.phone)}</span>
            </div>
            <div class="detail-item">
                <span class="detail-label">Package</span>
                <span class="detail-value">${sanitize(i.package_name || 'N/A')}</span>
            </div>
            <div class="detail-item">
                <span class="detail-label">Event Date</span>
                <span class="detail-value">${formatDate(i.event_date)}</span>
            </div>
            <div class="detail-item">
                <span class="detail-label">Event Type</span>
                <span class="detail-value">${sanitize(i.event_type)}</span>
            </div>
            <div class="detail-item">
                <span class="detail-label">Guests</span>
                <span class="detail-value">${i.number_of_guests}</span>
            </div>
            <div class="detail-item">
                <span class="detail-label">Venue</span>
                <span class="detail-value">${sanitize(i.venue || 'N/A')}</span>
            </div>
        </div>
        <div class="detail-item">
            <span class="detail-label">Special Requests</span>
            <span class="detail-value">${sanitize(i.special_requests || 'None')}</span>
        </div>
        <div class="detail-item" style="margin-top:1rem;">
            <span class="detail-label">Status</span>
            <span class="badge badge-${i.status}">${i.status}</span>
        </div>
    `;
}

function buildBookingDetail(b) {
    return `
        <div class="detail-grid">
            <div class="detail-item">
                <span class="detail-label">Customer</span>
                <span class="detail-value">${sanitize(b.full_name)}</span>
            </div>
            <div class="detail-item">
                <span class="detail-label">Package</span>
                <span class="detail-value">${sanitize(b.package_name)}</span>
            </div>
            <div class="detail-item">
                <span class="detail-label">Event Date</span>
                <span class="detail-value">${formatDate(b.event_date)}</span>
            </div>
            <div class="detail-item">
                <span class="detail-label">Event Type</span>
                <span class="detail-value">${sanitize(b.event_type)}</span>
            </div>
            <div class="detail-item">
                <span class="detail-label">Guests</span>
                <span class="detail-value">${b.number_of_guests}</span>
            </div>
            <div class="detail-item">
                <span class="detail-label">Venue</span>
                <span class="detail-value">${sanitize(b.venue || 'N/A')}</span>
            </div>
            <div class="detail-item">
                <span class="detail-label">Total Amount</span>
                <span class="detail-value fw-bold">${formatCurrency(b.total_amount)}</span>
            </div>
            <div class="detail-item">
                <span class="detail-label">Down Payment</span>
                <span class="detail-value">${formatCurrency(b.down_payment)}</span>
            </div>
            <div class="detail-item">
                <span class="detail-label">Balance</span>
                <span class="detail-value">${formatCurrency(b.balance)}</span>
            </div>
            <div class="detail-item">
                <span class="detail-label">Status</span>
                <span class="badge badge-${b.booking_status}">${b.booking_status}</span>
            </div>
        </div>
        <div class="detail-item" style="margin-top:0.75rem;">
            <span class="detail-label">Notes</span>
            <span class="detail-value">${sanitize(b.notes || 'None')}</span>
        </div>
    `;
}

function buildCalendarDayDetail(data, dateStr) {
    if (!data) return '<p class="text-muted">No event on this date.</p>';
    return `
        <div class="detail-grid">
            <div class="detail-item">
                <span class="detail-label">Date</span>
                <span class="detail-value">${formatDate(dateStr)}</span>
            </div>
            <div class="detail-item">
                <span class="detail-label">Status</span>
                <span class="badge badge-${data.status}">${data.status}</span>
            </div>
            <div class="detail-item">
                <span class="detail-label">Notes</span>
                <span class="detail-value">${sanitize(data.notes || 'None')}</span>
            </div>
        </div>
    `;
}

/* ============================================================
   PACKAGE FORM HELPERS
   ============================================================ */
function resetPackageForm() {
    const form = document.getElementById('package-form');
    if (form) form.reset();
    const idInput = document.getElementById('package-id');
    if (idInput) idInput.value = '';
    const preview = document.getElementById('package-img-preview');
    if (preview) preview.classList.remove('visible');
}

function populatePackageForm(pkg) {
    const setValue = (id, val) => {
        const el = document.getElementById(id);
        if (el) el.value = val || '';
    };
    setValue('package-id',          pkg.package_id);
    setValue('package-name',        pkg.package_name);
    setValue('package-description', pkg.description);
    setValue('package-price',       pkg.price);
    setValue('package-min-pax',     pkg.min_pax);
    setValue('package-max-pax',     pkg.max_pax);

    const activeCheck = document.getElementById('package-active');
    if (activeCheck) activeCheck.checked = pkg.is_active == 1;
}

function previewPackageImage(input) {
    const preview = document.getElementById('package-img-preview');
    if (!preview || !input.files || !input.files[0]) return;

    const reader = new FileReader();
    reader.onload = function (e) {
        preview.src = e.target.result;
        preview.classList.add('visible');
    };
    reader.readAsDataURL(input.files[0]);
}

/* ============================================================
   TABLE UTILITY BUILDERS
   ============================================================ */
function buildTableLoadingRow(cols) {
    return `
        <tr>
            <td colspan="${cols}" style="text-align:center; padding:2rem;">
                <div class="spinner"></div>
            </td>
        </tr>
    `;
}

function buildTableEmptyRow(cols, message) {
    return `
        <tr>
            <td colspan="${cols}" class="table-empty">
                ${iconEmpty()}
                <p>${message}</p>
            </td>
        </tr>
    `;
}

/* ============================================================
   INLINE SVG ICON HELPERS
   ============================================================ */
function iconEye() {
    return '<svg viewBox="0 0 24 24"><path d="M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zm0 12.5c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3z"/></svg>';
}

function iconCheck() {
    return '<svg viewBox="0 0 24 24"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/></svg>';
}

function iconX() {
    return '<svg viewBox="0 0 24 24"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>';
}

function iconEdit() {
    return '<svg viewBox="0 0 24 24"><path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04a1 1 0 000-1.41l-2.34-2.34a1 1 0 00-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z"/></svg>';
}

function iconTrash() {
    return '<svg viewBox="0 0 24 24"><path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/></svg>';
}

function iconToggle() {
    return '<svg viewBox="0 0 24 24"><path d="M17 7H7c-2.76 0-5 2.24-5 5s2.24 5 5 5h10c2.76 0 5-2.24 5-5s-2.24-5-5-5zm0 8c-1.66 0-3-1.34-3-3s1.34-3 3-3 3 1.34 3 3-1.34 3-3 3z"/></svg>';
}

function iconEmpty() {
    return '<svg viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/></svg>';
}