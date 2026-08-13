import "next-auth";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      email: string;
      name: string;
      role: "OWNER" | "ADMIN" | "STAFF";
      tenantId: string;
    };
  }

  interface User {
    id: string;
    email: string;
    name: string;
    role: "OWNER" | "ADMIN" | "STAFF";
    tenantId: string;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    userId: string;
    tenantId: string;
    role: string;
    name: string;
  }
}
