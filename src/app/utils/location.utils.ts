export class LocationUtils {
  static getCoords(data: any): { lat: number, lng: number } | null {
    if (!data) return null;
    const lat = parseFloat(data.lat || data.latitude);
    const lng = parseFloat(data.lon || data.lng || data.longitude);
    if (isNaN(lat) || isNaN(lng)) return null;
    return { lat, lng };
  }
  static getName(data: any): string {
    if (!data) return "Unknown Location";
    return data.name || (data.display_name ? data.display_name.split(',')[0] : '') || data.address || "Location";
  }
  static getAddress(data: any): string {
     return data.address || data.display_name || "Address not available";
  }

  static getdistance(lat1: number,lng1: number,lat2: number,lng2: number): number {
  const R = 6371000; 
  const toRad = (v: number) => (v * Math.PI) / 180;

  const dlat = toRad(lat2 - lat1);
  const dlng = toRad(lng2 - lng1);

  const a =
    Math.sin(dlat / 2) * Math.sin(dlat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dlng / 2) *
      Math.sin(dlng / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}


  static getBoundingBox(lat: number, lng: number, delta: number = 0.05) {
    return {
      minLon: lng - delta,
      maxLon: lng + delta,
      minLat: lat - delta,
      maxLat: lat + delta
    };
  }

static normalizeCategory(category: string): string {
    const term = category.toLowerCase().trim();
    if (term.includes('hospital') || term.includes('clinic') || term.includes('medical') || term.includes('nursing') || term.includes('blood')) return 'hospital';
    if (term.includes('bank') || term.includes('atm')) return 'bank';
    if (term.includes('mall') || term.includes('shopping')) return 'mall';
    if (term.includes('park') || term.includes('garden')) return 'park';
    if (term.includes('bus') || term.includes('stop')) return 'bus_station'; 
    if (term.includes('fuel') || term.includes('petrol') || term.includes('gas')) return 'fuel';
    if (term.includes('theatr') || term.includes('cinema') || term.includes('movie') || term.includes('multiplex')) return 'cinema';
    if (term.includes('police')) return 'police';
    if (term.includes('temple')|| term.includes('mandir') || term.includes('church') || term.includes('mosque') || term.includes('gurdwara') || term.includes('kovil') || term.includes('worship')) return 'place of worship'; // Catches "temples"
    if (term.includes('school') || term.includes('university') || term.includes('college')) return 'school';
    
    return term;
  }
  static determineType(location: any): string {
  const exactType = (location.type || location.class || '').toLowerCase().replace(/_/g, ' ');  
  const searchString = `${location.name || ''} ${location.display_name || ''} ${exactType} ${location.category || ''}`.toLowerCase();
    if (searchString.includes('mall')|| searchString.includes('shopping')) return 'mall';
    if (searchString.includes('park')|| searchString.includes('garden')) return 'park';
    if (searchString.includes('hospital')|| searchString.includes('clinic') || searchString.includes('medical')) return 'hospital';
    if (searchString.includes('bank')||searchString.includes('atm'))return 'bank';
    if (searchString.includes('police')) return 'police';
    if (searchString.includes('school')|| searchString.includes('college') || searchString.includes('university')) return 'school';
    if (searchString.includes('worship') || searchString.includes('mandir')|| searchString.includes('temple') || searchString.includes('church') || searchString.includes('mosque') || searchString.includes('gurdwara') || searchString.includes('kovil')) return 'place of worship';    if (searchString.includes('school')|| searchString.includes('college') || searchString.includes('university')) return 'school';
    if (searchString.includes('bus station') || searchString.includes('bus stop')|| searchString.includes('stop')) return 'bus_station';
    if (searchString.includes('fuel') || searchString.includes('petrol') || searchString.includes('gas station')|| (searchString.includes('fuel')))return 'fuel';
    if (searchString.includes('theatre') || searchString.includes('theater') || searchString.includes('cinema') || searchString.includes('movie')) return 'cinema';
    return 'other';
  }

static filternearby(
  center: { lat: number; lng: number },
  locations: any[],
  radiusmeters: number
): any[] {
  return locations.filter(loc => {
    const coords = this.getCoords(loc);
    if (!coords) return false;

    const dist = this.getdistance(
      center.lat,
      center.lng,
      coords.lat,
      coords.lng
    );

    return dist <= radiusmeters;
  });
}

}