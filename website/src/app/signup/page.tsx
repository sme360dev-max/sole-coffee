import type { Metadata } from "next";
import { AuthPage } from "@/components/AuthPage";

export const metadata: Metadata = { title: "Create account", alternates: { canonical: "/signup/" } };

export default function SignupPage() {
  return <AuthPage mode="signup" />;
}
