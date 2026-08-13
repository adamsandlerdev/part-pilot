import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { inviteAcceptSchema } from "@/lib/validations/auth";

export async function GET(req: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  try {
    const { token } = await params;

    const invitation = await prisma.invitation.findUnique({
      where: { token },
      include: { tenant: { select: { name: true } } },
    });

    if (!invitation || invitation.status !== "PENDING") {
      return NextResponse.json({ error: "Invalid or expired invitation" }, { status: 404 });
    }

    if (invitation.expiresAt < new Date()) {
      await prisma.invitation.update({ where: { token }, data: { status: "EXPIRED" } });
      return NextResponse.json({ error: "Invitation has expired" }, { status: 410 });
    }

    return NextResponse.json({
      email: invitation.email,
      role: invitation.role,
      tenantName: invitation.tenant.name,
    });
  } catch {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  try {
    const { token } = await params;
    const body = await req.json();
    const { name, password } = inviteAcceptSchema.parse(body);

    const invitation = await prisma.invitation.findUnique({ where: { token } });

    if (!invitation || invitation.status !== "PENDING") {
      return NextResponse.json({ error: "Invalid or expired invitation" }, { status: 404 });
    }

    if (invitation.expiresAt < new Date()) {
      await prisma.invitation.update({ where: { token }, data: { status: "EXPIRED" } });
      return NextResponse.json({ error: "Invitation has expired" }, { status: 410 });
    }

    const existing = await prisma.user.findFirst({
      where: { tenantId: invitation.tenantId, email: invitation.email },
    });
    if (existing) {
      return NextResponse.json({ error: "User already exists" }, { status: 409 });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    await prisma.$transaction(async (tx) => {
      await tx.user.create({
        data: {
          tenantId: invitation.tenantId,
          email: invitation.email,
          name,
          hashedPassword,
          role: invitation.role,
          isActive: true,
        },
      });

      await tx.invitation.update({
        where: { token },
        data: { status: "ACCEPTED" },
      });
    });

    return NextResponse.json({ success: true, email: invitation.email });
  } catch (error) {
    return NextResponse.json({ error: "Validation failed", details: String(error) }, { status: 400 });
  }
}
