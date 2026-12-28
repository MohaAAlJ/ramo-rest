import type { CategoryId } from '../data/categories';
export interface Product {id:string;name:string;name_ar:string;description_ar:string;price:number|null;category_id:CategoryId;image_url:string;available:boolean;sort_order:number}
export interface SiteSettings {about_ar:string;address_ar:string;maps_url:string;phone:string}
export type Role='owner'|'admin'|'server'|'client';
