"use client";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { PhotoDto, PhotoMonth, SmartDraft } from "@/lib/types";

/** Ảnh của một tháng, đã gom theo ngày. */
export const usePhotoMonth = (month: string) => useQuery({ queryKey: ["photos", month], queryFn: () => api.get<PhotoMonth>(`/photos?month=${month}`) });

/** Ảnh mới nhất, cho dải ảnh ở Tổng quan. */
export const useRecentPhotos = (count = 12) =>
  useQuery({ queryKey: ["photos", "recent", count], queryFn: async () => (await api.get<{ items: PhotoDto[] }>(`/photos?recent=${count}`)).items });

/** Lưu ảnh món thành một giao dịch kèm ảnh. */
export function saveMoment({ type, amount, note, categoryId, walletId, date, icon }: SmartDraft, image: Blob) {
  const form = new FormData();
  form.set("data", JSON.stringify({ type, amount, note, categoryId, walletId, date, icon }));
  form.set("image", image, "anh.jpg");
  return api.upload<{ id: number }>("/photos", form);
}

/** Xếp ảnh theo thời gian, cũ trước mới sau, để vuốt sang trái là tới ảnh sau. */
export const chronological = (photos: PhotoDto[]) => [...photos].sort((a, b) => a.date.localeCompare(b.date) || a.id - b.id);
