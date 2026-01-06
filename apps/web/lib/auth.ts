import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { customSession, organization } from "better-auth/plugins";
import { eq } from "drizzle-orm";
import { db } from "@/db/initial";
import { member, organization as organizationSchema } from "@/db/schema";

export const auth = betterAuth({
  database: drizzleAdapter(db, {
    provider: "pg",
  }),
  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID as string,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
    },
  },
  plugins: [
    organization(),
    customSession(async ({ user, session }) => {
      const [organizationId] = await db
        .select({ id: organizationSchema.id })
        .from(organizationSchema)
        .innerJoin(member, eq(member.organizationId, organizationSchema.id))
        .where(eq(member.userId, user.id))
        .limit(1);

      return {
        user: {
          ...user,
          organizationId: organizationId?.id ?? null,
        },
        session,
      };
    }),
  ],
});
