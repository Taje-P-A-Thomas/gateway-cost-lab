import { requireUser } from '@pillar/core/auth';
import { db, getAll } from '@/lib/db';
import Rates from '@/components/Rates';
export const dynamic = 'force-dynamic';
export default async function Page() {
  const user = await requireUser(db);
  return <Rates data={await getAll(user.id)} />;
}
