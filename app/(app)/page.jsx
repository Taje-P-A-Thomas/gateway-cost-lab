import { requireUser } from '@pillar/core/auth';
import { db, getAll } from '@/lib/db';
import Simulator from '@/components/Simulator';
export const dynamic = 'force-dynamic';
/** @param {Pick<import('@pillar/core/meta').PageProps, 'searchParams'>} props */
export default async function Page({ searchParams }) {
  const user = await requireUser(db);
  const sp = await searchParams;
  return <Simulator data={await getAll(user.id)} startId={Number(sp?.s) || null} />;
}
