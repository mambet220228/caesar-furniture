import Link from 'next/link';
import { redirect } from 'next/navigation';
import { eq, desc } from 'drizzle-orm';
import { getCurrentUser } from '@/lib/auth';
import LogoutButton from '@/components/LogoutButton';
import { db } from '@/db';
import { orders, orderItems } from '@/db/schema';
export const dynamic='force-dynamic';
export default async function AccountPage(){const user=await getCurrentUser();if(!user)redirect('/login?next=/account');const userOrders=db.select().from(orders).where(eq(orders.userId,user.id)).orderBy(desc(orders.createdAt)).all();return <div className="wrap"><div className="page-intro"><span className="eyebrow">Личный кабинет</span><h1>Привет, {user.name}</h1><p>{user.email}</p><LogoutButton/></div>{userOrders.length?<div className="simple-list" style={{paddingBottom:60}}>{userOrders.map(o=><article className="order-card" key={o.id}><h3>Заказ {o.orderNumber}</h3><p>{new Date(o.createdAt*1000).toLocaleString('ru-RU')} · статус: <b>{o.status}</b> · сумма: {(o.totalKopecks/100).toLocaleString('ru-RU')} ₽</p><ul>{db.select().from(orderItems).where(eq(orderItems.orderId,o.id)).all().map(i=><li key={i.id}>{i.productName} — {i.quantityMilli/1000} {i.unit.replace('за ','')}</li>)}</ul></article>)}</div>:<div className="empty-state" style={{marginBottom:60}}><h2>Заказов пока нет</h2><p>Оформленный тестовый заказ появится здесь, если вы войдёте в аккаунт перед оформлением.</p><Link className="button-primary" href="/catalog">Выбрать продукты</Link></div>}</div>}
