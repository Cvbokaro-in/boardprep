import "server-only";
import { backendSupabaseConfigured, getSupabaseAdmin } from "@/config/supabaseAdmin";

export type LoginAuditMethod = "email_otp" | "admin_key" | "demo_admin";

export async function writeLoginAudit(entry: {
  userId: string | null;
  email: string;
  role: "student" | "teacher" | "admin";
  ipAddress: string;
  authMethod: LoginAuditMethod;
}): Promise<string | null> {
  if (!backendSupabaseConfigured) return "Backend database is not configured.";

  const { error } = await getSupabaseAdmin().from("login_audit").insert({
    user_id: entry.userId,
    email: entry.email,
    role: entry.role,
    ip_address: entry.ipAddress,
    auth_method: entry.authMethod,
  });
  return error?.message ?? null;
}
