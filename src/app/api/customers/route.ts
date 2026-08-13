import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getTenantContext } from "@/lib/tenant";
import { customerSchema } from "@/lib/validations/customer";

export async function GET(req: NextRequest) {
  try {
    const { tenantId } = await getTenantContext();
    const { searchParams } = new URL(req.url);
    const search = searchParams.get("search") || "";
    const status = searchParams.get("status") || "";
    const page = parseInt(searchParams.get("page") || "1");
    const pageSize = parseInt(searchParams.get("pageSize") || "20");

    const where = {
      tenantId,
      ...(search && {
        OR: [
          { name: { contains: search, mode: "insensitive" as const } },
          { email: { contains: search, mode: "insensitive" as const } },
          { phone: { contains: search, mode: "insensitive" as const } },
        ],
      }),
      ...(status && { status: status as "LEAD" | "CUSTOMER" | "INACTIVE" }),
    };

    const [customers, total] = await Promise.all([
      prisma.customer.findMany({
        where,
        include: {
          vehicles: { select: { id: true, make: true, model: true, year: true } },
          _count: { select: { salesOrders: true } },
        },
        orderBy: { name: "asc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.customer.count({ where }),
    ]);

    return NextResponse.json({ customers, total, page, pageSize });
  } catch (error) {
    if (error instanceof Error && error.message === "Unauthorized") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const { tenantId, userId } = await getTenantContext();
    const body = await req.json();
    const data = customerSchema.parse(body);

    const customer = await prisma.$transaction(async (tx) => {
      const created = await tx.customer.create({
        data: { tenantId, ...data, email: data.email || null },
      });

      await tx.auditLog.create({
        data: {
          tenantId,
          userId,
          action: "CREATE_CUSTOMER",
          entityType: "Customer",
          entityId: created.id,
          after: created as object,
        },
      });

      return created;
    });

    return NextResponse.json(customer, { status: 201 });
  } catch (error) {
    if (error instanceof Error && error.message === "Unauthorized") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: "Validation failed", details: String(error) }, { status: 400 });
  }
}
