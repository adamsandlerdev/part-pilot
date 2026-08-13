import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminContext } from "@/lib/tenant";
import { inviteSchema } from "@/lib/validations/team";
import { addDays } from "date-fns";

export async function GET() {
  try {
    const { tenantId } = await requireAdminContext();

    const [members, invitations] = await Promise.all([
      prisma.user.findMany({
        where: { tenantId },
        select: { id: true, name: true, email: true, role: true, isActive: true, createdAt: true },
        orderBy: { name: "asc" },
      }),
      prisma.invitation.findMany({
        where: { tenantId, status: "PENDING" },
        orderBy: { createdAt: "desc" },
      }),
    ]);

    return NextResponse.json({ members, invitations });
  } catch (error) {
    if (error instanceof Error && (error.message === "Unauthorized" || error.message.includes("Forbidden"))) {
      return NextResponse.json({ error: error.message }, { status: 403 });
    }
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const { tenantId } = await requireAdminContext();
    const body = await req.json();
    const data = inviteSchema.parse(body);

    const existing = await prisma.user.findFirst({
      where: { tenantId, email: data.email.toLowerCase() },
    });
    if (existing) {
      return NextResponse.json({ error: "User with this email already exists in your team" }, { status: 409 });
    }

    const existingInvite = await prisma.invitation.findFirst({
      where: { tenantId, email: data.email.toLowerCase(), status: "PENDING" },
    });
    if (existingInvite) {
      return NextResponse.json({ error: "An invitation for this email is already pending" }, { status: 409 });
    }

    const invitation = await prisma.invitation.create({
      data: {
        tenantId,
        email: data.email.toLowerCase(),
        role: data.role,
        expiresAt: addDays(new Date(), 7),
      },
    });

    return NextResponse.json({
      invitation,
      inviteUrl: `${process.env.NEXTAUTH_URL}/invite/${invitation.token}`,
    }, { status: 201 });
  } catch (error) {
    if (error instanceof Error && (error.message === "Unauthorized" || error.message.includes("Forbidden"))) {
      return NextResponse.json({ error: error.message }, { status: 403 });
    }
    return NextResponse.json({ error: "Validation failed", details: String(error) }, { status: 400 });
  }
}
