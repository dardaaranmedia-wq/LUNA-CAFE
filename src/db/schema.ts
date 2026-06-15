import { pgTable, text, serial, timestamp, boolean, doublePrecision } from 'drizzle-orm/pg-core';

// 1. Users table (synced from Firebase or local logins)
export const dbUsers = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').unique(), // optional Firebase Auth UID
  username: text('username').unique(), // admin/dev login
  password: text('password'), // encrypted/stored admin pwd
  pin: text('pin'), // 4-digit PIN for staff
  name: text('name').notNull(),
  role: text('role').notNull(), // Developer, Manager, Cashier, Waiter, Kitchen Staff, Barista
  isActive: boolean('is_active').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 2. Categories table
export const dbCategories = pgTable('categories', {
  id: text('id').primaryKey(), // Custom ID
  name: text('name').notNull(),
  icon: text('icon').notNull(),
  image: text('image'),
});

// 3. Products table
export const dbProducts = pgTable('products', {
  id: text('id').primaryKey(), // Custom ID
  name: text('name').notNull(),
  categoryId: text('category_id').references(() => dbCategories.id).notNull(),
  price: doublePrecision('price').notNull(),
  available: boolean('available').default(true).notNull(),
  image: text('image').notNull(),
  isDrink: boolean('is_drink').default(false).notNull(),
  description: text('description'),
  isArchived: boolean('is_archived').default(false).notNull(),
  stationId: text('station_id'),
  createdByAdmin: boolean('created_by_admin').default(false).notNull(),
});

// 4. Tables table
export const dbTables = pgTable('tables', {
  id: text('id').primaryKey(), // Table number e.g. "01"
  tableId: text('table_id').unique().notNull(), // Unique format e.g. "LUNA-T01"
  name: text('name').notNull(),
  qrUrl: text('qr_url').notNull(),
  status: text('status').default('available').notNull(), // available, ordered, dirty
  assignedWaiter: text('assigned_waiter'),
  isEnabled: boolean('is_enabled').default(true).notNull(),
});

// 5. Orders table
export const dbOrders = pgTable('orders', {
  id: text('id').primaryKey(), // Custom order string or uuid
  orderNumber: text('order_number').notNull(), // e.g., "#1001"
  tableId: text('table_id').references(() => dbTables.tableId).notNull(),
  tableName: text('table_name').notNull(),
  status: text('status').notNull(), // Pending, New Order, Served, Paid, Cancelled
  subtotal: doublePrecision('subtotal').notNull(),
  vatRate: doublePrecision('vat_rate').notNull(),
  vatAmount: doublePrecision('vat_amount').notNull(),
  grandTotal: doublePrecision('grand_total').notNull(),
  paymentMethod: text('payment_method'),
  paymentReference: text('payment_reference'),
  discountAmount: doublePrecision('discount_amount').default(0),
  serviceCharge: doublePrecision('service_charge').default(0),
  amountReceived: doublePrecision('amount_received').default(0),
  balanceReturned: doublePrecision('balance_returned').default(0),
  customerType: text('customer_type').default('Dine-In'), // Dine-In, Takeaway, Delivery
  paymentStatus: text('payment_status').default('Unpaid'), // Paid, Unpaid
  receiptNumber: text('receipt_number'),
  createdAt: text('created_at').notNull(), // Somalia offset custom ISO string
  updatedAt: text('updated_at').notNull(),
  waiterName: text('waiter_name'),
  cashierName: text('cashier_name'),
  customerNotes: text('customer_notes'),
  cancelReason: text('cancel_reason'),
});

// 6. Order Items table
export const dbOrderItems = pgTable('order_items', {
  id: serial('id').primaryKey(),
  orderId: text('order_id').references(() => dbOrders.id).notNull(),
  productId: text('product_id').notNull(),
  name: text('name').notNull(),
  price: doublePrecision('price').notNull(),
  quantity: doublePrecision('quantity').notNull(),
  notes: text('notes'),
  isDrink: boolean('is_drink').default(false).notNull(),
  stationId: text('station_id'),
  printedToKitchen: boolean('printed_to_kitchen').default(false).notNull(),
  printedToBar: boolean('printed_to_bar').default(false).notNull(),
});

// 7. Notifications table
export const dbNotifications = pgTable('notifications', {
  id: text('id').primaryKey(),
  type: text('type').notNull(), // KITCHEN, BARISTA, CASHIER, SYSTEM
  title: text('title').notNull(),
  message: text('message').notNull(),
  timestamp: text('timestamp').notNull(),
  read: boolean('read').default(false).notNull(),
});

// 8. System Settings table
export const dbSystemSettings = pgTable('system_settings', {
  id: serial('id').primaryKey(),
  vatPercentage: doublePrecision('vat_percentage').default(5).notNull(),
  restaurantName: text('restaurant_name').default('LUNA CAFÈ').notNull(),
  address: text('address').notNull(),
  phone: text('phone').notNull(),
  email: text('email'),
  welcomeMessage: text('welcome_message'),
  appreciationMessage: text('appreciation_message'),
  serviceChargePercentage: doublePrecision('service_charge_percentage').default(0),
  logoUrl: text('logo_url'),
  printerPaperWidth: text('printer_paper_width').default('80mm').notNull(),
});
