<?php
// ============================================================
// ARC KITCHEN CATERING MANAGEMENT SYSTEM
// FILE: /backend/inquiries/get_inquiries.php
// PURPOSE: Fetch and manage inquiry records
// ============================================================

require_once '../../config/database.php';

// Admin authentication required for all operations
requireAdminLogin();

// ============================================================
// ROUTE REQUEST BASED ON METHOD AND PARAMETERS
// ============================================================
$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    handleGetRequest();
} elseif ($method === 'POST') {
    handlePostRequest();
} else {
    sendResponse(false, 'Invalid request method.');
}

// ============================================================
// HANDLE GET REQUESTS
// ============================================================
function handleGetRequest() {

    // -- Single inquiry by ID --
    if (isset($_GET['id'])) {
        $id = (int)$_GET['id'];
        getSingleInquiry($id);
        return;
    }

    // -- Dashboard stats --
    if (isset($_GET['stats'])) {
        getDashboardStats();
        return;
    }

    // -- All inquiries with optional filters --
    $status = isset($_GET['status'])
        ? sanitizeInput($_GET['status'])
        : '';
    $search = isset($_GET['search'])
        ? sanitizeInput($_GET['search'])
        : '';
    $limit  = isset($_GET['limit'])
        ? (int)$_GET['limit']
        : 0;

    getAllInquiries($status, $search, $limit);
}

// ============================================================
// HANDLE POST REQUESTS
// ============================================================
function handlePostRequest() {

    $rawInput = file_get_contents('php://input');
    $input    = json_decode($rawInput, true);

    if (!$input) {
        sendResponse(false, 'Invalid request data.');
    }

    $action = sanitizeInput($input['action'] ?? '');

    if ($action === 'reject') {
        $inquiryId = isset($input['inquiry_id'])
            ? (int)$input['inquiry_id']
            : 0;
        rejectInquiry($inquiryId);
    } else {
        sendResponse(false, 'Unknown action.');
    }
}

// ============================================================
// GET ALL INQUIRIES
// Supports status filter, search, and limit
// ============================================================
function getAllInquiries($status = '', $search = '', $limit = 0) {

    try {
        $pdo = getDBConnection();

        // Base query — joins customers and packages
        $sql = 'SELECT  i.inquiry_id,
                        i.event_date,
                        i.event_type,
                        i.number_of_guests,
                        i.venue,
                        i.special_requests,
                        i.status,
                        i.created_at,
                        c.customer_id,
                        c.full_name,
                        c.email,
                        c.phone,
                        c.address,
                        p.package_name
                FROM    inquiries      i
                JOIN    customers      c
                    ON  i.customer_id  = c.customer_id
                LEFT JOIN catering_packages p
                    ON  i.package_id   = p.package_id
                WHERE   1 = 1';

        $params = [];

        // Filter by status
        if (!empty($status)) {
            $validStatuses = ['pending','reviewed','approved','rejected'];
            if (in_array($status, $validStatuses)) {
                $sql .= ' AND i.status = :status';
                $params[':status'] = $status;
            }
        }

        // Search by name, email, or event type
        if (!empty($search)) {
            $sql .= ' AND (
                c.full_name  LIKE :search OR
                c.email      LIKE :search OR
                i.event_type LIKE :search
            )';
            $params[':search'] = '%' . $search . '%';
        }

        // Order by newest first
        $sql .= ' ORDER BY i.created_at DESC';

        // Apply limit if set
        if ($limit > 0) {
            $sql .= ' LIMIT ' . (int)$limit;
        }

        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);
        $inquiries = $stmt->fetchAll();

        sendResponse(true, 'Inquiries retrieved.', $inquiries);

    } catch (PDOException $e) {
        error_log('Get Inquiries DB Error: ' . $e->getMessage());
        sendResponse(false, 'Failed to retrieve inquiries.');
    }
}

