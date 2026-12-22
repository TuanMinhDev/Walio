import { userApi } from "@/server/http/handler";
import { transactionQuerySchema, transactionSchema } from "@/server/modules/transactions/schema";
import { createTransaction, listTransactions } from "@/server/modules/transactions/service";

export const GET = userApi({ query: transactionQuerySchema }, ({ user, query }) => listTransactions(user.id, query));
export const POST = userApi({ body: transactionSchema }, ({ user, body }) => createTransaction(user, body));
