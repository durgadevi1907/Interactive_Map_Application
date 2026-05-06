import { Component,EventEmitter,Input,Output,OnInit, SimpleChanges, ChangeDetectorRef } from '@angular/core';
import { FormControl } from '@angular/forms';
import { debounceTime, distinctUntilChanged, switchMap , finalize} from 'rxjs/operators';
import { Map } from '../../services/map';
import { Notification } from '../../services/notification';
import { SearchCategory } from '../../model/location.model';
import { LocationUtils } from '../../utils/location.utils';
@Component({
  selector: 'app-sidebar',
  standalone: false,
  templateUrl: './sidebar.html',
  styleUrl: './sidebar.css',
})
export class Sidebar implements OnInit {
  @Input() locationlist: any[] = [];
  @Input() nearbylist: any[] = [];
  @Input () incominglocation : any;
  @Input() searchCenter: { lat: number, lng: number } | null = null;
  @Input() categories: SearchCategory[] = [];
  
  @Output() requestShowNearby = new EventEmitter<void>();
  @Output() requestHideNearby = new EventEmitter<void>();
  @Output() requestAddBulk = new EventEmitter<any[]>();
  @Output() requestNearbySaved = new EventEmitter<void>();
  @Output() nearbyfound = new EventEmitter<any[]>();
  @Output() locationSelected = new EventEmitter<any>();
  @Output() triggerMyLoc = new EventEmitter<void>();
  @Output() requestdelete = new EventEmitter<number>();
  @Output() requestadd = new EventEmitter<any>();
  @Output() requestDeleteAll = new EventEmitter<void>();
  @Output()requestshowall=new EventEmitter<void>();
  @Output() requesthideall=new EventEmitter<void>();
  @Output() requestSingleView=new EventEmitter<any>();
  @Output() fileDataReady = new EventEmitter<any[]>();
  @Output() requestCategoryFilter = new EventEmitter<string>();
  
  searchControl = new FormControl('');
  suggestions: any[] = [];
  uploadedlocations: any[] = [];
  radiusmeters=5000;
  isLoading = false;
  referenceReady = false;
  nearbyReference: 'current' | 'search' = 'current';
  userLat: number | null = null;
  userLon: number | null = null;

  constructor(
    private mapService: Map,
    private notifier: Notification,
    private cd: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.mapService.getUploadedLocations().subscribe((dbLocations: any[]) => {
      if (dbLocations && dbLocations.length > 0) {
        this.uploadedlocations = dbLocations;
      }
    });
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition((pos) => {
        this.userLat = pos.coords.latitude;
        this.userLon = pos.coords.longitude;
        this.referenceReady = true;

      });
    }
    this.searchControl.valueChanges.pipe(
      debounceTime(300),
      distinctUntilChanged(),
      switchMap(query => {
        if (typeof query === 'string' && query.length > 2) {
          return this.mapService.getSuggestions(query, this.userLat || undefined, this.userLon || undefined);
        }
        return [];
      })
    ).subscribe((results) => {
      this.suggestions = results;
    });

 }
 ngOnChanges(changes: SimpleChanges) {
    if (changes['incominglocation'] && this.incominglocation) {
      const label = LocationUtils.getName(this.incominglocation);
      if (label) this.searchControl.setValue(label, { emitEvent: false });
    }
    if (changes['searchCenter'] && this.searchCenter) {
      this.nearbyReference = 'search';

  }
  }
onLocateMe() {this.triggerMyLoc.emit();}
onshowall(){this.requestshowall.emit();}
onhideall(){this.requesthideall.emit();}
onselectsaved(savedLoc:any){this.requestSingleView.emit(savedLoc);}
onOptionSelect(location: any) {this.emitLocation(location);}
ondelete(id:number){this.requestdelete.emit(id);}
onShowAllNearby() {this.requestShowNearby.emit();}
onHideAllNearby() {this.requestHideNearby.emit();}
onAddAllNearby() {
  if (this.nearbylist && this.nearbylist.length > 0) {
    this.requestAddBulk.emit(this.nearbylist);
   }
}
onDeleteAllSaved() {
    if (this.locationlist.length === 0) return;
    if (confirm('Are you sure you want to delete ALL saved locations? This cannot be undone.')) {
      this.requestDeleteAll.emit();
    }
  }
 onsavecurrent(){
  if(this.incominglocation){
   this.requestadd.emit(this.incominglocation);
   }else{
    alert("select a location on map first");
    }
  }
  onNearSaved() {
  this.requestNearbySaved.emit();
}
  private handleError(err: any) {
    setTimeout(() => {
      this.isLoading = false;
  console.error(err);
  this.notifier.error("An error occurred. Check console.");    
    },0);
}

