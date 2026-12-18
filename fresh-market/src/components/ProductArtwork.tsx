import Image from 'next/image';

const productPhotos: Record<string, string> = {
  lemon: '/images/products/lemon.jpg', tomato: '/images/products/tomatoes.jpg', green: '/images/products/avocado.jpg',
  pear: '/images/products/pear.jpg', berry: '/images/products/strawberry.jpg', milk: '/images/products/milk.jpg',
  dairy: '/images/products/yogurt.jpg', butter: '/images/products/butter.jpg', cheese: '/images/products/cheese.jpg',
  bread: '/images/products/sourdough.jpg', pastry: '/images/products/croissant.jpg', grain: '/images/products/granola.jpg',
  oil: '/images/products/olive-oil.jpg', pasta: '/images/products/pasta.jpg', honey: '/images/products/honey.jpg',
  drink: '/images/products/kombucha.jpg', juice: '/images/products/apple-juice.jpg', choco: '/images/products/dark-chocolate.jpg',
  roll: '/images/products/cinnamon-roll.jpg', fish: '/images/products/salmon.jpg', meat: '/images/products/chicken.jpg',
};

const palettes: Record<string, { bg: string; accent: string; shade: string }> = {
  lemon: { bg: '#f6edca', accent: '#e8b928', shade: '#a17c16' }, tomato: { bg: '#f5e2d9', accent: '#cf6957', shade: '#984233' },
  green: { bg: '#e2ead8', accent: '#557d49', shade: '#345538' }, pear: { bg: '#e8ebd5', accent: '#91a84c', shade: '#667a36' },
  berry: { bg: '#f2e3e3', accent: '#bd5364', shade: '#873c4e' }, milk: { bg: '#e9eeeb', accent: '#b9d2d4', shade: '#6f9699' },
  dairy: { bg: '#eee9df', accent: '#f3eee1', shade: '#c5b997' }, butter: { bg: '#f4ebcb', accent: '#edc84e', shade: '#ba9636' },
  cheese: { bg: '#f3e8c9', accent: '#d9a938', shade: '#a57823' }, bread: { bg: '#eee2d0', accent: '#a86a37', shade: '#704326' },
  pastry: { bg: '#f1e5d6', accent: '#bd8651', shade: '#80552f' }, grain: { bg: '#eee7d9', accent: '#b89b66', shade: '#806943' },
  oil: { bg: '#e9edda', accent: '#8ba64c', shade: '#587132' }, pasta: { bg: '#f2e8d5', accent: '#d2a355', shade: '#98713c' },
  honey: { bg: '#f3e5c9', accent: '#d89c31', shade: '#986619' }, drink: { bg: '#e2eceb', accent: '#7aa8a1', shade: '#49736f' },
  juice: { bg: '#f1e8d4', accent: '#d39a39', shade: '#916222' }, choco: { bg: '#ece2db', accent: '#7d5441', shade: '#4b3026' },
  roll: { bg: '#f1e6d6', accent: '#c98b4d', shade: '#8e5d31' }, fish: { bg: '#e1ecea', accent: '#d78365', shade: '#9e5d4c' },
  meat: { bg: '#f2e1dc', accent: '#d58b80', shade: '#a35d56' },
};

