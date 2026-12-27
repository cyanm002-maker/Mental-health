import type { Metadata } from "next";
import { LoginForm } from "./form";
export const metadata: Metadata = { title: "Login" };
export default async function Page({ searchParams }: { searchParams: Promise<{ role?: string | string[] }> }) {
  return <LoginForm asStudent={(await searchParams).role === "student"} />;
}
