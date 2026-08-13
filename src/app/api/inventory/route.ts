import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getTenantContext } from "@/lib/tenant";
import { partSchema } from "@/lib/validations/part";

export async function GET(req: NextRequest) {
  try {
    const { tenantId } = await getTenantContext();
    const { searchParams } = new URL(req.url);
    const search = searchParams.get("search") || "";
    const category = searchParams.get("category") || "";
    const lowStock = searchParams.get("lowStock") === "true";
    const page = parseInt(searchParams.get("page") || "1");
    const pageSize = parseInt(searchParams.get("pageSize") || "20");
    const supplierId = searchParams.get("supplierId") || "";

    const where = {
      tenantId,
      ...(search && {
        OR: [
          { name: { contains: search, mode: "insensitive" as const } },
          { sku: { contains: search, mode: "insensitive" as const } },
          { brand: { contains: search, mode: "insensitive" as const } },
        ],
      }),
      ...(category && { category }),
      ...(supplierId && { supplierId }),
    };

    const [parts, total] = await Promise.all([
      prisma.part.findMany({
        where,
        include: { supplier: { select: { id: true, name: true } } },
        orderBy: { name: "asc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.part.count({ where }),
    ]);

    const result = lowStock ? parts.filter((p) => p.stockQty <= p.reorderLevel) : parts;

    return NextResponse.json({ parts: result, total, page, pageSize });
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
    const data = partSchema.parse(body);

    const existing = await prisma.part.findUnique({
      where: { tenantId_sku: { tenantId, sku: data.sku } },
    });
    if (existing) {
      return NextResponse.json({ error: "SKU already exists" }, { status: 409 });
    }

    const part = await prisma.$transaction(async (tx) => {
      const created = await tx.part.create({
        data: {
          tenantId,
          createdById: userId,
          sku: data.sku,
          name: data.name,
          description: data.description,
          category: data.category,
          brand: data.brand,
          unit: data.unit,
          costPrice: data.costPrice,
          sellingPrice: data.sellingPrice,
          stockQty: data.stockQty,
          reorderLevel: data.reorderLevel,
          location: data.location,
          supplierId: data.supplierId || null,
          compatibleVehicles: data.compatibleVehicles,
          isActive: data.isActive,
        },
      });

      if (data.stockQty > 0) {
        await tx.stockMovement.create({
          data: {
            tenantId,
            partId: created.id,
            userId,
            type: "ADJUSTMENT_IN",
            qty: data.stockQty,
            qtyBefore: 0,
            qtyAfter: data.stockQty,
            note: "Initial stock",
          },
        });
      }

      await tx.auditLog.create({
        data: {
          tenantId,
          userId,
          action: "CREATE_PART",
          entityType: "Part",
          entityId: created.id,
          after: created as object,
        },
      });

      return created;
    });

    return NextResponse.json(part, { status: 201 });
  } catch (error) {
    if (error instanceof Error && error.message === "Unauthorized") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: "Validation failed", details: String(error) }, { status: 400 });
  }
}