function ProductIllustration({ color, accent, shade }: { color: string; accent: string; shade: string }) {
  const common = { fill: accent, stroke: shade, strokeWidth: 3, strokeLinejoin: 'round' as const };
  switch (color) {
    case 'pastry': return <g {...common}><path d="M50 137c3-20 11-45 24-60 9-10 16-12 26-7 7-13 21-14 30-4 11-10 23-5 31 4 15 17 20 42 22 67-17 12-115 13-133 0Z"/><path d="M84 77c-7 19-10 40-10 60M113 68c-6 22-8 46-7 72m30-73c3 23 5 47 4 72m26-61c8 20 12 40 12 57" fill="none" stroke="#f7d7a8" strokeWidth="6" strokeLinecap="round"/></g>;
    case 'grain': return <g {...common}><path d="M76 47h48l4 12 15 10v91c0 9-7 16-16 16H73c-9 0-16-7-16-16V69l15-10 4-12Z"/><path d="M76 47h48v17H76z" fill="#efe3cb"/><path d="M70 94h60v38H70z" fill="#f4ead7"/><path d="M82 108c8-12 18-12 25 0 8-13 18-11 22 0" fill="none" stroke={shade} strokeWidth="4" strokeLinecap="round"/><path d="M88 146c10-8 19-8 29 0" fill="none" stroke={shade} strokeWidth="3" strokeLinecap="round"/></g>;
    case 'pasta': return <g {...common}><path d="M68 55h96l8 113H60l8-113Z"/><path d="M68 55h96v17H68z" fill="#f4dfb5"/><path d="M73 88h86v48H73z" fill="#f5e8d2"/><g fill="none" stroke={shade} strokeWidth="5" strokeLinecap="round"><path d="m88 100 28 26m-6-27 28 28m-1-28 18 20"/><path d="m91 123 3-13m25 16 3-14m25 10 2-13"/></g><path d="M91 151h50" fill="none" stroke={shade} strokeWidth="3" strokeLinecap="round"/></g>;
    case 'drink': return <g {...common}><path d="M96 42h31v16l11 10 15 15v75c0 11-9 20-20 20H90c-11 0-20-9-20-20V83l15-15 11-10V42Z"/><path d="M96 42h31v20H96z" fill="#f4ede0"/><path d="M76 103h70v42H76z" fill="#d6e9e4"/><path d="M86 125c14-16 34-16 51 0" fill="none" stroke={shade} strokeWidth="4" strokeLinecap="round"/><circle cx="111" cy="116" r="6" fill={accent}/></g>;
    case 'juice': return <g {...common}><path d="M94 43h40v20l12 14v86c0 8-7 15-15 15H97c-8 0-15-7-15-15V77l12-14V43Z"/><path d="M94 43h40v20H94z" fill="#f6f1e7"/><path d="M86 97h56v48H86z" fill="#f7e5bd"/><path d="M101 124c8-12 20-12 27 0" fill="none" stroke={shade} strokeWidth="4" strokeLinecap="round"/><path d="M114 112v24" fill="none" stroke={shade} strokeWidth="3"/></g>;
    case 'choco': return <g {...common}><path d="m61 86 23-28 94 27-23 30-94-29Z"/><path d="m61 86 94 29-1 47-94-30V86Z"/><path d="m155 115 23-30v47l-24 30v-47Z" fill={shade}/><g fill="none" stroke="#c79a77" strokeWidth="2"><path d="m94 73-22 28m52-20-22 29m51-20-22 29"/><path d="m62 109 93 29"/></g></g>;
    case 'roll': return <g {...common}><path d="M66 141c-10-22 1-40 19-42-6-17 8-31 26-27 4-17 25-21 37-8 18-2 31 14 25 31 16 9 18 29 4 41-4 20-24 29-41 19-17 13-37 7-43-9-13 6-25 4-27-5Z"/><path d="M90 132c-7-15 7-26 21-18-8-18 15-27 25-13 3-15 22-10 20 4 16 1 13 19-1 20-5 13-22 14-29 1-12 12-27 14-36 6Z" fill="none" stroke="#f6d6a6" strokeWidth="7" strokeLinecap="round"/><path d="M79 91c3 9 12 12 18 8" fill="none" stroke="#fff1d5" strokeWidth="5" strokeLinecap="round"/></g>;
    case 'fish': return <g {...common}><path d="M55 112c25-32 76-48 119-20l25-17-2 36 2 35-26-15c-43 31-93 16-118-19Z"/><path d="M85 91c19 18 19 34 0 51m26-62c18 22 18 48 0 70m27-68c14 23 14 47 0 66" fill="none" stroke="#f4d4be" strokeWidth="5" strokeLinecap="round"/><circle cx="159" cy="105" r="4" fill="#fff4e8" stroke={shade} strokeWidth="2"/></g>;
    default: return <g {...common}><rect x="60" y="68" width="104" height="94" rx="20"/><path d="M77 68V52h70v16" fill="none" stroke={shade} strokeWidth="7" strokeLinecap="round"/><path d="M79 106h66" fill="none" stroke="#fff5e9" strokeWidth="7" strokeLinecap="round"/><path d="M88 130h48" fill="none" stroke="#fff5e9" strokeWidth="5" strokeLinecap="round"/></g>;
  }
}

export default function ProductArtwork({ color, className = '' }: { color: string; className?: string }) {
  const palette = palettes[color] ?? { bg: '#e9eadf', accent: '#899879', shade: '#56664e' };
  const photo = productPhotos[color];
  return <div className={`product-art art-${color} ${photo ? 'has-photo' : 'has-illustration'} ${className}`} style={{ background: palette.bg }} aria-hidden="true">
    {photo ? <Image className="art-photo" src={photo} alt="" fill unoptimized sizes="(max-width: 760px) 48vw, 25vw" /> : <svg className="art-illustration" viewBox="0 0 220 220" role="presentation"><ellipse cx="110" cy="177" rx="61" ry="10" fill="rgba(44,54,38,.12)"/><ProductIllustration color={color} accent={palette.accent} shade={palette.shade}/></svg>}
  </div>;
}
