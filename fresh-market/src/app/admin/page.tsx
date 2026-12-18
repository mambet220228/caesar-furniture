import Link from 'next/link';
import { getCurrentUser } from '@/lib/auth';
import AdminPanel from '@/components/AdminPanel';
export const dynamic='force-dynamic';
export default async function AdminPage(){const user=await getCurrentUser();return <div className="wrap admin-page"><div className="admin-head"><div><span className="eyebrow">Локальное управление</span><h1>Админ-панель</h1></div><span className="notice">Данные учебной базы</span></div>{!user?<div className="admin-login"><h2>Нужен вход</h2><p>Войдите под учётной записью администратора, заданной локально.</p><Link className="button-primary" href="/login?next=/admin">Войти</Link></div>:user.role!=='admin'?<div className="admin-login"><h2>Недостаточно прав</h2><p>Текущая учётная запись не имеет роли администратора.</p><Link href="/account">В личный кабинет</Link></div>:<AdminPanel/>}</div>}
