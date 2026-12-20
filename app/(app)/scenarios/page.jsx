import { requireUser } from '@pillar/core/auth';
import { db, getAll } from '@/lib/db';
import Scenarios from '@/components/Scenarios';
export const dynamic = 'force-dynamic';
export default async function Page() {
  const user = await requireUser(db);
  return <Scenarios data={await getAll(user.id)} />;
}
