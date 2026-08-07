"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

// /auth/signup now redirects to root / which is the signup page
export default function SignUpRedirect() {
  const router = useRouter();
  useEffect(() => {
    router.replace("/");
  }, [router]);
  return null;
}
