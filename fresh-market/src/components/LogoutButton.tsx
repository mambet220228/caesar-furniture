'use client';
import { useRouter } from 'next/navigation';
export default function LogoutButton(){const router=useRouter();return <button className="button-secondary" onClick={async()=>{await fetch('/api/auth/logout',{method:'POST'});router.push('/');router.refresh()}}>Выйти из аккаунта</button>}
