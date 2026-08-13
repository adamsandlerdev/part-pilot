import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { signupSchema } from "@/lib/validations/auth";
import { slugify } from "@/lib/utils";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { name, email, password, companyName } = signupSchema.parse(body);

    const emailLower = email.toLowerCase().trim();

    const existingUser = await prisma.user.findFirst({ where: { email: emailLower } });
    if (existingUser) {
      return NextResponse.json({ error: "An account with this email already exists" }, { status: 409 });
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    const slug = `${slugify(companyName)}-${Math.random().toString(36).slice(2, 6)}`;

    await prisma.$transaction(async (tx) => {
      const tenant = await tx.tenant.create({
        data: { name: companyName, slug },
      });

      await tx.user.create({
        data: {
          tenantId: tenant.id,
          email: emailLower,
          name,
          hashedPassword,
          role: "OWNER",
          isActive: true,
        },
      });
    });

    return NextResponse.json({ success: true }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: "Validation failed", details: String(error) }, { status: 400 });
  }
}
