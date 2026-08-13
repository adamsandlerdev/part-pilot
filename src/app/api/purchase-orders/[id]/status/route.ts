import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getTenantContext } from "@/lib/tenant";
import { poStatusSchema } from "@/lib/validations/purchase-order";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { tenantId, userId } = await getTenantContext();
    const { id } = await params;
    const body = await req.json();
    const { action } = poStatusSchema.parse(body);

    const result = await prisma.$transaction(async (tx) => {
      const order = await tx.purchaseOrder.findFirst({
        where: { id, tenantId },
        include: { items: { include: { part: true } } },
      });

      if (!order) throw new Error("Purchase order not found");

      if (action === "order") {
        if (order.status !== "DRAFT") throw new Error("Only DRAFT purchase orders can be marked as ordered");

        const updated = await tx.purchaseOrder.update({
          where: { id },
          data: { status: "ORDERED", orderedAt: new Date() },
        });

        await tx.auditLog.create({
          data: {
            tenantId,
            userId,
            action: "MARK_PO_ORDERED",
            entityType: "PurchaseOrder",
            entityId: id,
            before: { status: "DRAFT" },
            after: { status: "ORDERED" },
          },
        });

        return updated;
      }

      if (action === "receive") {
        if (order.status !== "ORDERED") throw new Error("Only ORDERED purchase orders can be received");

        // Increase stock atomically for each item
        for (const item of order.items) {
          const part = await tx.part.findUnique({ where: { id: item.partId } });
          if (!part) continue;
          const qtyBefore = part.stockQty;
          const qtyAfter = qtyBefore + item.qty;

          await tx.part.update({
            where: { id: item.partId },
            data: { stockQty: qtyAfter },
          });

          await tx.stockMovement.create({
            data: {
              tenantId,
              partId: item.partId,
              userId,
              type: "PURCHASE",
              qty: item.qty,
              qtyBefore,
              qtyAfter,
              referenceType: "PurchaseOrder",
              referenceId: id,
              note: `Purchase Order ${order.orderNumber} received`,
            },
          });
        }

        const updated = await tx.purchaseOrder.update({
          where: { id },
          data: { status: "RECEIVED", receivedAt: new Date() },
        });

        await tx.auditLog.create({
          data: {
            tenantId,
            userId,
            action: "RECEIVE_PO",
            entityType: "PurchaseOrder",
            entityId: id,
            before: { status: "ORDERED" },
            after: { status: "RECEIVED" },
          },
        });

        return updated;
      }

      if (action === "cancel") {
        if (order.status === "RECEIVED" || order.status === "CANCELLED") {
          throw new Error("Cannot cancel a received or already cancelled purchase order");
        }

        const updated = await tx.purchaseOrder.update({
          where: { id },
          data: { status: "CANCELLED", cancelledAt: new Date() },
        });

        await tx.auditLog.create({
          data: {
            tenantId,
            userId,
            action: "CANCEL_PO",
            entityType: "PurchaseOrder",
            entityId: id,
            before: { status: order.status },
            after: { status: "CANCELLED" },
          },
        });

        return updated;
      }

      throw new Error("Invalid action");
    });

    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof Error && error.message === "Unauthorized") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (error instanceof Error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
