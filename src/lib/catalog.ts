import {supabase} from './supabase';
import type {Product,SiteSettings} from './types';
import localProducts from '../data/products.json';
export const defaultSettings: SiteSettings={about_ar:'مطعم روما — بيتزا ومشاوي غربية بطابع مميز. سيتم تحديث قصة المطعم ومعلومات المالك قريبًا.',address_ar:'سيتم إضافة عنوان المطعم قريبًا',maps_url:'',phone:''};
export async function getProducts():Promise<Product[]>{
 if(!supabase)return localProducts as Product[];
 const {data,error}=await supabase.from('products').select('*').order('sort_order');
 if(error)throw error;
 return data as Product[];
}
export async function getSettings():Promise<SiteSettings>{
 if(!supabase)return defaultSettings;
 const {data,error}=await supabase.from('site_settings').select('about_ar,address_ar,maps_url,phone').eq('id',1).single();
 if(error)throw error;
 return data as SiteSettings;
}
