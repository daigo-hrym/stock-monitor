"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { persistCurrentNotifications } from "@/lib/persisted-notifications";
import { prisma } from "@/lib/prisma";

export async function generateNotifications() {
  const result = await persistCurrentNotifications();

  revalidateNotificationPages();
  redirectWithSuccess(
    `${result.createdCount}件を保存し、${result.skippedCount}件の重複をスキップしました。`,
  );
}

export async function markNotificationAsRead(notificationId: string) {
  await prisma.notification.updateMany({
    where: {
      id: notificationId,
      isRead: false,
    },
    data: {
      isRead: true,
      readAt: new Date(),
    },
  });

  revalidateNotificationPages();
}

export async function markAllNotificationsAsRead() {
  const result = await prisma.notification.updateMany({
    where: { isRead: false },
    data: {
      isRead: true,
      readAt: new Date(),
    },
  });

  revalidateNotificationPages();
  redirectWithSuccess(`${result.count}件を既読にしました。`);
}

function revalidateNotificationPages() {
  revalidatePath("/notifications");
  revalidatePath("/dashboard");
  revalidatePath("/", "layout");
}

function redirectWithSuccess(message: string): never {
  redirect(`/notifications?success=${encodeURIComponent(message)}`);
}