// ============================================================
// GET SINGLE INQUIRY BY ID
// ============================================================
function getSingleInquiry($inquiryId) {

    if ($inquiryId < 1) {
        sendResponse(false, 'Invalid inquiry ID.');
    }

    try {
        $pdo = getDBConnection();

        $stmt = $pdo->prepare(
            'SELECT  i.inquiry_id,
                     i.event_date,
                     i.event_type,
                     i.number_of_guests,
                     i.venue,
                     i.special_requests,
                     i.status,
                     i.created_at,
                     i.updated_at,
                     c.customer_id,
                     c.full_name,
                     c.email,
                     c.phone,
                     c.address,
                     p.package_id,
                     p.package_name,
                     p.price
             FROM    inquiries i
             JOIN    customers c
                 ON  i.customer_id = c.customer_id
             LEFT JOIN catering_packages p
                 ON  i.package_id  = p.package_id
             WHERE   i.inquiry_id  = :inquiry_id
             LIMIT   1'
        );

        $stmt->execute([':inquiry_id' => $inquiryId]);
        $inquiry = $stmt->fetch();

        if (!$inquiry) {
            sendResponse(false, 'Inquiry not found.');
        }

        sendResponse(true, 'Inquiry retrieved.', $inquiry);

    } catch (PDOException $e) {
        error_log('Get Single Inquiry DB Error: ' . $e->getMessage());
        sendResponse(false, 'Failed to retrieve inquiry.');
    }
}

// ============================================================
// GET DASHBOARD STATS
// Returns counts for dashboard stat cards
// ============================================================
function getDashboardStats() {

    try {
        $pdo = getDBConnection();

        // Total inquiries
        $stmtInq = $pdo->query(
            'SELECT COUNT(*) AS total FROM inquiries'
        );
        $totalInquiries = (int)$stmtInq->fetchColumn();

        // Total confirmed bookings
        $stmtBook = $pdo->query(
            'SELECT COUNT(*) AS total
             FROM   bookings
             WHERE  booking_status IN (\'confirmed\', \'ongoing\')'
        );
        $totalBookings = (int)$stmtBook->fetchColumn();

        // Total sales amount
        $stmtSales = $pdo->query(
            'SELECT COALESCE(SUM(amount_paid), 0) AS total
             FROM   sales_transactions'
        );
        $totalSales = (float)$stmtSales->fetchColumn();

        // Total active packages
        $stmtPkg = $pdo->query(
            'SELECT COUNT(*) AS total
             FROM   catering_packages
             WHERE  is_active = 1'
        );
        $totalPackages = (int)$stmtPkg->fetchColumn();

        sendResponse(true, 'Stats retrieved.', [
            'total_inquiries' => $totalInquiries,
            'total_bookings'  => $totalBookings,
            'total_sales'     => $totalSales,
            'total_packages'  => $totalPackages
        ]);

    } catch (PDOException $e) {
        error_log('Dashboard Stats DB Error: ' . $e->getMessage());
        sendResponse(false, 'Failed to retrieve dashboard stats.');
    }
}

// ============================================================
// REJECT INQUIRY
// Updates inquiry status to 'rejected'
// ============================================================
function rejectInquiry($inquiryId) {

    if ($inquiryId < 1) {
        sendResponse(false, 'Invalid inquiry ID.');
    }

    try {
        $pdo = getDBConnection();

        // Check inquiry exists and is still pending
        $stmtCheck = $pdo->prepare(
            'SELECT status
             FROM   inquiries
             WHERE  inquiry_id = :inquiry_id
             LIMIT  1'
        );
        $stmtCheck->execute([':inquiry_id' => $inquiryId]);
        $inquiry = $stmtCheck->fetch();

        if (!$inquiry) {
            sendResponse(false, 'Inquiry not found.');
        }

        if ($inquiry['status'] === 'rejected') {
            sendResponse(false, 'Inquiry is already rejected.');
        }

        if ($inquiry['status'] === 'approved') {
            sendResponse(
                false,
                'Cannot reject an already approved inquiry.'
            );
        }

        // Update status to rejected
        $stmtReject = $pdo->prepare(
            'UPDATE inquiries
             SET    status     = \'rejected\',
                    updated_at = NOW()
             WHERE  inquiry_id = :inquiry_id'
        );
        $stmtReject->execute([':inquiry_id' => $inquiryId]);

        sendResponse(true, 'Inquiry rejected successfully.');

    } catch (PDOException $e) {
        error_log('Reject Inquiry DB Error: ' . $e->getMessage());
        sendResponse(false, 'Failed to reject inquiry.');
    }
}
?>