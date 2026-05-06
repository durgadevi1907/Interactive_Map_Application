export interface locationrecord{
    id:number | string;
    name:string;
    lat:number;
    lng:number;
    type?:string;
    address?:string;
    isDeleted?: boolean;
}

export interface SearchCategory {
    id: string | number;
    label: string;
    query: string;
    isDeleted: boolean;
}