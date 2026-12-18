'use client';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
function Content(){const params=useSearchParams();return <div className="wrap"><div className="form-shell"><div className="success-mark">✓</div><span className="eyebrow">Готово · демо-заказ</span><h1>Спасибо!</h1><p>Заказ <b>{params.get('number')||'сохранён'}</b> записан в локальную базу. Это учебный сценарий: продавцу и курьеру он не отправлен, деньги не списаны.</p><Link className="button-primary" href="/catalog">Вернуться к каталогу</Link><div className="notice" style={{marginTop:18}}>Администратор может найти заказ в разделе <Link href="/admin"><b>админ-панели</b></Link>.</div></div></div>}
export default function Success(){return <Suspense fallback={<div className="wrap">Загружаем…</div>}><Content/></Suspense>}
