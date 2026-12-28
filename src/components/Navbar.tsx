import {NavLink} from 'react-router-dom';
import {Menu as MenuIcon, X} from 'lucide-react';
import {useState} from 'react';
const links=[['/','الرئيسية'],['/menu','المنيو'],['/location','وين تلاقونا'],['/about','مين إحنا'],['/login','دخول الموظفين']];
export default function Navbar(){const[open,setOpen]=useState(false);return <header className="site-header"><nav className="nav container" aria-label="التنقل الرئيسي"><NavLink to="/" className="brand" onClick={()=>setOpen(false)}><span className="brand-icon">🍕</span><span>ROMA<small>RESTAURANT</small></span></NavLink><button className="mobile-toggle" aria-label={open?'إغلاق القائمة':'فتح القائمة'} aria-expanded={open} onClick={()=>setOpen(!open)}>{open?<X/>:<MenuIcon/>}</button><div className={'nav-links '+(open?'show':'')}>{links.map(([href,label])=><NavLink key={href} to={href} end={href==='/'} onClick={()=>setOpen(false)} className={({isActive})=>isActive?'active':''}>{label}</NavLink>)}</div></nav></header>}
