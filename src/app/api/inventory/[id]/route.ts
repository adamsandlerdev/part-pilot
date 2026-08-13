import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getTenantContext } from "@/lib/tenant";
import { partSchema } from "@/lib/validations/part";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { tenantId } = await getTenantContext();
    const { id } = await params;

    const part = await prisma.part.findFirst({
      where: { id, tenantId },
      include: {
        supplier: { select: { id: true, name: true } },
        stockMovements: {
          orderBy: { createdAt: "desc" },
          take: 50,
          include: { user: { select: { name: true } } },
        },
      },
    });

    if (!part) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json(part);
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
    const data = partSchema.parse(body);

    const existing = await prisma.part.findFirst({ where: { id, tenantId } });
    if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const skuConflict = await prisma.part.findFirst({
      where: { tenantId, sku: data.sku, NOT: { id } },
    });
    if (skuConflict) return NextResponse.json({ error: "SKU already exists" }, { status: 409 });

    const updated = await prisma.$transaction(async (tx) => {
      const part = await tx.part.update({
        where: { id },
        data: {
          sku: data.sku,
          name: data.name,
          description: data.description,
          category: data.category,
          brand: data.brand,
          unit: data.unit,
          costPrice: data.costPrice,
          sellingPrice: data.sellingPrice,
          reorderLevel: data.reorderLevel,
          location: data.location,
          supplierId: data.supplierId || null,
          compatibleVehicles: data.compatibleVehicles,
          isActive: data.isActive,
        },
      });

      await tx.auditLog.create({
        data: {
          tenantId,
          userId,
          action: "UPDATE_PART",
          entityType: "Part",
          entityId: id,
          before: existing as object,
          after: part as object,
        },
      });

      return part;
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

    const existing = await prisma.part.findFirst({ where: { id, tenantId } });
    if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

    await prisma.$transaction(async (tx) => {
      await tx.part.update({ where: { id }, data: { isActive: false } });
      await tx.auditLog.create({
        data: {
          tenantId,
          userId,
          action: "ARCHIVE_PART",
          entityType: "Part",
          entityId: id,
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
