export interface Product {
  id?: number;
  name: string;
  brand: string;
  model: string;
  description: string;
  distributor: string;
  status: boolean;
  price: number | null;
  discount?: number | null;
  type?: number;
  stock?: number | null;
  sku?: string;
  warranty?: number | null;
  imgUrls?: string[]; // 👈 nuevo formato
}
