import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";

import { env } from "@/env";
import { db } from "@/server/db";
import * as schema from "@/server/db/schema";

export const auth = betterAuth({
    database: drizzleAdapter(db, {
        provider: "pg", 
        schema: {
            ...schema, // 👈 This automatically picks up user, session, account, and verification
        },
    }),
    
    // Tell Better Auth to expect and save a username
    user: {
        additionalFields: {
            username: {
                type: "string",
                required: true,
            },
        },
    },
    
    emailAndPassword: {
        enabled: true,
    },
    
    socialProviders: {
        github: {
            clientId: env.BETTER_AUTH_GITHUB_CLIENT_ID,
            clientSecret: env.BETTER_AUTH_GITHUB_CLIENT_SECRET,
            // Consider using `${env.BETTER_AUTH_URL}/api/auth/callback/github` here for production
            redirectURI: "http://localhost:3000/api/auth/callback/github", 
        },
    },
});

export type Session = typeof auth.$Infer.Session;