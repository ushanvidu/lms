import { closeDb, deleteE2eData } from "./db";

export default async function globalTeardown() {
  await deleteE2eData();
  await closeDb();
}
