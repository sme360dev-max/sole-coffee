import type { Metadata } from "next";
import { AuthPage } from "@/components/AuthPage";

export const metadata: Metadata = { title: "Sign in", alternates: { canonical: "/login/" } };

export default function LoginPage() {
  return <AuthPage mode="login" />;
}
