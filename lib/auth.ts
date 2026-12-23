import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { APIError } from "better-auth/api";
import { prisma } from "@/lib/prisma";

export const auth = betterAuth({
  database: prismaAdapter(prisma, { provider: "postgresql" }),
  // Must be top level: Better Auth reads options.account, and ignores it inside a provider
  account: {
    encryptOAuthTokens: true,
  },
  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID as string,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
      accessType: "offline",
      prompt: "select_account consent",
      scope: [
        "https://www.googleapis.com/auth/gmail.readonly",
        "https://www.googleapis.com/auth/calendar.readonly",
      ],
    },
  },
  databaseHooks: {
    user: {
      create: {
        before: async (user) => {
          if (user.email !== process.env.ALLOWED_EMAIL) {
            throw new APIError("FORBIDDEN", { message: "This app is private." });
          }
          return { data: user };
        },
      },
    },
  },
});