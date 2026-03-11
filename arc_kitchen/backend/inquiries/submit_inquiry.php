<?php
// ============================================================
// ARC KITCHEN CATERING MANAGEMENT SYSTEM
// FILE: /backend/inquiries/submit_inquiry.php
// PURPOSE: Handles customer inquiry form submission
// ============================================================

require_once '../../config/database.php';

// Only allow POST requests
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    sendResponse(false, 'Invalid request method.');
}

// ============================================================
// GET AND DECODE JSON REQUEST BODY
// ============================================================
$rawInput = file_get_contents('php://input');
$input    = json_decode($rawInput, true);

if (!$input) {
    sendResponse(false, 'Invalid request data.');
}

// ============================================================
// SANITIZE ALL INPUT FIELDS
// ============================================================
$fullName       = sanitizeInput($input['full_name']        ?? '');
$email          = sanitizeInput($input['email']            ?? '');
$phone          = sanitizeInput($input['phone']            ?? '');
$address        = sanitizeInput($input['address']          ?? '');
$packageId      = isset($input['package_id'])
                    ? (int)$input['package_id']
                    : null;
$eventDate      = sanitizeInput($input['event_date']       ?? '');
$eventType      = sanitizeInput($input['event_type']       ?? '');
$numberOfGuests = isset($input['number_of_guests'])
                    ? (int)$input['number_of_guests']
                    : 0;
$venue          = sanitizeInput($input['venue']            ?? '');
$specialRequests = sanitizeInput($input['special_requests'] ?? '');

// ============================================================
// SERVER-SIDE VALIDATION
// ============================================================

// Full name
if (empty($fullName) || strlen($fullName) < 2) {
    sendResponse(false, 'Please enter your full name.');
}

// Email
if (empty($email) || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
    sendResponse(false, 'Please enter a valid email address.');
}

// Phone — PH format validation
if (empty($phone) || !preg_match('/^(09|\+639)\d{9}$/', $phone)) {
    sendResponse(
        false,
        'Please enter a valid Philippine phone number (e.g. 09171234567).'
    );
}

// Package
if (empty($packageId) || $packageId < 1) {
    sendResponse(false, 'Please select a catering package.');
}

// Event date
if (empty($eventDate)) {
    sendResponse(false, 'Please select a preferred event date.');
}

// Validate event date is not in the past
$today     = new DateTime('today');
$eventDateObj = DateTime::createFromFormat('Y-m-d', $eventDate);

if (!$eventDateObj) {
    sendResponse(false, 'Invalid event date format.');
}

if ($eventDateObj <= $today) {
    sendResponse(false, 'Event date must be a future date.');
}

// Event type
if (empty($eventType)) {
    sendResponse(false, 'Please specify the type of event.');
}

// Number of guests
if ($numberOfGuests < 1) {
    sendResponse(false, 'Please enter a valid number of guests.');
}

// ============================================================
// DATABASE OPERATIONS
// ============================================================
try {
    $pdo = getDBConnection();

    // ----------------------------------------------------------
    // STEP 1: CHECK IF DATE IS ALREADY BOOKED OR BLOCKED
    // Prevent booking conflicts
    // ----------------------------------------------------------
    $stmtCheck = $pdo->prepare(
        'SELECT status
         FROM   calendar_availability
         WHERE  event_date = :event_date
         AND    status IN (\'booked\', \'blocked\')
         LIMIT  1'
    );
    $stmtCheck->execute([':event_date' => $eventDate]);
    $existingDate = $stmtCheck->fetch();

    if ($existingDate) {
        if ($existingDate['status'] === 'booked') {
            sendResponse(
                false,
                'Sorry, the selected date is already booked. ' .
                'Please choose a different date.'
            );
        }
        if ($existingDate['status'] === 'blocked') {
            sendResponse(
                false,
                'Sorry, the selected date is not available. ' .
                'Please choose a different date.'
            );
        }
    }

    // ----------------------------------------------------------
    // STEP 2: CHECK IF PACKAGE EXISTS AND IS ACTIVE
    // ----------------------------------------------------------
    $stmtPkg = $pdo->prepare(
        'SELECT package_id, package_name
         FROM   catering_packages
         WHERE  package_id = :package_id
         AND    is_active   = 1
         LIMIT  1'
    );
    $stmtPkg->execute([':package_id' => $packageId]);
    $package = $stmtPkg->fetch();

    if (!$package) {
        sendResponse(
            false,
            'Selected package is not available. Please choose another.'
        );
    }

    // ----------------------------------------------------------
    // STEP 3: CREATE OR FIND CUSTOMER RECORD
    // Check if customer email already exists
    // ----------------------------------------------------------
    $stmtCust = $pdo->prepare(
        'SELECT customer_id
         FROM   customers
         WHERE  email = :email
         LIMIT  1'
    );
    $stmtCust->execute([':email' => $email]);
    $existingCustomer = $stmtCust->fetch();

    if ($existingCustomer) {
        // Use existing customer record
        $customerId = $existingCustomer['customer_id'];

        // Update customer info in case it changed
        $stmtUpdateCust = $pdo->prepare(
            'UPDATE customers
             SET    full_name  = :full_name,
                    phone      = :phone,
                    address    = :address
             WHERE  customer_id = :customer_id'
        );
        $stmtUpdateCust->execute([
            ':full_name'   => $fullName,
            ':phone'       => $phone,
            ':address'     => $address,
            ':customer_id' => $customerId
        ]);

    } else {
        // Insert new customer record
        $stmtNewCust = $pdo->prepare(
            'INSERT INTO customers
                (full_name, email, phone, address)
             VALUES
                (:full_name, :email, :phone, :address)'
        );
        $stmtNewCust->execute([
            ':full_name' => $fullName,
            ':email'     => $email,
            ':phone'     => $phone,
            ':address'   => $address
        ]);
        $customerId = (int)$pdo->lastInsertId();
    }

    // ----------------------------------------------------------
    // STEP 4: INSERT INQUIRY RECORD
    // ----------------------------------------------------------
    $stmtInquiry = $pdo->prepare(
        'INSERT INTO inquiries
            (customer_id,
             package_id,
             event_date,
             event_type,
             number_of_guests,
             venue,
             special_requests,
             status)
         VALUES
            (:customer_id,
             :package_id,
             :event_date,
             :event_type,
             :number_of_guests,
             :venue,
             :special_requests,
             \'pending\')'
    );

    $stmtInquiry->execute([
        ':customer_id'      => $customerId,
        ':package_id'       => $packageId,
        ':event_date'       => $eventDate,
        ':event_type'       => $eventType,
        ':number_of_guests' => $numberOfGuests,
        ':venue'            => $venue,
        ':special_requests' => $specialRequests
    ]);

    $inquiryId = (int)$pdo->lastInsertId();

    // ----------------------------------------------------------
    // STEP 5: RETURN SUCCESS RESPONSE
    // ----------------------------------------------------------
    sendResponse(true, 'Inquiry submitted successfully!', [
        'inquiry_id'   => $inquiryId,
        'customer_name' => $fullName,
        'event_date'   => $eventDate,
        'package_name' => $package['package_name']
    ]);

} catch (PDOException $e) {
    error_log('Submit Inquiry DB Error: ' . $e->getMessage());
    sendResponse(
        false,
        'A server error occurred while submitting your inquiry. ' .
        'Please try again.'
    );
}
?>