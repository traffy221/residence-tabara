// Site en mode démo : ignore Supabase et Resend de .env.local, données d'exemple en mémoire.
import { spawn } from "node:child_process";

const off = ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY", "SUPABASE_SERVICE_ROLE_KEY", "RESEND_API_KEY"];
spawn(process.execPath, ["node_modules/next/dist/bin/next", "dev"], {
  stdio: "inherit",
  env: { ...process.env, ...Object.fromEntries(off.map((k) => [k, ""])) },
}).on("exit", (code) => process.exit(code ?? 0));
