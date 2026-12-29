"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "../context/auth-context";
import { homePathForRole } from "../lib/static-users";
import { PageLoader } from "@/shared/components/ui/PageLoader";
import type { User } from "@/shared/types";

type Props = {
  roles: Array<User["role"]>;
  children: React.ReactNode;
};

export function RequireAuth({ roles, children }: Props) {
  const { user, ready } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!ready) return;
    if (!user) {
      router.replace("/login");
      return;
    }
    if (!roles.includes(user.role)) {
      router.replace(homePathForRole(user.role));
      return;
    }
    if (user.role === "student" && user.verified === false && pathname !== "/verify") {
      router.replace("/verify");
    }
  }, [ready, user, roles, router, pathname]);

  if (!ready || !user || !roles.includes(user.role)) {
    return <PageLoader label="Checking access…" />;
  }

  return <>{children}</>;
}
