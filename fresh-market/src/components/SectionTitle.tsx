import Link from 'next/link';
export default function SectionTitle({eyebrow,title,href,label}:{eyebrow:string;title:string;href?:string;label?:string}){return <div className="section-title"><div><span className="eyebrow">{eyebrow}</span><h2>{title}</h2></div>{href&&<Link className="text-link" href={href}>{label||'Смотреть всё'} <span>↗</span></Link>}</div>}
