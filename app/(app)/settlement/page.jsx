import { requireUser } from '@pillar/core/auth';
import { db, getAll } from '@/lib/db';
import Settlement from '@/components/Settlement';
export const dynamic = 'force-dynamic';
export default async function Page() {
  const user = await requireUser(db);
  return <Settlement data={await getAll(user.id)} />;
}
