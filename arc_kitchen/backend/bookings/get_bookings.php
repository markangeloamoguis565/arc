<?php
// ============================================================
// ARC KITCHEN CATERING MANAGEMENT SYSTEM
// FILE: /backend/bookings/get_bookings.php
// PURPOSE: Fetch booking records with filters and search
// ============================================================

require_once '../../config/database.php';

// Admin authentication required
requireAdminLogin();

// Only allow GET requests
if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    sendResponse(false, 'Invalid request method.');
}

// ============================================================
// ROUTE REQUEST BASED ON PARAMETERS
// ============================================================

// Single booking by ID
if (isset($_GET['id'])) {
    $id = (int)$_GET['id'];
    getSingleBooking($id);
    exit();
}

// Upcoming bookings for dashboard
if (isset($_GET['upcoming'])) {
    $limit = isset($_GET['limit'])
        ? (int)$_GET['limit']
        : 5;
    getUpcomingBookings($limit);
    exit();
}

// All bookings with optional filters
$status = isset($_GET['status'])
    ? sanitizeInput($_GET['status'])
    : '';
$search = isset($_GET['search'])
    ? sanitizeInput($_GET['search'])
    : '';

getAllBookings($status, $search);

// ============================================================
// GET ALL BOOKINGS
// Supports status filter and search
// ============================================================
function getAllBookings($status = '', $search = '') {

    try {
        $pdo = getDBConnection();

        // Base query — joins customers and packages
        $sql = 'SELECT  b.booking_id,
                        b.event_date,
                        b.event_type,
                        b.number_of_guests,
                        b.venue,
                        b.total_amount,
                        b.down_payment,
                        b.balance,
                        b.booking_status,
                        b.notes,
                        b.created_at,
                        b.updated_at,
                        c.customer_id,
                        c.full_name,
                        c.email,
                        c.phone,
                        c.address,
                        p.package_id,
                        p.package_name,
                        p.price         AS package_price
                FROM    bookings        b
                JOIN    customers       c
                    ON  b.customer_id   = c.customer_id
                JOIN    catering_packages p
                    ON  b.package_id    = p.package_id
                WHERE   1 = 1';

        $params = [];

        // Filter by booking status
        if (!empty($status)) {
            $validStatuses = [
                'confirmed',
                'ongoing',
                'completed',
                'cancelled'
            ];
            if (in_array($status, $validStatuses)) {
                $sql .= ' AND b.booking_status = :status';
                $params[':status'] = $status;
            }
        }

        // Search by customer name, package, or event type
        if (!empty($search)) {
            $sql .= ' AND (
                c.full_name   LIKE :search OR
                p.package_name LIKE :search OR
                b.event_type  LIKE :search
            )';
            $params[':search'] = '%' . $search . '%';
        }

        // Order by event date ascending
        $sql .= ' ORDER BY b.event_date ASC';

        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);
        $bookings = $stmt->fetchAll();

        sendResponse(true, 'Bookings retrieved.', $bookings);

    } catch (PDOException $e) {
        error_log('Get Bookings DB Error: ' . $e->getMessage());
        sendResponse(false, 'Failed to retrieve bookings.');
    }
}

// ============================================================
// GET SINGLE BOOKING BY ID
// ============================================================
function getSingleBooking($bookingId) {

    if ($bookingId < 1) {
        sendResponse(false, 'Invalid booking ID.');
    }

    try {
        $pdo = getDBConnection();

        $stmt = $pdo->prepare(
            'SELECT  b.booking_id,
                     b.event_date,
                     b.event_type,
                     b.number_of_guests,
                     b.venue,
                     b.total_amount,
                     b.down_payment,
                     b.balance,
                     b.booking_status,
                     b.notes,
                     b.created_at,
                     b.updated_at,
                     c.customer_id,
                     c.full_name,
                     c.email,
                     c.phone,
                     c.address,
                     p.package_id,
                     p.package_name,
                     p.price         AS package_price,
                     p.min_pax,
                     p.max_pax
             FROM    bookings        b
             JOIN    customers       c
                 ON  b.customer_id   = c.customer_id
             JOIN    catering_packages p
                 ON  b.package_id    = p.package_id
             WHERE   b.booking_id    = :booking_id
             LIMIT   1'
        );

        $stmt->execute([':booking_id' => $bookingId]);
        $booking = $stmt->fetch();

        if (!$booking) {
            sendResponse(false, 'Booking not found.');
        }

        // ----------------------------------------------------------
        // FETCH PAYMENT HISTORY FOR THIS BOOKING
        // ----------------------------------------------------------
        $stmtPayments = $pdo->prepare(
            'SELECT  transaction_id,
                     amount_paid,
                     payment_type,
                     payment_date,
                     notes
             FROM    sales_transactions
             WHERE   booking_id   = :booking_id
             ORDER BY payment_date ASC'
        );
        $stmtPayments->execute([':booking_id' => $bookingId]);
        $payments = $stmtPayments->fetchAll();

        // Attach payment history to booking data
        $booking['payment_history'] = $payments;

        sendResponse(true, 'Booking retrieved.', $booking);

    } catch (PDOException $e) {
        error_log('Get Single Booking DB Error: ' . $e->getMessage());
        sendResponse(false, 'Failed to retrieve booking.');
    }
}

// ============================================================
// GET UPCOMING BOOKINGS FOR DASHBOARD
// Returns confirmed bookings with future event dates
// ============================================================
function getUpcomingBookings($limit = 5) {

    try {
        $pdo = getDBConnection();

        $stmt = $pdo->prepare(
            'SELECT  b.booking_id,
                     b.event_date,
                     b.event_type,
                     b.number_of_guests,
                     b.total_amount,
                     b.booking_status,
                     c.full_name,
                     c.phone,
                     p.package_name
             FROM    bookings        b
             JOIN    customers       c
                 ON  b.customer_id   = c.customer_id
             JOIN    catering_packages p
                 ON  b.package_id    = p.package_id
             WHERE   b.booking_status IN (\'confirmed\', \'ongoing\')
             AND     b.event_date     >= CURDATE()
             ORDER BY b.event_date    ASC
             LIMIT   :limit'
        );

        $stmt->bindValue(':limit', $limit, PDO::PARAM_INT);
        $stmt->execute();
        $bookings = $stmt->fetchAll();

        sendResponse(true, 'Upcoming bookings retrieved.', $bookings);

    } catch (PDOException $e) {
        error_log(
            'Get Upcoming Bookings DB Error: ' . $e->getMessage()
        );
        sendResponse(false, 'Failed to retrieve upcoming bookings.');
    }
}
?>