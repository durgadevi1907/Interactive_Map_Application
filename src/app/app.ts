import { Component, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { locationrecord, SearchCategory } from './model/location.model';
import { LocationUtils } from './utils/location.utils';
import { Notification } from './services/notification';
import { Map } from './services/map';
import { forkJoin } from 'rxjs';
import { ChangeDetectorRef } from '@angular/core';
@Component({
  selector: 'app-root',
  templateUrl: './app.html',
  standalone: false,
  styleUrl: './app.css'
})
export class App implements OnInit {
  private dbUrl = 'http://localhost:3000'; 

  currentLoc: any = null;
  myLocTrigger: number = 0;
  
  locations: locationrecord[] = [];
  searchCategories: SearchCategory[] = [];
  
  uploadedMasterData: any[] = []; 
  nearbydata: any[] = [];
  savedmarkers: any[] = [];
  nearbymarkers: any[] = [];
  pinsOnmap: any[] = [];
  
  activeCategoryFilter: string = '';
  mapReference: { lat: number; lng: number } | null = null;
  currentSearchCenter: { lat: number, lng: number } | null = null;

  constructor(private notifier: Notification,
               private http: HttpClient,
               private cd: ChangeDetectorRef,
              private mapService: Map) {}

  ngOnInit() {
    this.http.get<locationrecord[]>(`${this.dbUrl}/locations`).subscribe(data => {
      this.locations = data;
    });
    this.http.get<SearchCategory[]>(`${this.dbUrl}/categories`).subscribe(data => this.searchCategories = data);
    this.http.get<any[]>(`${this.dbUrl}/uploads`).subscribe({
      next: (data) => this.uploadedMasterData = data,
      error: (err) => console.warn("Uploads table missing in db.json", err)
    });
  }


  handleFileUpload(fileData: any[]) {
    this.activeCategoryFilter = ''; 
    this.clearMapState();

    let addedCount = 0;
    
    fileData.forEach(loc => {
      const exists = this.uploadedMasterData.some(u => u.name === loc.name && Math.abs(u.lat - loc.lat) < 0.0001);
      
      if (!exists) {
        const newRecord = { ...loc, id: Date.now().toString() + Math.random().toString(),
          type: LocationUtils.determineType(loc)
         };
        
        this.uploadedMasterData.push(newRecord);
        
        this.http.post(`${this.dbUrl}/uploads`, newRecord).subscribe();
        addedCount++;
      }
    });

    if (addedCount > 0) {
      this.notifier.show(`Permanently saved ${addedCount} new uploaded locations to database!`);
    } else {
      this.notifier.show("File loaded, but all locations were already safely in your database.");
    }
  }

  handleCategoryFilter(categoryQuery: string) {
    this.activeCategoryFilter = categoryQuery; 
    if (!this.mapReference) {
      this.notifier.show("Select a location on the map first to set the center point!");
      return;
    }
    const radiusKm = 5500; 
    const standardizedTerm = LocationUtils.normalizeCategory(categoryQuery);
    const queryTerms = standardizedTerm.toLowerCase().split(','); 
    
    this.nearbymarkers = this.uploadedMasterData
      .filter(loc => {
        const coords = LocationUtils.getCoords(loc);
        if(!coords) return false;

        const dist = LocationUtils.getdistance(
          this.mapReference!.lat, this.mapReference!.lng, coords.lat, coords.lng
        );
        if (dist > radiusKm) return false;
        const locType = LocationUtils.determineType(loc).toLowerCase();
        const locCategory = (loc.category || loc.type || '').toLowerCase().replace(/_/g, ' ');
        
        return queryTerms.some(term => 
          locType.includes(term.trim()) || locCategory.includes(term.trim())
        );
      })
      .map(loc => ({ ...loc, markercolor: 'black' }));

    this.pinsOnmap = [...this.nearbymarkers];
    this.nearbydata = [...this.nearbymarkers]; 

    if (this.pinsOnmap.length === 0) {
      this.notifier.show(`No matches found within 5km.`);
    }
  }
private updateCenterAndFilter(coords: { lat: number; lng: number }) {
    this.clearMapState();
    this.currentSearchCenter = coords;
    this.mapReference = coords;

    if (this.uploadedMasterData.length > 0 && this.activeCategoryFilter) {
        this.handleCategoryFilter(this.activeCategoryFilter);
    }
  }
  savelocation(location: any) {
    if (!location) return;
    let fulladdress = LocationUtils.getAddress(location);
    const shortname = LocationUtils.getName(location);
    const coords = LocationUtils.getCoords(location);
    
    if (typeof fulladdress !== 'string') {
        fulladdress = location.display_name || JSON.stringify(fulladdress);
    }
    if (!coords) return;

    const exists = this.locations.find(loc =>
        loc.name === shortname && Math.abs(loc.lat - coords.lat) < 0.0001 &&
        Math.abs(loc.lng - coords.lng) < 0.0001 && !loc.isDeleted 
    );
    if (exists) {
        this.notifier.show(`Location "${shortname}" already exists`);
        return;
    }
    const newrecord: locationrecord = {
        id: Date.now().toString(), 
        name: shortname,
        address: fulladdress,
        lat: coords.lat,
        lng: coords.lng,
        type: LocationUtils.determineType(location), 
        isDeleted: false 
    };

    this.locations = [...this.locations, newrecord];
    this.notifier.show("Location saved!");
    this.http.post(`${this.dbUrl}/locations`, newrecord).subscribe({
        next: (savedLoc) => {
            this.locations = this.locations.map(l => l.id === newrecord.id ? (savedLoc as locationrecord) : l);
        },
        error: (err) => {
            this.locations = this.locations.filter(l => l.id !== newrecord.id);
            this.notifier.error("Database error: Could not save location.");
        }
    });
  }

removelocation(id: number | string) {
    this.locations = this.locations.map(l => l.id === id ? { ...l, isDeleted: true } : l);
    this.cd.detectChanges(); 
    this.notifier.show("Location moved to trash.");
    
    this.http.patch(`${this.dbUrl}/locations/${id}`, { isDeleted: true }).subscribe({
        error: () => {
            this.locations = this.locations.map(l => l.id === id ? { ...l, isDeleted: false } : l);
            this.cd.detectChanges(); 
            this.notifier.error("Failed to delete. Check database connection.");
        }
    });
  }

  restoreLocation(id: number | string) {
    this.http.patch(`${this.dbUrl}/locations/${id}`, { isDeleted: false }).subscribe(() => {
      this.locations = this.locations.map(l => l.id === id ? { ...l, isDeleted: false } : l);
      
      this.cd.detectChanges(); 
      
      this.notifier.show("Location restored.");
    });
  }

  handlePermanentDeleteLoc(id: number | string) {
    this.http.delete(`${this.dbUrl}/locations/${id}`).subscribe(() => {
      this.locations = this.locations.filter(l => l.id !== id);
      
      this.cd.detectChanges(); 
      
      this.notifier.show("Location permanently removed.");
    });
  }

  addCategory(newLabel: string) {
    const normalized = newLabel.toLowerCase().trim();
    const existing = this.searchCategories.find(c => c.label.toLowerCase() === normalized);

    if (existing) {
        if (existing.isDeleted) {
            this.http.patch(`${this.dbUrl}/categories/${existing.id}`, { isDeleted: false }).subscribe(() => {
              this.searchCategories = this.searchCategories.map(c => 
                c.id === existing.id ? { ...c, isDeleted: false } : c
              );
              this.cd.detectChanges();
              this.notifier.show(`Category "${newLabel}" restored!`);
            });
        } else {
            this.notifier.show("This category already exists.");
        }
        return;
    }
    const newCat = { label: newLabel, query: normalized, isDeleted: false };
    this.http.post(`${this.dbUrl}/categories`, newCat).subscribe(savedCat => {
       this.searchCategories = [...this.searchCategories, savedCat as SearchCategory];
       this.cd.detectChanges(); 
       this.notifier.show("Category added to Database.");
    });
  }

  removeCategory(label: string) {
    const cat = this.searchCategories.find(c => c.label === label);
    if (cat && cat.id) {
        this.http.patch(`${this.dbUrl}/categories/${cat.id}`, { isDeleted: true }).subscribe(() => {
          this.searchCategories = this.searchCategories.map(c => 
            c.label === label ? { ...c, isDeleted: true } : c
          );
          this.cd.detectChanges(); 
        });
    }
  }

  handlePermanentDeleteCat(label: string) {
    const cat = this.searchCategories.find(c => c.label === label);
    if (cat && cat.id) {
      this.http.delete(`${this.dbUrl}/categories/${cat.id}`).subscribe(() => {
        this.searchCategories = this.searchCategories.filter(c => c.label !== label);
        this.cd.detectChanges(); 
        this.notifier.show(`Category permanently deleted.`);
      });
    }
  }

  handleEmptyTrash(type: 'locations' | 'categories') {
    if (type === 'locations') {
      const trashed = this.locations.filter(loc => loc.isDeleted);
      trashed.forEach(loc => this.http.delete(`${this.dbUrl}/locations/${loc.id}`).subscribe());
      this.locations = this.locations.filter(loc => !loc.isDeleted);
    } else {
      const trashed = this.searchCategories.filter(cat => cat.isDeleted);
      trashed.forEach(cat => this.http.delete(`${this.dbUrl}/categories/${cat.id}`).subscribe());
      this.searchCategories = this.searchCategories.filter(cat => !cat.isDeleted);
    }
    this.pinsOnmap = []; 
    this.cd.detectChanges(); 
    this.notifier.show(`All trashed ${type} cleared permanently.`);
  }

  handleSearchCenter(coords: { lat: number; lng: number }) {
    this.updateCenterAndFilter(coords);
  }

  handleMapClick(event: any) {
    this.currentLoc = event;
    const coords = LocationUtils.getCoords(event);
    if (!coords) return;
    
    this.updateCenterAndFilter(coords);

    this.mapService.getreversegeocode(coords.lat, coords.lng).subscribe((addressData: any) => {
        this.currentLoc = { ...addressData, lat: coords.lat, lng: coords.lng };        
    });
  }

  handleLocationSelected(loc: any) {
    const coords = LocationUtils.getCoords(loc);
    if (!coords) return;
    this.currentLoc = loc;
    this.updateCenterAndFilter(coords);
  }

  handlesavedclick(loc: any) {
    const coords = { lat: parseFloat(loc.lat), lng: parseFloat(loc.lng) };
    this.currentLoc = loc;
    this.updateCenterAndFilter(coords);
  }

  handlenearbylocations(newlocations: any[]) {
   
    this.nearbydata = newlocations;
    if (newlocations.length === 0) {
        this.clearMapState();
        return;
    }
    this.nearbymarkers = this.nearbydata.map(loc => ({ ...loc, markercolor: 'black' }));
    this.pinsOnmap = [...this.nearbymarkers];
  }

  showallsaved() {
    this.savedmarkers = this.locations.filter(loc => !loc.isDeleted).map(loc => ({ ...loc, markercolor: 'green' }));
    this.pinsOnmap = this.savedmarkers;
  }

  hideallsaved() { 
    this.savedmarkers = [];
    this.pinsOnmap = [];
  }

  hideNearbySaved() {
    this.nearbymarkers = [];
    this.pinsOnmap = [];
  }

  showNearbyPins() {
    if (this.nearbydata.length > 0) {
        this.nearbymarkers = this.nearbydata.map(loc => ({ ...loc, markercolor: 'black' }));
        this.pinsOnmap = this.nearbymarkers;
    }
  }

  showNearbySaved() {
    if (!this.mapReference) {
        this.notifier.show('Select a location on the map first');
        return;
    }
    const radiusKm = 5000;
    this.nearbymarkers = this.locations
        .filter(loc => !loc.isDeleted && LocationUtils.getdistance(this.mapReference!.lat, this.mapReference!.lng, loc.lat, loc.lng) <= radiusKm)
        .map(loc => ({ ...loc, markercolor: 'green' }));
    this.pinsOnmap = this.nearbymarkers;
  }

  private clearMapState() {
    this.nearbydata = [];
    this.nearbymarkers = [];
    this.pinsOnmap = [];
  }

  saveBulkLocations(locations: any[]) {
    let addedCount = 0;
    const newRecords: locationrecord[] = [];
    const httpRequests: any[] = [];

    locations.forEach(location => {
        const shortname = LocationUtils.getName(location);
        const coords = LocationUtils.getCoords(location);
        if (!coords) return;

        const exists = this.locations.find(loc => 
            loc.name === shortname && 
            Math.abs(loc.lat - coords.lat) < 0.0001 && 
            Math.abs(loc.lng - coords.lng) < 0.0001
        );

        if (!exists) {
            const newrecord: locationrecord = {
                id: Date.now().toString() + Math.random().toString(),
                name: shortname,
                address: LocationUtils.getAddress(location),
                lat: coords.lat,
                lng: coords.lng,
                type: LocationUtils.determineType(location),
                isDeleted: false
            };
            
            newRecords.push(newrecord);
            httpRequests.push(this.http.post(`${this.dbUrl}/locations`, newrecord));
            addedCount++;
        }
    });

    if (addedCount > 0) {
        this.locations = [...this.locations, ...newRecords];
        this.notifier.show(`${addedCount} locations saved!`);
        if (httpRequests.length > 0) {
            forkJoin(httpRequests).subscribe({
                error: (err) => {
                    this.notifier.error("Some locations failed to save to the database.");
                }
            });
        }
    } else {
        this.notifier.show("All locations were already saved.");
    }
  }

  deleteAllLocations() {
    this.locations.forEach(loc => this.http.delete(`${this.dbUrl}/locations/${loc.id}`).subscribe());
    this.locations = [];
    this.savedmarkers = [];
    this.notifier.show("All saved locations deleted.");
  }

  get activeLocations() { return this.locations.filter(l => !l.isDeleted); }
  get trashedLocations() { return this.locations.filter(l => l.isDeleted); }
}