private startLoading() {
    this.isLoading = true;
    this.cd.detectChanges();
  }
  
  private stopLoading() {
    this.isLoading = false;
    this.cd.detectChanges(); 
  }

onfilter(categoryQuery: string) {
    if (this.uploadedlocations.length > 0) {
      this.requestCategoryFilter.emit(categoryQuery);
      return;
    }
    //  this.requestCategoryFilter.emit(categoryQuery);

    this.nearbyfound.emit([]); 
    const standardizedTerm = LocationUtils.normalizeCategory(categoryQuery);
    const nominatimQueryMap: Record<string, string> = {
      'place of worship': 'temple', 
      'temple': 'temple',   
      'bus_station': 'bus stop',       
      'fuel': 'petrol bunk',  
      'gas station': 'petrol bunk',         
      'cinema': 'cinema theatre',
      'theatre': 'cinema theatre',
      'hospital': 'hospital',
      'school': 'school',
      'bank': 'bank',
      'bank & atm': 'bank'               
    };
    const searchQuery = nominatimQueryMap[standardizedTerm] ?? categoryQuery;

    let searchObservable;
    if (this.searchCenter) {
      this.startLoading();
      searchObservable = this.mapService.searchNearBy(this.searchCenter.lat, this.searchCenter.lng, searchQuery);
    } 
    else if (this.incominglocation) {
      const name = LocationUtils.getName(this.incominglocation);
      if (!name) return;
      this.startLoading();
      const cityname = name.split(',')[0];

      searchObservable = this.mapService.searchBestMatch(`${searchQuery} in ${cityname}`, 20);
    }
    else {
      this.notifier.show("Please select a Saved Location or click 'Locate Me'.");
      return;
      
    }

    if (searchObservable) {
      searchObservable.pipe(finalize(() => this.stopLoading())).subscribe({
          next: (results: any[]) => {
            const cleanresults = results.filter((item: any) => !item.display_name?.toLowerCase().includes('blood bank') );
            if (cleanresults.length === 0) {
              this.notifier.show(`No ${standardizedTerm}s found nearby.`);
              return;
            }
            this.processAndEmitResults(cleanresults, standardizedTerm);
          },
          error: (err) => this.handleError(err)
        });
    }
  } 

  
  private processAndEmitResults(items: any[], category: string) {
    const formatted = items.map((item: any) => ({
      id: Date.now() + Math.random(),
      name: item.display_name.split(',')[0],
      address: item.display_name,
      lat: parseFloat(item.lat),
      lng: parseFloat(item.lon),
      type: category
    }));
    this.nearbyfound.emit(formatted);
  }
  onManualSearch() {
    const query = this.searchControl.value;
    if (!query) return;
    this.startLoading();
    this.recursivSearch(query);
  }
  recursivSearch(query: string) {
    this.mapService.searchBestMatch(query).subscribe({
      next: (results) => {  
        if (results && results.length > 0) {    
            this.stopLoading();
            this.emitLocation(results[0]);      
        } else {
          if(query.includes(',')){
            const newquery=query.substring(query.indexOf(',')+1).trim();
            console.log("Retrying with",  newquery);
            this.recursivSearch(newquery);
          }
          else{
           this.stopLoading();
            this.notifier.error("Location not found. Try a different name.");
          }  
        }
      },
      error: () => {
        this.stopLoading();
        this.handleError("Search connection failed");
      }
    });
  }

  
  private emitLocation(location: any) {    
    this.incominglocation = location;
    this.referenceReady = true;    
    if(location.display_name){
    const shortName = location.display_name.split(',')[0];
    this.searchControl.setValue(shortName, { emitEvent: false });    
    }    
    this.locationSelected.emit(location);
  }

  onfileupload(event: any) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.name.endsWith('.json')) {
      this.notifier.error('Please upload a JSON file');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result as string);
        if (!Array.isArray(parsed)) {
          this.notifier.error('File must contain an array of locations');
          return;
        }
      
        const validLocations = parsed.filter(loc => LocationUtils.getCoords(loc) !== null);
        if (validLocations.length === 0) {
           this.notifier.error("No valid coordinates found in this file.");
           return;
        }
        this.uploadedlocations = validLocations;
        this.fileDataReady.emit(validLocations);        
      } catch (e) {
        this.notifier.error('Invalid JSON file');
      }
    };
    reader.readAsText(file);
    event.target.value = '';
  }

clearUploads() {
  this.uploadedlocations = []; 
  this.nearbyfound.emit([]);  
  const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    if (fileInput) fileInput.value = '';
  this.notifier.show("Uploaded locations cleared.");
}
}
