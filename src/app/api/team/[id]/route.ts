import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminContext } from "@/lib/tenant";
import { updateRoleSchema } from "@/lib/validations/team";

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { tenantId, userId } = await requireAdminContext();
    const { id } = await params;
    const body = await req.json();
    const { role } = updateRoleSchema.parse(body);

    const member = await prisma.user.findFirst({ where: { id, tenantId } });
    if (!member) return NextResponse.json({ error: "Not found" }, { status: 404 });
    if (member.role === "OWNER") {
      return NextResponse.json({ error: "Cannot change the role of the owner" }, { status: 400 });
    }
    if (member.id === userId) {
      return NextResponse.json({ error: "Cannot change your own role" }, { status: 400 });
    }

    const updated = await prisma.user.update({ where: { id }, data: { role } });
    return NextResponse.json(updated);
  } catch (error) {
    if (error instanceof Error && (error.message === "Unauthorized" || error.message.includes("Forbidden"))) {
      return NextResponse.json({ error: error.message }, { status: 403 });
    }
    return NextResponse.json({ error: "Validation failed", details: String(error) }, { status: 400 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { tenantId, userId } = await requireAdminContext();
    const { id } = await params;

    const member = await prisma.user.findFirst({ where: { id, tenantId } });
    if (!member) return NextResponse.json({ error: "Not found" }, { status: 404 });
    if (member.role === "OWNER") {
      return NextResponse.json({ error: "Cannot remove the owner" }, { status: 400 });
    }
    if (member.id === userId) {
      return NextResponse.json({ error: "Cannot remove yourself" }, { status: 400 });
    }

    await prisma.user.update({ where: { id }, data: { isActive: false } });
    return NextResponse.json({ success: true });
  } catch (error) {
    if (error instanceof Error && (error.message === "Unauthorized" || error.message.includes("Forbidden"))) {
      return NextResponse.json({ error: error.message }, { status: 403 });
    }
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
