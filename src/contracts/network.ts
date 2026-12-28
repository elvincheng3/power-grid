export interface NetworkCity { readonly id: string; readonly region: string }
export interface NetworkEdge { readonly from: string; readonly to: string; readonly cost: number }
export interface NetworkBoard { readonly cities: readonly NetworkCity[]; readonly edges: readonly NetworkEdge[] }
export interface ConnectionQuote { readonly cost: number; readonly path: readonly string[] }
