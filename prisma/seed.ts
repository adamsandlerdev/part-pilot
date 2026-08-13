import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";
import "dotenv/config";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log("🌱 Seeding database...");

  // Clean existing data
  await prisma.auditLog.deleteMany();
  await prisma.stockMovement.deleteMany();
  await prisma.salesOrderItem.deleteMany();
  await prisma.salesOrder.deleteMany();
  await prisma.purchaseOrderItem.deleteMany();
  await prisma.purchaseOrder.deleteMany();
  await prisma.customerActivity.deleteMany();
  await prisma.vehicle.deleteMany();
  await prisma.customer.deleteMany();
  await prisma.part.deleteMany();
  await prisma.supplier.deleteMany();
  await prisma.invitation.deleteMany();
  await prisma.user.deleteMany();
  await prisma.tenant.deleteMany();

  // Create tenant
  const tenant = await prisma.tenant.create({
    data: { name: "AutoParts Pro", slug: "autoparts-pro-demo" },
  });
  console.log("✓ Tenant created");

  // Create users
  const hash = (pw: string) => bcrypt.hash(pw, 12);
  const [owner, admin, staff] = await Promise.all([
    prisma.user.create({
      data: {
        tenantId: tenant.id,
        email: "owner@autopartspro.com",
        name: "James Owner",
        hashedPassword: await hash("password123"),
        role: "OWNER",
      },
    }),
    prisma.user.create({
      data: {
        tenantId: tenant.id,
        email: "admin@autopartspro.com",
        name: "Sarah Admin",
        hashedPassword: await hash("password123"),
        role: "ADMIN",
      },
    }),
    prisma.user.create({
      data: {
        tenantId: tenant.id,
        email: "staff@autopartspro.com",
        name: "Mike Staff",
        hashedPassword: await hash("password123"),
        role: "STAFF",
      },
    }),
  ]);
  console.log("✓ Users created (owner/admin/staff — password: password123)");

  // Create suppliers
  const [supplier1, supplier2, supplier3] = await Promise.all([
    prisma.supplier.create({
      data: {
        tenantId: tenant.id,
        name: "Euro Car Parts Ltd",
        contactName: "David Clarke",
        email: "orders@eurocarparts.com",
        phone: "0800 123 4567",
        address: "1 Trade Park, Birmingham, B1 1AA",
        notes: "30-day payment terms. Next-day delivery available.",
      },
    }),
    prisma.supplier.create({
      data: {
        tenantId: tenant.id,
        name: "GSF Car Parts",
        contactName: "Emma Thompson",
        email: "trade@gsfcarparts.com",
        phone: "0121 555 9999",
        address: "45 Industrial Way, Leeds, LS1 2AB",
        notes: "Account number: GSF-88421",
      },
    }),
    prisma.supplier.create({
      data: {
        tenantId: tenant.id,
        name: "Halfords Trade",
        contactName: "Paul Richards",
        email: "trade@halfords.com",
        phone: "0800 999 8888",
        address: "Halfords House, Coventry, CV3 1DZ",
      },
    }),
  ]);
  console.log("✓ Suppliers created");

  // Create parts
  const partsData = [
    { sku: "BR-001", name: "Front Brake Pad Set — Bosch", category: "Brakes", brand: "Bosch", costPrice: 18.50, sellingPrice: 34.99, stockQty: 45, reorderLevel: 10, location: "A-01", supplierId: supplier1.id, compatibleVehicles: "Ford Focus 2004-2011, Ford Mondeo 2007-2014" },
    { sku: "BR-002", name: "Rear Brake Disc Pair — Brembo", category: "Brakes", brand: "Brembo", costPrice: 42.00, sellingPrice: 79.99, stockQty: 3, reorderLevel: 5, location: "A-02", supplierId: supplier1.id, compatibleVehicles: "VW Golf Mk5-Mk7, Audi A3 8P/8V" },
    { sku: "BR-003", name: "Brake Caliper Front Left", category: "Brakes", brand: "ATE", costPrice: 55.00, sellingPrice: 99.99, stockQty: 2, reorderLevel: 3, location: "A-03", supplierId: supplier1.id },
    { sku: "FI-001", name: "Oil Filter — Mann W712", category: "Filters", brand: "Mann", costPrice: 3.20, sellingPrice: 6.99, stockQty: 120, reorderLevel: 30, location: "B-01", supplierId: supplier2.id, compatibleVehicles: "VAG Group — 1.4-2.0 TSI/TDI" },
    { sku: "FI-002", name: "Air Filter — K&N High Flow", category: "Filters", brand: "K&N", costPrice: 28.00, sellingPrice: 54.99, stockQty: 15, reorderLevel: 5, location: "B-02", supplierId: supplier2.id },
    { sku: "FI-003", name: "Cabin Pollen Filter", category: "Filters", brand: "Bosch", costPrice: 8.00, sellingPrice: 14.99, stockQty: 2, reorderLevel: 10, location: "B-03", supplierId: supplier2.id },
    { sku: "EL-001", name: "Car Battery 075 — 60Ah", category: "Electrical", brand: "Varta", costPrice: 55.00, sellingPrice: 99.00, stockQty: 8, reorderLevel: 3, location: "C-01", supplierId: supplier3.id },
    { sku: "EL-002", name: "Alternator — 120A Reman", category: "Electrical", brand: "Hella", costPrice: 95.00, sellingPrice: 185.00, stockQty: 4, reorderLevel: 2, location: "C-02", supplierId: supplier3.id },
    { sku: "EL-003", name: "Starter Motor — Reman", category: "Electrical", brand: "Valeo", costPrice: 78.00, sellingPrice: 145.00, stockQty: 3, reorderLevel: 2, location: "C-03", supplierId: supplier3.id },
    { sku: "SU-001", name: "Front Shock Absorber — Monroe", category: "Suspension", brand: "Monroe", costPrice: 38.00, sellingPrice: 69.99, stockQty: 12, reorderLevel: 4, location: "D-01", supplierId: supplier1.id, compatibleVehicles: "Ford Focus MK2, C-Max" },
    { sku: "SU-002", name: "Coilover Kit — KW V1", category: "Suspension", brand: "KW", costPrice: 320.00, sellingPrice: 599.00, stockQty: 1, reorderLevel: 1, location: "D-02", supplierId: supplier1.id },
    { sku: "EN-001", name: "Timing Belt Kit — Gates", category: "Engine", brand: "Gates", costPrice: 45.00, sellingPrice: 84.99, stockQty: 20, reorderLevel: 5, location: "E-01", supplierId: supplier2.id, compatibleVehicles: "VW/Audi/Seat/Skoda 1.9 TDI PD" },
    { sku: "EN-002", name: "Engine Oil 5W-30 LL 5L", category: "Engine", brand: "Castrol Edge", costPrice: 24.00, sellingPrice: 44.99, stockQty: 50, reorderLevel: 15, location: "E-02", supplierId: supplier3.id },
    { sku: "EX-001", name: "Sports Exhaust Backbox", category: "Exhaust", brand: "Milltek", costPrice: 185.00, sellingPrice: 349.00, stockQty: 2, reorderLevel: 1, location: "F-01", supplierId: supplier2.id },
    { sku: "ST-001", name: "Power Steering Pump", category: "Steering", brand: "LuK", costPrice: 88.00, sellingPrice: 169.00, stockQty: 4, reorderLevel: 2, location: "G-01", supplierId: supplier1.id },
  ];

  const parts = await Promise.all(
    partsData.map((p) =>
      prisma.part.create({
        data: { tenantId: tenant.id, createdById: owner.id, unit: "each", description: null, ...p },
      })
    )
  );
  console.log("✓ Parts created");

  // Create customers
  const customers = await Promise.all([
    prisma.customer.create({
      data: {
        tenantId: tenant.id,
        name: "John Mitchell",
        email: "john.mitchell@gmail.com",
        phone: "07700 900001",
        address: "12 Oak Street, Manchester, M1 1AA",
        status: "CUSTOMER",
        vehicles: {
          create: [
            { tenantId: tenant.id, make: "Ford", model: "Focus", year: 2015, registration: "MN15 ABC", mileage: 62000 },
            { tenantId: tenant.id, make: "Ford", model: "Fiesta", year: 2019, registration: "RX19 XYZ", mileage: 28000 },
          ],
        },
      },
      include: { vehicles: true },
    }),
    prisma.customer.create({
      data: {
        tenantId: tenant.id,
        name: "Sarah Williams",
        email: "sarah.w@hotmail.co.uk",
        phone: "07800 900002",
        address: "45 Birch Lane, Liverpool, L1 2BB",
        status: "CUSTOMER",
        vehicles: {
          create: [
            { tenantId: tenant.id, make: "VW", model: "Golf", year: 2018, registration: "YK18 DEF", vin: "WVWZZZ1JZXW123456", mileage: 41000 },
          ],
        },
      },
      include: { vehicles: true },
    }),
    prisma.customer.create({
      data: {
        tenantId: tenant.id,
        name: "Robert Chen",
        email: "robert.chen@techco.com",
        phone: "07900 900003",
        address: "78 Pine Road, London, SW1 3CC",
        status: "CUSTOMER",
        vehicles: {
          create: [
            { tenantId: tenant.id, make: "Audi", model: "A3", year: 2020, registration: "LK20 GHI", mileage: 18500 },
          ],
        },
      },
      include: { vehicles: true },
    }),
    prisma.customer.create({
      data: {
        tenantId: tenant.id,
        name: "Amanda Price",
        email: "amanda.price@yahoo.com",
        phone: "07600 900004",
        status: "LEAD",
        vehicles: { create: [] },
      },
      include: { vehicles: true },
    }),
    prisma.customer.create({
      data: {
        tenantId: tenant.id,
        name: "David Thompson",
        phone: "07500 900005",
        address: "22 Elm Court, Sheffield, S1 4DD",
        status: "INACTIVE",
        vehicles: {
          create: [{ tenantId: tenant.id, make: "BMW", model: "3 Series", year: 2012, registration: "BD12 JKL", mileage: 95000 }],
        },
      },
      include: { vehicles: true },
    }),
  ]);
  console.log("✓ Customers created");

  // Add customer activities
  await prisma.customerActivity.createMany({
    data: [
      { tenantId: tenant.id, customerId: customers[0].id, userId: staff.id, type: "CALL", subject: "Brake check enquiry", body: "Customer called about front brakes squeaking. Booked in for inspection next week." },
      { tenantId: tenant.id, customerId: customers[0].id, userId: admin.id, type: "NOTE", body: "Long-standing customer. Always pays on time. Prefers genuine or Bosch parts." },
      { tenantId: tenant.id, customerId: customers[1].id, userId: staff.id, type: "CALL", subject: "Timing belt service", body: "Asked about timing belt replacement at 60k miles. Quoted £250 fitted." },
      { tenantId: tenant.id, customerId: customers[2].id, userId: owner.id, type: "NOTE", body: "Fleet customer — 5 company vehicles. Potential for regular business." },
      { tenantId: tenant.id, customerId: customers[3].id, userId: staff.id, type: "CALL", subject: "Initial enquiry", body: "New lead — interested in oil service. Wants to compare prices. Follow up next month." },
    ],
  });
  console.log("✓ Customer activities created");

  // Helper: generate order number
  function orderNum(prefix: string, n: number) {
    return `${prefix}-2601-${String(n).padStart(4, "0")}`;
  }

  const brakePads = parts.find((p) => p.sku === "BR-001")!;
  const oilFilter = parts.find((p) => p.sku === "FI-001")!;
  const engineOil = parts.find((p) => p.sku === "EN-002")!;
  const airFilter = parts.find((p) => p.sku === "FI-002")!;
  const shockAbs = parts.find((p) => p.sku === "SU-001")!;
  const timingKit = parts.find((p) => p.sku === "EN-001")!;

  // COMPLETED order
  const completedOrder = await prisma.salesOrder.create({
    data: {
      tenantId: tenant.id,
      userId: staff.id,
      customerId: customers[0].id,
      orderNumber: orderNum("SO", 1),
      status: "COMPLETED",
      discount: 0,
      subtotal: 34.99 + 6.99,
      tax: (34.99 + 6.99) * 0.2,
      total: (34.99 + 6.99) * 1.2,
      confirmedAt: new Date("2026-07-15"),
      completedAt: new Date("2026-07-16"),
      items: {
        create: [
          { partId: brakePads.id, qty: 1, unitPrice: 34.99, discount: 0, lineTotal: 34.99 },
          { partId: oilFilter.id, qty: 1, unitPrice: 6.99, discount: 0, lineTotal: 6.99 },
        ],
      },
    },
  });

  // Stock movements for completed order (already deducted)
  await prisma.part.update({ where: { id: brakePads.id }, data: { stockQty: { decrement: 1 } } });
  await prisma.part.update({ where: { id: oilFilter.id }, data: { stockQty: { decrement: 1 } } });
  await prisma.stockMovement.createMany({
    data: [
      { tenantId: tenant.id, partId: brakePads.id, userId: staff.id, type: "SALE", qty: 1, qtyBefore: 46, qtyAfter: 45, referenceType: "SalesOrder", referenceId: completedOrder.id, note: `Sales Order ${completedOrder.orderNumber}` },
      { tenantId: tenant.id, partId: oilFilter.id, userId: staff.id, type: "SALE", qty: 1, qtyBefore: 121, qtyAfter: 120, referenceType: "SalesOrder", referenceId: completedOrder.id, note: `Sales Order ${completedOrder.orderNumber}` },
    ],
  });

  // CONFIRMED order
  const confirmedOrder = await prisma.salesOrder.create({
    data: {
      tenantId: tenant.id,
      userId: staff.id,
      customerId: customers[1].id,
      vehicleId: customers[1].vehicles[0]?.id,
      orderNumber: orderNum("SO", 2),
      status: "CONFIRMED",
      discount: 10,
      subtotal: 84.99 + 14.99,
      tax: ((84.99 + 14.99) * 0.9) * 0.2,
      total: (84.99 + 14.99) * 0.9 * 1.2,
      confirmedAt: new Date("2026-08-01"),
      items: {
        create: [
          { partId: timingKit.id, qty: 1, unitPrice: 84.99, discount: 0, lineTotal: 84.99 },
          { partId: airFilter.id, qty: 1, unitPrice: 54.99, discount: 0, lineTotal: 54.99 },
        ],
      },
    },
  });

  await prisma.part.update({ where: { id: timingKit.id }, data: { stockQty: { decrement: 1 } } });
  await prisma.part.update({ where: { id: airFilter.id }, data: { stockQty: { decrement: 1 } } });
  await prisma.stockMovement.createMany({
    data: [
      { tenantId: tenant.id, partId: timingKit.id, userId: staff.id, type: "SALE", qty: 1, qtyBefore: 21, qtyAfter: 20, referenceType: "SalesOrder", referenceId: confirmedOrder.id, note: `Sales Order ${confirmedOrder.orderNumber}` },
      { tenantId: tenant.id, partId: airFilter.id, userId: staff.id, type: "SALE", qty: 1, qtyBefore: 16, qtyAfter: 15, referenceType: "SalesOrder", referenceId: confirmedOrder.id, note: `Sales Order ${confirmedOrder.orderNumber}` },
    ],
  });

  // DRAFT order
  await prisma.salesOrder.create({
    data: {
      tenantId: tenant.id,
      userId: staff.id,
      customerId: customers[2].id,
      orderNumber: orderNum("SO", 3),
      status: "DRAFT",
      discount: 0,
      subtotal: 69.99,
      tax: 69.99 * 0.2,
      total: 69.99 * 1.2,
      items: {
        create: [
          { partId: shockAbs.id, qty: 1, unitPrice: 69.99, discount: 0, lineTotal: 69.99 },
        ],
      },
    },
  });

  // CANCELLED order
  await prisma.salesOrder.create({
    data: {
      tenantId: tenant.id,
      userId: staff.id,
      orderNumber: orderNum("SO", 4),
      status: "CANCELLED",
      discount: 0,
      subtotal: 99.99,
      tax: 99.99 * 0.2,
      total: 99.99 * 1.2,
      cancelledAt: new Date("2026-07-20"),
      items: {
        create: [
          { partId: parts.find((p) => p.sku === "EL-001")!.id, qty: 1, unitPrice: 99.99, discount: 0, lineTotal: 99.99 },
        ],
      },
    },
  });

  console.log("✓ Sales orders created");

  // Purchase Orders
  const battery = parts.find((p) => p.sku === "EL-001")!;
  const cabinFilter = parts.find((p) => p.sku === "FI-003")!;

  // RECEIVED PO (already increased stock)
  const receivedPO = await prisma.purchaseOrder.create({
    data: {
      tenantId: tenant.id,
      userId: owner.id,
      supplierId: supplier3.id,
      orderNumber: orderNum("PO", 1),
      status: "RECEIVED",
      subtotal: 55 * 5,
      tax: 0,
      total: 55 * 5,
      orderedAt: new Date("2026-07-10"),
      receivedAt: new Date("2026-07-13"),
      items: {
        create: [
          { partId: battery.id, qty: 5, unitCost: 55, lineTotal: 275 },
        ],
      },
    },
  });
  // Already included in stockQty seeded above

  // ORDERED PO
  await prisma.purchaseOrder.create({
    data: {
      tenantId: tenant.id,
      userId: admin.id,
      supplierId: supplier2.id,
      orderNumber: orderNum("PO", 2),
      status: "ORDERED",
      subtotal: 8 * 20,
      tax: 0,
      total: 8 * 20,
      orderedAt: new Date("2026-08-10"),
      items: {
        create: [
          { partId: cabinFilter.id, qty: 20, unitCost: 8, lineTotal: 160 },
        ],
      },
    },
  });

  // DRAFT PO
  await prisma.purchaseOrder.create({
    data: {
      tenantId: tenant.id,
      userId: staff.id,
      supplierId: supplier1.id,
      orderNumber: orderNum("PO", 3),
      status: "DRAFT",
      subtotal: 42 * 10,
      tax: 0,
      total: 42 * 10,
      items: {
        create: [
          { partId: parts.find((p) => p.sku === "BR-002")!.id, qty: 10, unitCost: 42, lineTotal: 420 },
        ],
      },
    },
  });

  console.log("✓ Purchase orders created");

  // Audit logs
  await prisma.auditLog.createMany({
    data: [
      { tenantId: tenant.id, userId: owner.id, action: "CREATE_PART", entityType: "Part", entityId: brakePads.id },
      { tenantId: tenant.id, userId: owner.id, action: "CREATE_PART", entityType: "Part", entityId: oilFilter.id },
      { tenantId: tenant.id, userId: staff.id, action: "CONFIRM_ORDER", entityType: "SalesOrder", entityId: completedOrder.id },
      { tenantId: tenant.id, userId: staff.id, action: "COMPLETE_ORDER", entityType: "SalesOrder", entityId: completedOrder.id },
      { tenantId: tenant.id, userId: staff.id, action: "CONFIRM_ORDER", entityType: "SalesOrder", entityId: confirmedOrder.id },
      { tenantId: tenant.id, userId: owner.id, action: "RECEIVE_PO", entityType: "PurchaseOrder", entityId: receivedPO.id },
    ],
  });

  console.log("✓ Audit logs created");
  console.log("\n🎉 Seed complete!");
  console.log("──────────────────────────────────────");
  console.log("Login credentials:");
  console.log("  owner@autopartspro.com / password123 (OWNER)");
  console.log("  admin@autopartspro.com / password123 (ADMIN)");
  console.log("  staff@autopartspro.com / password123 (STAFF)");
  console.log("──────────────────────────────────────");
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
