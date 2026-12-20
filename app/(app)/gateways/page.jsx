import { requireUser } from '@pillar/core/auth';
import { db, getAll } from '@/lib/db';
import Gateways from '@/components/Gateways';
export const dynamic = 'force-dynamic';
export default async function Page() {
  const user = await requireUser(db);
  return <Gateways data={await getAll(user.id)} />;
}
