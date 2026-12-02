import { apiRequest } from "@/shared/api/client";

export type AdminPaymentRow = {
  id: number;
  reference: string | null;
  student: string;
  course: string;
  kind: string;
  status: string;
  amount: string;
  currency: string;
  paid_at: string | null;
  created_at: string | null;
};

export type AdminPaymentsReport = {
  summary: {
    paid_count: number;
    paid_amount: string;
    pending_count: number;
  };
  payments: AdminPaymentRow[];
};

export type AdminLearningReport = {
  course_completion_rate: number;
  completed_enrollments: number;
  enrollments: number;
  average_quiz_score: number | null;
  quiz_attempts: number;
  active_learners_7d: number;
};

export async function fetchAdminPayments(token: string) {
  const response = await apiRequest<{ data: AdminPaymentsReport }>("/admin/payments", { token });
  return response.data;
}

export async function fetchAdminLearningReport(token: string) {
  const response = await apiRequest<{ data: AdminLearningReport }>("/admin/reports", { token });
  return response.data;
}
