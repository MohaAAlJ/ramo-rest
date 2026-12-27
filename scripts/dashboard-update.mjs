import {readFileSync,writeFileSync} from 'node:fs';
const p='src/App.tsx';
let s=readFileSync(p,'utf8');
const start=s.indexOf('function Login(){'), end=s.indexOf('function Dashboard(){',start);
if(start<0||end<0)throw Error('Login section missing');
s=s.slice(0,start)+`function Login(){
const navigate=useNavigate();const [username,setUsername]=useState('');const [password,setPassword]=useState('');const [error,setError]=useState('');const [busy,setBusy]=useState(false);
const login=async(e:React.FormEvent)=>{e.preventDefault();if(!supabase)return;setError('');if(username.trim().toLowerCase()!=='jaad'){setError('اسم المستخدم أو كلمة المرور غير صحيحة');return}setBusy(true);try{const {error}=await supabase.auth.signInWithPassword({email:'jaad@roma.invalid',password});if(error)setError('تعذّر تسجيل الدخول. تحقق من اسم المستخدم وكلمة المرور أو إعداد الحساب.');else navigate('/admin');}catch{setError('تعذّر الاتصال بالخادم');}finally{setBusy(false)}};
return <main className="container content-page"><form className="login-card" onSubmit={login}><Shield size={38}/><h1>دخول الفريق</h1><label>اسم المستخدم<input type="text" autoComplete="username" required value={username} onChange={e=>setUsername(e.target.value)}/></label><label>كلمة المرور<input type="password" autoComplete="current-password" required value={password} onChange={e=>setPassword(e.target.value)}/></label>{error&&<p role="alert">{error}</p>}<button disabled={busy||!supabase} className="primary-btn">{busy?'جاري الدخول...':'تسجيل الدخول'}</button></form></main>
}
`+s.slice(end);
s=s.replace('const saveProduct=async(e:React.FormEvent)',`const deleteProduct=async(id:string)=>{if(!canEdit||!confirm('هل تريد حذف هذا المنتج؟'))return;const {error}=await supabase.from('products').delete().eq('id',id);if(error){setStatus('لم يتم الحذف: '+error.message);return}setItems(await getProducts());setStatus('تم حذف المنتج')};const saveProduct=async(e:React.FormEvent)`);
s=s.replace('<button onClick={()=>setEdit(item)}>تعديل</button>','<><button onClick={()=>setEdit(item)}>تعديل</button><button onClick={()=>deleteProduct(item.id)}>حذف</button></>');
s=s.replace("from('products').upsert(edit)","from('products').upsert(edit).select().single()");
s=s.replace("from('site_settings').upsert({id:1,...settings})","from('site_settings').upsert({id:1,...settings}).select().single()");
writeFileSync(p,s);
