import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getAdmin } from "@/lib/admin-auth";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Log in" };

export default async function AdminLoginPage() {
  if (await getAdmin()) redirect("/admin/");
  return (
    <div className="mx-auto max-w-sm">
      <h1 className="iv-h3">Admin log in</h1>
      <p className="mt-2 text-[15px] text-iv-text2">Manage which products the website shows.</p>
      <LoginForm />
    </div>
  );
}
