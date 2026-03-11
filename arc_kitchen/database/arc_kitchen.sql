-- ============================================================
-- ARC KITCHEN CATERING MANAGEMENT SYSTEM
-- Database: arc_kitchen
-- ============================================================

CREATE DATABASE IF NOT EXISTS arc_kitchen;
USE arc_kitchen;

-- ============================================================
-- TABLE: admin_accounts
-- Stores admin login credentials
-- ============================================================
CREATE TABLE admin_accounts (
    admin_id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(100) NOT NULL UNIQUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ============================================================
-- TABLE: customers
-- Stores customer contact information
-- ============================================================
CREATE TABLE customers (
    customer_id INT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(100) NOT NULL,
    phone VARCHAR(20) NOT NULL,
    address TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================
-- TABLE: catering_packages
-- Stores available catering packages
-- ============================================================
CREATE TABLE catering_packages (
    package_id INT AUTO_INCREMENT PRIMARY KEY,
    package_name VARCHAR(100) NOT NULL,
    description TEXT,
    price DECIMAL(10,2) NOT NULL,
    min_pax INT NOT NULL DEFAULT 50,
    max_pax INT NOT NULL DEFAULT 200,
    image_path VARCHAR(255) DEFAULT '/assets/images/sample-food-1.jpg',
    is_active TINYINT(1) DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ============================================================
-- TABLE: inquiries
-- Stores customer catering inquiries
-- ============================================================
CREATE TABLE inquiries (
    inquiry_id INT AUTO_INCREMENT PRIMARY KEY,
    customer_id INT NOT NULL,
    package_id INT,
    event_date DATE NOT NULL,
    event_type VARCHAR(100) NOT NULL,
    number_of_guests INT NOT NULL,
    venue VARCHAR(255),
    special_requests TEXT,
    status ENUM('pending', 'reviewed', 'approved', 'rejected') DEFAULT 'pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (customer_id) REFERENCES customers(customer_id) ON DELETE CASCADE,
    FOREIGN KEY (package_id) REFERENCES catering_packages(package_id) ON DELETE SET NULL
);

-- ============================================================
-- TABLE: bookings
-- Stores confirmed catering bookings
-- ============================================================
CREATE TABLE bookings (
    booking_id INT AUTO_INCREMENT PRIMARY KEY,
    inquiry_id INT NOT NULL,
    customer_id INT NOT NULL,
    package_id INT NOT NULL,
    event_date DATE NOT NULL,
    event_type VARCHAR(100) NOT NULL,
    number_of_guests INT NOT NULL,
    venue VARCHAR(255),
    total_amount DECIMAL(10,2) NOT NULL,
    down_payment DECIMAL(10,2) DEFAULT 0.00,
    balance DECIMAL(10,2),
    booking_status ENUM('confirmed', 'ongoing', 'completed', 'cancelled') DEFAULT 'confirmed',
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (inquiry_id) REFERENCES inquiries(inquiry_id) ON DELETE CASCADE,
    FOREIGN KEY (customer_id) REFERENCES customers(customer_id) ON DELETE CASCADE,
    FOREIGN KEY (package_id) REFERENCES catering_packages(package_id) ON DELETE CASCADE
);

-- ============================================================
-- TABLE: calendar_availability
-- Tracks available and blocked dates
-- ============================================================
CREATE TABLE calendar_availability (
    calendar_id INT AUTO_INCREMENT PRIMARY KEY,
    event_date DATE NOT NULL UNIQUE,
    booking_id INT,
    status ENUM('available', 'booked', 'blocked') DEFAULT 'available',
    notes VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (booking_id) REFERENCES bookings(booking_id) ON DELETE SET NULL
);

-- ============================================================
-- TABLE: sales_transactions
-- Tracks active/current sales records
-- ============================================================
CREATE TABLE sales_transactions (
    transaction_id INT AUTO_INCREMENT PRIMARY KEY,
    booking_id INT NOT NULL,
    customer_id INT NOT NULL,
    amount_paid DECIMAL(10,2) NOT NULL,
    payment_type ENUM('down_payment', 'full_payment', 'balance') NOT NULL,
    payment_date DATE NOT NULL,
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (booking_id) REFERENCES bookings(booking_id) ON DELETE CASCADE,
    FOREIGN KEY (customer_id) REFERENCES customers(customer_id) ON DELETE CASCADE
);

-- ============================================================
-- TABLE: archived_sales_records
-- Historical storage for completed sales
-- ============================================================
CREATE TABLE archived_sales_records (
    archive_id INT AUTO_INCREMENT PRIMARY KEY,
    original_transaction_id INT NOT NULL,
    booking_id INT NOT NULL,
    customer_full_name VARCHAR(100) NOT NULL,
    customer_email VARCHAR(100) NOT NULL,
    customer_phone VARCHAR(20) NOT NULL,
    package_name VARCHAR(100) NOT NULL,
    event_date DATE NOT NULL,
    event_type VARCHAR(100) NOT NULL,
    number_of_guests INT NOT NULL,
    venue VARCHAR(255),
    total_amount DECIMAL(10,2) NOT NULL,
    amount_paid DECIMAL(10,2) NOT NULL,
    payment_type ENUM('down_payment', 'full_payment', 'balance') NOT NULL,
    payment_date DATE NOT NULL,
    notes TEXT,
    archived_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================
-- TABLE: archive_metadata
-- Tracks archiving operations
-- ============================================================
CREATE TABLE archive_metadata (
    meta_id INT AUTO_INCREMENT PRIMARY KEY,
    archived_by INT NOT NULL,
    archive_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    records_count INT NOT NULL,
    archive_note TEXT,
    FOREIGN KEY (archived_by) REFERENCES admin_accounts(admin_id) ON DELETE CASCADE
);

-- ============================================================
-- SAMPLE DATA
-- ============================================================

-- Default admin account (password: Admin@123)
INSERT INTO admin_accounts (username, password_hash, full_name, email)
VALUES (
    'admin',
    '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi',
    'ARC Kitchen Admin',
    'admin@arckitchen.com'
);

-- Sample catering packages
INSERT INTO catering_packages (package_name, description, price, min_pax, max_pax, image_path) VALUES
('Classic Package', 'Perfect for intimate gatherings. Includes 5 dishes, waitstaff, and basic setup.', 5000.00, 30, 80, '/assets/images/sample-food-1.jpg'),
('Standard Package', 'Great for medium events. Includes 8 dishes, waitstaff, and full setup.', 10000.00, 80, 150, '/assets/images/sample-food-2.jpg'),
('Premium Package', 'Ideal for large celebrations. Includes 12 dishes, full waitstaff, and premium setup.', 18000.00, 150, 300, '/assets/images/sample-food-3.jpg'),
('Budget Package', 'Affordable option for small groups. Includes 4 dishes and basic service.', 3000.00, 20, 50, '/assets/images/sample-food-1.jpg'),
('Wedding Package', 'Exclusive wedding catering with customizable menu and elegant presentation.', 35000.00, 100, 500, '/assets/images/sample-food-2.jpg'),
('Corporate Package', 'Professional catering for corporate events and meetings.', 8000.00, 50, 200, '/assets/images/sample-food-3.jpg');