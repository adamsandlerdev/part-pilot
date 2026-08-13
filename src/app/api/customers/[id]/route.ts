import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getTenantContext } from "@/lib/tenant";
import { customerSchema } from "@/lib/validations/customer";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { tenantId } = await getTenantContext();
    const { id } = await params;

    const customer = await prisma.customer.findFirst({
      where: { id, tenantId },
      include: {
        vehicles: { orderBy: { year: "desc" } },
        activity: {
          orderBy: { createdAt: "desc" },
          include: { user: { select: { name: true } } },
        },
        salesOrders: {
          orderBy: { createdAt: "desc" },
          take: 10,
          select: { id: true, orderNumber: true, status: true, total: true, createdAt: true },
        },
      },
    });

    if (!customer) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json(customer);
  } catch (error) {
    if (error instanceof Error && error.message === "Unauthorized") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { tenantId, userId } = await getTenantContext();
    const { id } = await params;
    const body = await req.json();
    const data = customerSchema.parse(body);

    const existing = await prisma.customer.findFirst({ where: { id, tenantId } });
    if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const updated = await prisma.$transaction(async (tx) => {
      const customer = await tx.customer.update({
        where: { id },
        data: { ...data, email: data.email || null },
      });

      await tx.auditLog.create({
        data: {
          tenantId,
          userId,
          action: "UPDATE_CUSTOMER",
          entityType: "Customer",
          entityId: id,
          before: existing as object,
          after: customer as object,
        },
      });

      return customer;
    });

    return NextResponse.json(updated);
  } catch (error) {
    if (error instanceof Error && error.message === "Unauthorized") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: "Validation failed", details: String(error) }, { status: 400 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { tenantId, userId } = await getTenantContext();
    const { id } = await params;

    const existing = await prisma.customer.findFirst({ where: { id, tenantId } });
    if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

    await prisma.$transaction(async (tx) => {
      await tx.customer.delete({ where: { id } });
      await tx.auditLog.create({
        data: {
          tenantId,
          userId,
          action: "DELETE_CUSTOMER",
          entityType: "Customer",
          entityId: id,
          before: existing as object,
        },
      });
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    if (error instanceof Error && error.message === "Unauthorized") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
