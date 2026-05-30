import { parseArgs } from "node:util";

import dotenv from "dotenv";

dotenv.config({ path: ".env.local" });

const { values } = parseArgs({
  options: {
    email: { type: "string" },
    password: { type: "string" },
    name: { type: "string", default: "admin" },
    role: { type: "string", default: "admin" },
    force: { type: "boolean", default: false, short: "f" },
    yes: { type: "boolean", default: false, short: "y" },
    help: { type: "boolean", default: false, short: "h" },
  },
  allowPositionals: false,
});

if (values.help) {
  console.log(`Usage: bun run auth:create-admin -- [options]

Create an admin user via the Better Auth Admin plugin API.

Options:
  --email <email>        Admin email (required)
  --password <password>  Admin password (required)
  --name <name>          Display name (default: Admin)
  --role <role>          Role to assign (default: admin)
  -f, --force            Skip confirmation when users already exist
  -y, --yes              Alias for --force
  -h, --help             Show this help message
`);
  process.exit(0);
}

const email = values.email;
const password = values.password;

if (!email || !password) {
  console.error("Error: --email and --password are required.\n");
  console.error("Run with --help for usage.");
  process.exit(1);
}

const { auth } = await import("../src/lib/auth.ts");
const { db } = await import("../src/db/index.ts");
const { user: userTable } = await import("../src/db/schema.ts");
const { count } = await import("drizzle-orm");

const skipConfirm = values.force || values.yes;
const [{ value: existingUsers }] = await db.select({ value: count() }).from(userTable);

if (existingUsers > 0 && !skipConfirm) {
  console.error(
    `Error: ${existingUsers} user(s) already exist. Use --force or -y to create another admin.`,
  );
  process.exit(1);
}

try {
  const result = await auth.api.createUser({
    body: {
      email,
      password,
      name: values.name!,
      role: values.role as "user" | "admin",
      data: { emailVerified: true },
    },
  });

  console.log("Admin user created:");
  console.log(`  id:    ${result.user.id}`);
  console.log(`  email: ${result.user.email}`);
  console.log(`  role:  ${result.user.role}`);
} catch (error) {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`Error: ${message}`);
  process.exit(1);
}
