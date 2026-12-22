import "../scripts/load-env";
import { db } from "../src/server/db";
import { seedAccount } from "./seed/accounts";
import { seedCategories } from "./seed/categories";
import { seedDemoData } from "./seed/demo";

/** Chạy lại nhiều lần được: cái gì có rồi thì bỏ qua, không ghi đè. Admin tạo riêng bằng npm run admin. */
async function main() {
  await seedCategories();
  const { SEED_DEMO_EMAIL, SEED_DEMO_PASSWORD } = process.env;
  const demo = await seedAccount({ email: SEED_DEMO_EMAIL, password: SEED_DEMO_PASSWORD, name: "An Nguyễn" });
  if (demo?.isNew) await seedDemoData(demo.id);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
