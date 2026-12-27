// Runs the website with the local test backend. Usage: npm run dev:local (or "start" for a production build)
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { startBackend } from "./backend.mjs";

const port = Number(process.env.LOCAL_BACKEND_PORT ?? 54321);
const command = process.argv[2] ?? "dev";
if (command !== "build") await startBackend({ port });
const next = spawn(process.execPath, ["node_modules/next/dist/bin/next", command, ...process.argv.slice(3)], {
  stdio: "inherit",
  cwd: fileURLToPath(new URL("..", import.meta.url)),
  env: { ...process.env, NEXT_PUBLIC_SUPABASE_URL: `http://127.0.0.1:${port}`, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "local-test-key",
    RESEND_API_KEY: "", STAFF_EMAIL: "" },
});
next.on("exit", (code) => process.exit(code ?? 0));
for (const s of ["SIGINT", "SIGTERM"]) process.on(s, () => next.kill());
