import { apiRequest } from "@/shared/api/client";

export type AdminPaymentRow = {
  id: number;
  student: string;
  course: string;
  status: "paid" | "expire" | "false";
  days_left: number | null;
  amount: string;
  full_price: string;
  discount_percent: number | null;
  promo_code: string | null;
  occurred_at: string | null;
};

export type AdminPaymentsReport = {
  summary: {
    paid_count: number;
    expire_count: number;
    false_count: number;
  };
  payments: AdminPaymentRow[];
};

export type AdminCourseReportRow = {
  id: number;
  title: string;
  enrollments: number;
  completed: number;
  completion_rate: number;
  lessons_completed: number;
  quiz_attempts: number;
  average_quiz_score: number | null;
  quiz_pass_rate: number | null;
  certificates: number;
};

export type AdminLearningReport = {
  students: number;
  published_courses: number;
  enrollments: number;
  completed_enrollments: number;
  in_progress: number;
  course_completion_rate: number;
  lessons_completed: number;
  quiz_attempts: number;
  quiz_passed: number;
  quiz_pass_rate: number | null;
  average_quiz_score: number | null;
  certificates: number;
  active_learners_7d: number;
  active_learners_30d: number;
  courses: AdminCourseReportRow[];
};

export async function fetchAdminPayments(token: string) {
  const response = await apiRequest<{ data: AdminPaymentsReport }>("/admin/payments", { token });
  return response.data;
}

export async function fetchAdminLearningReport(token: string) {
  const response = await apiRequest<{ data: AdminLearningReport }>("/admin/reports", { token });
  return response.data;
}
