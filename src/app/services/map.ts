import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { map, catchError } from 'rxjs/operators';
import { LocationUtils } from '../utils/location.utils';

@Injectable({
  providedIn: 'root',
})
export class Map {
  private apiUrl = '/nominatim';
  private dbUrl = 'http://localhost:3000';
  constructor(private http: HttpClient) {}
  postUploadedLocation(location: any): Observable<any> {
    return this.http.post(`${this.dbUrl}/uploads`, location);
  }
  getUploadedLocations(): Observable<any[]> {
    return this.http.get<any[]>(`${this.dbUrl}/uploads`);
  }
  getSuggestions(query: string, userLat?: number, userLon?: number): Observable<any[]> {
    if (!query || query.length < 3) return of([]);
    let url = `${this.apiUrl}/search?format=json&q=${encodeURIComponent(query)}&limit=5&addressdetails=1&extratags=1&accept-language=en`;
    if (userLat && userLon) {      
      const box = LocationUtils.getBoundingBox(userLat, userLon, 1.0);
      url += `&viewbox=${box.minLon},${box.maxLat},${box.maxLon},${box.minLat}&bounded=0`;    }

    return this.http.get<any[]>(url);
  }

searchBestMatch(query: string, limit:number=1) {
    const url = `${this.apiUrl}/search?format=json&q=${encodeURIComponent(query)}&limit=${limit}&accept-language=en&addressdetails=1`;
    return this.http.get<any[]>(url);
  }




searchNearBy(lat: number, lng: number, category: string): Observable<any[]> {
  const box = LocationUtils.getBoundingBox(lat, lng, 0.045); // ~5km

  const amenityMap: Record<string, string> = {
    'temple': 'amenity=place_of_worship&religion=hindu',
    'place of worship': 'amenity=place_of_worship',
    'hospital': 'amenity=hospital',
    'school': 'amenity=school',
    'bank': 'amenity=bank',
    'police': 'amenity=police',
    'fuel': 'amenity=fuel',
    'cinema': 'amenity=cinema',
    'bus_station': 'amenity=bus_station',
  };

  const amenityParam = amenityMap[category] ?? `q=${encodeURIComponent(category)}`;

  const url = `${this.apiUrl}/search?format=json&${amenityParam}` +
              `&viewbox=${box.minLon},${box.maxLat},${box.maxLon},${box.minLat}` +
              `&bounded=1&limit=50&addressdetails=1&extratags=1&accept-language=en&namedetails=1`;

  return this.http.get<any[]>(url);
}

  getreversegeocode(lat: number,lon:number): Observable<any>{
    return this.http.get(`${this.apiUrl}/reverse?format=json&lat=${lat}&lon=${lon}&zoom=18&addressdetails=1&accept-language=en`);
  }

  getplacephoto(wikitag : string): Observable <string | null>{

    let lang='en';
    let title=wikitag;

    if(wikitag.includes(':')){
      const parts=wikitag.split(':');
      lang=parts[0];
      title=parts[1];
    }
    const wikiurl=`https://${lang}.wikipedia.org/w/api.php?action=query&prop=pageimages&format=json&piprop=thumbnail&pithumbsize=300&titles=${title}&origin=*`;
    return this.http.get(wikiurl).pipe(
      map((data:any) => {
        const pages=data?.query?.pages;
        if(pages){
          const firstpageid=Object.keys(pages)[0];
          return pages[firstpageid]?.thumbnail?.source || null;

        }
        return null;
      }),
      catchError(() => of(null))
    );
  }
}
