import "server-only";
import { supabaseService } from "./supabaseService";

export async function requireAdmin(request: Request) {
  const token = request.headers.get("authorization")?.match(/^Bearer (\S+)$/i)?.[1];
  if (!token || !supabaseService) return null;
  const { data, error } = await supabaseService.auth.getUser(token);
  if (error || !data.user) return null;
  const { data: role } = await supabaseService
    .from("user_roles")
    .select("role")
    .eq("user_id", data.user.id)
    .maybeSingle();
  return role?.role === "admin" ? data.user : null;
}
