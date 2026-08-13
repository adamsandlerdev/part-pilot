import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getTenantContext } from "@/lib/tenant";
import { orderStatusSchema } from "@/lib/validations/order";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { tenantId, userId } = await getTenantContext();
    const { id } = await params;
    const body = await req.json();
    const { action } = orderStatusSchema.parse(body);

    const result = await prisma.$transaction(async (tx) => {
      const order = await tx.salesOrder.findFirst({
        where: { id, tenantId },
        include: { items: { include: { part: true } } },
      });

      if (!order) throw new Error("Order not found");

      if (action === "confirm") {
        if (order.status !== "DRAFT") throw new Error("Only DRAFT orders can be confirmed");

        // Validate stock for all items
        for (const item of order.items) {
          if (item.part.stockQty < item.qty) {
            throw new Error(
              `Insufficient stock for ${item.part.name}: available ${item.part.stockQty}, required ${item.qty}`
            );
          }
        }

        // Deduct stock atomically
        for (const item of order.items) {
          const qtyBefore = item.part.stockQty;
          const qtyAfter = qtyBefore - item.qty;

          await tx.part.update({
            where: { id: item.partId },
            data: { stockQty: qtyAfter },
          });

          await tx.stockMovement.create({
            data: {
              tenantId,
              partId: item.partId,
              userId,
              type: "SALE",
              qty: item.qty,
              qtyBefore,
              qtyAfter,
              referenceType: "SalesOrder",
              referenceId: id,
              note: `Sales Order ${order.orderNumber}`,
            },
          });
        }

        const updated = await tx.salesOrder.update({
          where: { id },
          data: { status: "CONFIRMED", confirmedAt: new Date() },
        });

        // Add customer activity if customer attached
        if (order.customerId) {
          await tx.customerActivity.create({
            data: {
              tenantId,
              customerId: order.customerId,
              userId,
              type: "SALE",
              subject: `Order ${order.orderNumber} confirmed`,
              body: `Sales order confirmed. Total: ${order.total}`,
            },
          });
        }

        await tx.auditLog.create({
          data: {
            tenantId,
            userId,
            action: "CONFIRM_ORDER",
            entityType: "SalesOrder",
            entityId: id,
            before: { status: "DRAFT" },
            after: { status: "CONFIRMED" },
          },
        });

        return updated;
      }

      if (action === "complete") {
        if (order.status !== "CONFIRMED") throw new Error("Only CONFIRMED orders can be completed");

        const updated = await tx.salesOrder.update({
          where: { id },
          data: { status: "COMPLETED", completedAt: new Date() },
        });

        await tx.auditLog.create({
          data: {
            tenantId,
            userId,
            action: "COMPLETE_ORDER",
            entityType: "SalesOrder",
            entityId: id,
            before: { status: "CONFIRMED" },
            after: { status: "COMPLETED" },
          },
        });

        return updated;
      }

      if (action === "cancel") {
        if (order.status === "COMPLETED" || order.status === "CANCELLED") {
          throw new Error("Cannot cancel a completed or already cancelled order");
        }

        // Restore stock if order was confirmed
        if (order.status === "CONFIRMED") {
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
                type: "SALE_CANCEL",
                qty: item.qty,
                qtyBefore,
                qtyAfter,
                referenceType: "SalesOrder",
                referenceId: id,
                note: `Cancelled order ${order.orderNumber}`,
              },
            });
          }
        }

        const updated = await tx.salesOrder.update({
          where: { id },
          data: { status: "CANCELLED", cancelledAt: new Date() },
        });

        await tx.auditLog.create({
          data: {
            tenantId,
            userId,
            action: "CANCEL_ORDER",
            entityType: "SalesOrder",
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
