import { apiRequest } from "@/shared/api/client";

export type AdminSettings = {
  monthly_price: number;
  currency: string;
  duration: string;
};

export async function fetchAdminSettings(token: string): Promise<AdminSettings> {
  const response = await apiRequest<{ data: AdminSettings }>("/admin/settings", { token });
  return response.data;
}

export async function updateAdminSettings(
  token: string,
  monthlyPrice: number,
): Promise<AdminSettings> {
  const response = await apiRequest<{ data: AdminSettings }>("/admin/settings", {
    method: "PUT",
    token,
    body: { monthly_price: monthlyPrice },
  });
  return response.data;
}
