<?php
// ============================================================
// ARC KITCHEN CATERING MANAGEMENT SYSTEM
// FILE: /backend/bookings/approve_booking.php
// PURPOSE: Approve inquiries into bookings, complete or
//          cancel existing bookings
// ============================================================

require_once '../../config/database.php';

// Admin authentication required
requireAdminLogin();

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
// ROUTE TO CORRECT ACTION
// ============================================================
$action = sanitizeInput($input['action'] ?? 'approve');

switch ($action) {
    case 'approve':
        approveInquiry($input);
        break;
    case 'complete':
        updateBookingStatus(
            (int)($input['booking_id'] ?? 0),
            'completed'
        );
        break;
    case 'cancel':
        updateBookingStatus(
            (int)($input['booking_id'] ?? 0),
            'cancelled'
        );
        break;
    default:
        sendResponse(false, 'Unknown action.');
}

// ============================================================
// APPROVE INQUIRY — CREATE BOOKING
// ============================================================
function approveInquiry($input) {

    $inquiryId = isset($input['inquiry_id'])
        ? (int)$input['inquiry_id']
        : 0;

    if ($inquiryId < 1) {
        sendResponse(false, 'Invalid inquiry ID.');
    }

    try {
        $pdo = getDBConnection();

        // ----------------------------------------------------------
        // STEP 1: FETCH FULL INQUIRY DETAILS
        // ----------------------------------------------------------
        $stmtInq = $pdo->prepare(
            'SELECT  i.inquiry_id,
                     i.customer_id,
                     i.package_id,
                     i.event_date,
                     i.event_type,
                     i.number_of_guests,
                     i.venue,
                     i.special_requests,
                     i.status,
                     p.price        AS package_price,
                     p.package_name
             FROM    inquiries i
             JOIN    catering_packages p
                 ON  i.package_id = p.package_id
             WHERE   i.inquiry_id = :inquiry_id
             LIMIT   1'
        );
        $stmtInq->execute([':inquiry_id' => $inquiryId]);
        $inquiry = $stmtInq->fetch();

        if (!$inquiry) {
            sendResponse(false, 'Inquiry not found.');
        }

        // Check if already processed
        if ($inquiry['status'] === 'approved') {
            sendResponse(false, 'This inquiry has already been approved.');
        }

        if ($inquiry['status'] === 'rejected') {
            sendResponse(false, 'Cannot approve a rejected inquiry.');
        }

        // ----------------------------------------------------------
        // STEP 2: CHECK FOR DATE CONFLICT
        // Prevent double booking on the same date
        // ----------------------------------------------------------
        $stmtDateCheck = $pdo->prepare(
            'SELECT booking_id
             FROM   bookings
             WHERE  event_date      = :event_date
             AND    booking_status  IN (\'confirmed\', \'ongoing\')
             LIMIT  1'
        );
        $stmtDateCheck->execute([
            ':event_date' => $inquiry['event_date']
        ]);
        $conflictBooking = $stmtDateCheck->fetch();

        if ($conflictBooking) {
            sendResponse(
                false,
                'A booking already exists on ' .
                date('F j, Y', strtotime($inquiry['event_date'])) .
                '. Please select a different date.'
            );
        }

        // ----------------------------------------------------------
        // STEP 3: CALCULATE AMOUNTS
        // Total = package price
        // Down payment = 30% of total
        // Balance = remaining amount
        // ----------------------------------------------------------
        $totalAmount  = (float)$inquiry['package_price'];
        $downPayment  = round($totalAmount * 0.30, 2);
        $balance      = round($totalAmount - $downPayment, 2);

        // ----------------------------------------------------------
        // STEP 4: BEGIN TRANSACTION
        // All DB operations must succeed together
        // ----------------------------------------------------------
        $pdo->beginTransaction();

        // ----------------------------------------------------------
        // STEP 5: CREATE BOOKING RECORD
        // ----------------------------------------------------------
        $stmtBook = $pdo->prepare(
            'INSERT INTO bookings
                (inquiry_id,
                 customer_id,
                 package_id,
                 event_date,
                 event_type,
                 number_of_guests,
                 venue,
                 total_amount,
                 down_payment,
                 balance,
                 booking_status,
                 notes)
             VALUES
                (:inquiry_id,
                 :customer_id,
                 :package_id,
                 :event_date,
                 :event_type,
                 :number_of_guests,
                 :venue,
                 :total_amount,
                 :down_payment,
                 :balance,
                 \'confirmed\',
                 :notes)'
        );

        $stmtBook->execute([
            ':inquiry_id'       => $inquiryId,
            ':customer_id'      => $inquiry['customer_id'],
            ':package_id'       => $inquiry['package_id'],
            ':event_date'       => $inquiry['event_date'],
            ':event_type'       => $inquiry['event_type'],
            ':number_of_guests' => $inquiry['number_of_guests'],
            ':venue'            => $inquiry['venue'],
            ':total_amount'     => $totalAmount,
            ':down_payment'     => $downPayment,
            ':balance'          => $balance,
            ':notes'            => $inquiry['special_requests']
        ]);

        $bookingId = (int)$pdo->lastInsertId();

        // ----------------------------------------------------------
        // STEP 6: UPDATE INQUIRY STATUS TO APPROVED
        // ----------------------------------------------------------
        $stmtUpdateInq = $pdo->prepare(
            'UPDATE inquiries
             SET    status     = \'approved\',
                    updated_at = NOW()
             WHERE  inquiry_id = :inquiry_id'
        );
        $stmtUpdateInq->execute([':inquiry_id' => $inquiryId]);

        // ----------------------------------------------------------
        // STEP 7: MARK DATE AS BOOKED IN CALENDAR
        // Uses INSERT ... ON DUPLICATE KEY UPDATE to handle
        // existing calendar entries
        // ----------------------------------------------------------
        $stmtCal = $pdo->prepare(
            'INSERT INTO calendar_availability
                (event_date, booking_id, status, notes)
             VALUES
                (:event_date, :booking_id, \'booked\', :notes)
             ON DUPLICATE KEY UPDATE
                booking_id = VALUES(booking_id),
                status     = \'booked\',
                notes      = VALUES(notes)'
        );
        $stmtCal->execute([
            ':event_date' => $inquiry['event_date'],
            ':booking_id' => $bookingId,
            ':notes'      => $inquiry['event_type'] .
                             ' — ' .
                             $inquiry['number_of_guests'] .
                             ' pax'
        ]);

        // ----------------------------------------------------------
        // STEP 8: CREATE INITIAL SALES TRANSACTION
        // Records down payment as first transaction
        // ----------------------------------------------------------
        $stmtSales = $pdo->prepare(
            'INSERT INTO sales_transactions
                (booking_id,
                 customer_id,
                 amount_paid,
                 payment_type,
                 payment_date,
                 notes)
             VALUES
                (:booking_id,
                 :customer_id,
                 :amount_paid,
                 \'down_payment\',
                 CURDATE(),
                 :notes)'
        );
        $stmtSales->execute([
            ':booking_id'  => $bookingId,
            ':customer_id' => $inquiry['customer_id'],
            ':amount_paid' => $downPayment,
            ':notes'       => 'Down payment upon booking approval — ' .
                              $inquiry['package_name']
        ]);

        // ----------------------------------------------------------
        // STEP 9: COMMIT TRANSACTION
        // ----------------------------------------------------------
        $pdo->commit();

        sendResponse(true, 'Inquiry approved and booking created!', [
            'booking_id'   => $bookingId,
            'total_amount' => $totalAmount,
            'down_payment' => $downPayment,
            'balance'      => $balance,
            'event_date'   => $inquiry['event_date']
        ]);

    } catch (PDOException $e) {
        // Rollback all changes if any step fails
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        error_log('Approve Booking DB Error: ' . $e->getMessage());
        sendResponse(
            false,
            'Failed to approve booking. Please try again.'
        );
    }
}

// ============================================================
// UPDATE BOOKING STATUS
// Handles complete and cancel actions
// ============================================================
function updateBookingStatus($bookingId, $newStatus) {

    if ($bookingId < 1) {
        sendResponse(false, 'Invalid booking ID.');
    }

    $validStatuses = ['completed', 'cancelled'];
    if (!in_array($newStatus, $validStatuses)) {
        sendResponse(false, 'Invalid status.');
    }

    try {
        $pdo = getDBConnection();

        // ----------------------------------------------------------
        // FETCH BOOKING TO VERIFY IT EXISTS
        // ----------------------------------------------------------
        $stmtFetch = $pdo->prepare(
            'SELECT booking_id,
                    booking_status,
                    event_date
             FROM   bookings
             WHERE  booking_id = :booking_id
             LIMIT  1'
        );
        $stmtFetch->execute([':booking_id' => $bookingId]);
        $booking = $stmtFetch->fetch();

        if (!$booking) {
            sendResponse(false, 'Booking not found.');
        }

        // Prevent redundant updates
        if ($booking['booking_status'] === $newStatus) {
            sendResponse(
                false,
                'Booking is already ' . $newStatus . '.'
            );
        }

        if ($booking['booking_status'] === 'cancelled') {
            sendResponse(
                false,
                'Cannot update a cancelled booking.'
            );
        }

        // ----------------------------------------------------------
        // BEGIN TRANSACTION
        // ----------------------------------------------------------
        $pdo->beginTransaction();

        // ----------------------------------------------------------
        // UPDATE BOOKING STATUS
        // ----------------------------------------------------------
        $stmtUpdate = $pdo->prepare(
            'UPDATE bookings
             SET    booking_status = :status,
                    updated_at     = NOW()
             WHERE  booking_id     = :booking_id'
        );
        $stmtUpdate->execute([
            ':status'     => $newStatus,
            ':booking_id' => $bookingId
        ]);

        // ----------------------------------------------------------
        // UPDATE CALENDAR AVAILABILITY
        // Free up the date if cancelled
        // ----------------------------------------------------------
        if ($newStatus === 'cancelled') {
            $stmtCal = $pdo->prepare(
                'UPDATE calendar_availability
                 SET    status = \'available\',
                        booking_id = NULL
                 WHERE  booking_id = :booking_id'
            );
            $stmtCal->execute([':booking_id' => $bookingId]);
        }

        // ----------------------------------------------------------
        // IF COMPLETED — RECORD BALANCE PAYMENT
        // Assumes full payment made on completion
        // ----------------------------------------------------------
        if ($newStatus === 'completed') {

            // Fetch balance amount
            $stmtBalance = $pdo->prepare(
                'SELECT customer_id, balance
                 FROM   bookings
                 WHERE  booking_id = :booking_id'
            );
            $stmtBalance->execute([':booking_id' => $bookingId]);
            $bookingDetails = $stmtBalance->fetch();

            if (
                $bookingDetails &&
                (float)$bookingDetails['balance'] > 0
            ) {
                $stmtSales = $pdo->prepare(
                    'INSERT INTO sales_transactions
                        (booking_id,
                         customer_id,
                         amount_paid,
                         payment_type,
                         payment_date,
                         notes)
                     VALUES
                        (:booking_id,
                         :customer_id,
                         :amount_paid,
                         \'balance\',
                         CURDATE(),
                         \'Balance payment upon event completion\')'
                );
                $stmtSales->execute([
                    ':booking_id'  => $bookingId,
                    ':customer_id' => $bookingDetails['customer_id'],
                    ':amount_paid' => (float)$bookingDetails['balance']
                ]);

                // Zero out balance
                $stmtZeroBalance = $pdo->prepare(
                    'UPDATE bookings
                     SET    balance    = 0.00,
                            updated_at = NOW()
                     WHERE  booking_id = :booking_id'
                );
                $stmtZeroBalance->execute([
                    ':booking_id' => $bookingId
                ]);
            }
        }

        // ----------------------------------------------------------
        // COMMIT TRANSACTION
        // ----------------------------------------------------------
        $pdo->commit();

        $message = $newStatus === 'completed'
            ? 'Booking marked as completed!'
            : 'Booking has been cancelled.';

        sendResponse(true, $message, [
            'booking_id' => $bookingId,
            'new_status' => $newStatus
        ]);

    } catch (PDOException $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        error_log('Update Booking Status DB Error: ' . $e->getMessage());
        sendResponse(
            false,
            'Failed to update booking status. Please try again.'
        );
    }
}
?>