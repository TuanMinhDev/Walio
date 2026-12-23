import type { Gender } from "./types";

/** Tuổi tròn vào ngày today (YYYY-MM-DD). */
export function ageOn(birthday: string, today: string) {
  const years = Number(today.slice(0, 4)) - Number(birthday.slice(0, 4));
  return today.slice(5) >= birthday.slice(5) ? years : years - 1;
}

/** Hôm nay có phải sinh nhật không. Sinh ngày 29/2 thì năm không nhuận mừng vào 28/2. */
export function isBirthday(birthday: string | null, today: string) {
  if (!birthday) return false;
  const day = birthday.slice(5);
  if (day === today.slice(5)) return true;
  const year = Number(today.slice(0, 4));
  const leap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
  return day === "02-29" && !leap && today.slice(5) === "02-28";
}

/**
 * Bộ ảnh đại diện có sẵn (Fluent Emoji 3D, public/avatars). Mỗi nhóm tuổi và giới tính có vài hình để chọn,
 * chưa chọn thì app tự lấy hình đầu của nhóm hợp tuổi và giới tính, lớn lên sang nhóm khác thì hình tự đổi theo.
 * Hình nào cũng chọn được qua nút "Xem thêm", kể cả hình của nhóm tuổi hay giới tính khác. Chỉ dùng hình người.
 */
export const AVATARS = [
  "boy", "girl", "child", "man", "woman", "man-curly", "woman-curly", "man-student", "woman-student", "man-tech", "woman-tech",
  "man-office", "woman-office", "man-teacher", "woman-teacher", "man-beard", "man-cook", "woman-cook", "man-artist", "woman-artist",
  "woman-headscarf", "man-white", "woman-white", "man-bald", "old-man", "old-woman",
  "prince", "princess", "man-scientist", "woman-scientist", "man-singer", "woman-singer", "man-doctor", "woman-doctor",
  "man-pilot", "woman-pilot", "man-farmer", "woman-farmer",
] as const;
export type AvatarId = (typeof AVATARS)[number];

type Group = "kid" | "young" | "middle" | "senior";
const SETS: Record<Gender, Record<Group, AvatarId[]>> = {
  male: {
    kid: ["boy", "child", "man-artist", "prince"],
    young: ["man", "man-curly", "man-student", "man-tech", "man-scientist", "man-singer"],
    middle: ["man-office", "man-beard", "man-teacher", "man-cook", "man-doctor", "man-pilot"],
    senior: ["old-man", "man-white", "man-bald", "man-farmer"],
  },
  female: {
    kid: ["girl", "child", "woman-artist", "princess"],
    young: ["woman", "woman-curly", "woman-student", "woman-tech", "woman-scientist", "woman-singer"],
    middle: ["woman-office", "woman-teacher", "woman-cook", "woman-headscarf", "woman-doctor", "woman-pilot"],
    senior: ["old-woman", "woman-white", "woman-headscarf", "woman-farmer"],
  },
};
const MIXED: AvatarId[] = ["man", "woman", "man-curly", "woman-curly", "boy", "girl", "man-office", "woman-office"];

function groupOf(age: number): Group {
  if (age < 13) return "kid";
  if (age < 30) return "young";
  if (age < 55) return "middle";
  return "senior";
}

/** Bộ hình hợp với tuổi và giới tính. Chưa biết giới tính thì đưa bộ lẫn cả hai. */
export function avatarSet(birthday: string | null, gender: Gender | null, today: string): AvatarId[] {
  if (!gender) return MIXED;
  return SETS[gender][birthday ? groupOf(ageOn(birthday, today)) : "young"];
}

export const isAvatarId = (value: string): value is AvatarId => (AVATARS as readonly string[]).includes(value);
export const UPLOAD_PREFIX = "upload:";

type AvatarOwner = { birthday: string | null; gender: Gender | null; avatar: string | null };

/** Địa chỉ ảnh đại diện. null: chưa có gì để đoán, hiện chữ cái đầu của tên. */
export function avatarSrc(user: AvatarOwner, today: string) {
  if (user.avatar?.startsWith(UPLOAD_PREFIX)) return `/api/auth/avatar?v=${user.avatar.slice(UPLOAD_PREFIX.length)}`;
  if (user.avatar && isAvatarId(user.avatar)) return `/avatars/${user.avatar}.webp`;
  if (!user.gender && !user.birthday) return null;
  return `/avatars/${avatarSet(user.birthday, user.gender, today)[0]}.webp`;
}
