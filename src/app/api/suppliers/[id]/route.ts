import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getTenantContext } from "@/lib/tenant";
import { supplierSchema } from "@/lib/validations/supplier";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { tenantId } = await getTenantContext();
    const { id } = await params;

    const supplier = await prisma.supplier.findFirst({
      where: { id, tenantId },
      include: {
        parts: { where: { isActive: true }, select: { id: true, sku: true, name: true, stockQty: true } },
        purchaseOrders: {
          orderBy: { createdAt: "desc" },
          take: 20,
          select: { id: true, orderNumber: true, status: true, total: true, createdAt: true },
        },
      },
    });

    if (!supplier) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json(supplier);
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
    const data = supplierSchema.parse(body);

    const existing = await prisma.supplier.findFirst({ where: { id, tenantId } });
    if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const updated = await prisma.$transaction(async (tx) => {
      const supplier = await tx.supplier.update({
        where: { id },
        data: { ...data, email: data.email || null },
      });

      await tx.auditLog.create({
        data: {
          tenantId,
          userId,
          action: "UPDATE_SUPPLIER",
          entityType: "Supplier",
          entityId: id,
          before: existing as object,
          after: supplier as object,
        },
      });

      return supplier;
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

    const existing = await prisma.supplier.findFirst({ where: { id, tenantId } });
    if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

    await prisma.$transaction(async (tx) => {
      await tx.supplier.delete({ where: { id } });
      await tx.auditLog.create({
        data: {
          tenantId,
          userId,
          action: "DELETE_SUPPLIER",
          entityType: "Supplier",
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
