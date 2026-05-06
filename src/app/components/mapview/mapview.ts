import { Component, Input, OnChanges, SimpleChanges, AfterViewInit, EventEmitter, Output, OnDestroy } from '@angular/core';
import { Map } from '../../services/map';
import { LocationUtils } from '../../utils/location.utils';
import { SearchCategory } from '../../model/location.model';
@Component({
  selector: 'app-mapview',
  standalone: false,
  templateUrl: './mapview.html',
  styleUrl: './mapview.css',
})
export class Mapview implements AfterViewInit, OnDestroy, OnChanges {
  @Input() allocations: any[] = [];
  @Input() locationData: any;
  @Input() userTrigger: number = 0;
  @Input() categories: SearchCategory[] = [];
  @Input() trashedList: any[] = [];
  
  @Output() mapclick = new EventEmitter<any>();
  @Output() requestRestore = new EventEmitter<number>();
  @Output() requestAddCategory = new EventEmitter<string>();
  @Output() requestDeleteCategory = new EventEmitter<string>();
  @Output() requestPermanentDeleteLoc = new EventEmitter<number>();
  @Output() requestPermanentDeleteCat = new EventEmitter<string>();
  @Output() requestEmptyTrash = new EventEmitter<'locations' | 'categories'>();

  private map: any;
  private marker: any;
  private markerslayer: any;
  private userMarker: any;

  private L: any;
  private icons: any = {};
  private streetLayer: any;
  private satelliteLayer: any;
  private terrainLayer: any;
  private labelLayer: any;
  private baselayer: any;
  private labellayer: any;

  isshowsettings = false;
  currentstyle: string = 'street';
  currenttheme: string = 'light';
  showlabels: boolean = true;
  scrollZoomEnabled: boolean = true;
  private resizeObserver: ResizeObserver | null = null;

  constructor(private mapService: Map) {}
  trashTab: 'locations' | 'categories' = 'locations';
ngOnChanges(changes: SimpleChanges) {
    if (changes['locationData'] && this.locationData && this.map) {
      this.updateMarker(this.locationData);
    }
    
    if (changes['userTrigger'] && this.userTrigger > 0 && this.map) {
      this.locateUser();
    }
    
    if (changes['allocations'] && this.map) {
      const prev = changes['allocations'].previousValue;
      const curr = changes['allocations'].currentValue;

      if (prev && curr && JSON.stringify(prev) === JSON.stringify(curr)) {
        return;
      }

      this.rendermarkers(true); 
    }
  }

  async ngAfterViewInit() {
    this.L = await import('leaflet');
    (window as any).L = this.L;
    await import('leaflet.markercluster');
    this.initIcons();
    this.initMap();
    const mapDiv = document.getElementById('map');

    if (mapDiv) {
      this.resizeObserver = new ResizeObserver(() => {
        if (this.map) {
          requestAnimationFrame(() => {
            this.map.invalidateSize();
          });
        }
      });
      this.resizeObserver.observe(mapDiv);
    }
  }

  ngOnDestroy() {
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
    }
    if (this.map) {
      this.map.remove();
    }
  }

  private initIcons() {
    const shadowUrl = 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png';
    const iconBase = { shadowUrl, iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34] };
    this.icons = {
      black: this.L.icon({ ...iconBase, iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-black.png' }),
      green: this.L.icon({ ...iconBase, iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-green.png' }),
      red: this.L.icon({ ...iconBase, iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-red.png' })
    };
  }

  private initMap() {
    this.map = this.L.map('map', {
      center: [20.59, 78.96],
      zoom: 5,
      minZoom: 3,
      maxZoom: 19, 
      scrollWheelZoom: this.scrollZoomEnabled
    });
    (window as any).leafletMap = this.map;

   
    this.streetLayer = this.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 20, maxNativeZoom: 19 });
    this.satelliteLayer = this.L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', { maxZoom: 20, maxNativeZoom: 18 });
    this.terrainLayer = this.L.tileLayer('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', { maxZoom: 20, maxNativeZoom: 17 }); 
    this.labelLayer = this.L.tileLayer('https://{s}.basemaps.cartocdn.com/light_only_labels/{z}/{x}/{y}{r}.png', { maxZoom: 20, maxNativeZoom: 19 });

    this.applystyle();

    this.markerslayer = this.L.markerClusterGroup({
       disableClusteringAtZoom: 18,
       spiderfyOnMaxZoom: true
    });
    this.map.addLayer(this.markerslayer);

    this.map.on('click', (e: any) => {
      const lat = e.latlng.lat;
      const lng = e.latlng.lng;

      this.mapService.getreversegeocode(lat, lng).subscribe((data: any) => {
        this.updateMarker(data);
        this.mapclick.emit(data);
      });
    });

    this.locateUser();
    this.rendermarkers();
  }

  private createPopupContent(loc: any): string {
    const title = LocationUtils.getName(loc);
    const address = LocationUtils.getAddress(loc);
    const coords = LocationUtils.getCoords(loc);
    const dirLink = `https://www.google.com/maps/dir/?api=1&destination=${coords?.lat},${coords?.lng}`;
    return `
      <div style="font-family: Roboto, sans-serif; font-size: 11px; min-width: 150px;">
         <b style="font-size: 12px;">${title}</b>
         <br>
         <span style="color: #555;">${address}</span>
         <br>
         <a href="${dirLink}" target="_blank" style="color: #d93025; text-decoration: none; font-weight: bold; margin-top: 8px; display: inline-block;">
            Get Directions
         </a>
      </div>
    `;
  }

private rendermarkers(shouldZoom: boolean = true) {
    if (!this.markerslayer) return;
    this.markerslayer.clearLayers();
    
    const markersArray = this.allocations
      .map(loc => {
        const coords = LocationUtils.getCoords(loc);
        if (!coords) return null;
        const icon = loc.markercolor === 'green' ? this.icons.green : this.icons.black;
        const marker = this.L.marker([coords.lat, coords.lng], { icon })
          .bindPopup(this.createPopupContent(loc));

        marker.on('click', (e: any) => {
          this.mapclick.emit(loc);
          marker.openPopup();
        });

        marker.on('mouseover', function (ev: any) {
          marker.openPopup();
        });
        
        return marker;
      })
      .filter((maarker: any) => maarker !== null);

    if (markersArray.length > 0) {
      this.markerslayer.addLayers(markersArray);
      
      if (shouldZoom) {
        this.map.fitBounds(this.markerslayer.getBounds(), { 
            padding: [50, 50],
            maxZoom: 16 
        });
      }
    }
  }

  private updateMarker(data: any) {
    const coords = LocationUtils.getCoords(data);
    if (!coords) return;

    const currentZoom = this.map.getZoom();
    const targetZoom = Math.max(currentZoom, 16);
    
    this.map.flyTo([coords.lat, coords.lng], targetZoom, {
      animate: true,
      duration: 1.0,
      easeLinearity: 0.25
    });
    if (this.marker) this.map.removeLayer(this.marker);

    this.marker = this.L.marker([coords.lat, coords.lng],
      {
        icon: this.icons.red,
        draggable: true
      }).addTo(this.map);

    this.marker.on('dragend', (event: any) => {
      const newLatLng = event.target.getLatLng();
      this.marker.bindPopup("Fetching new address...").openPopup();
      this.mapService.getreversegeocode(newLatLng.lat, newLatLng.lng).subscribe((newData: any) => {
        const updatedLoc = {
          ...data,
          ...newData,
          lat: newLatLng.lat,
          lon: newLatLng.lng,
          display_name: newData.display_name || "Pinned Location"
        };
        const newPopupContent = this.createPopupContent(updatedLoc);
        this.marker.setPopupContent(newPopupContent);
        this.mapclick.emit(updatedLoc); 
      });
    });

    const safedata = { ...data, address: (typeof data.address === 'object') ? data.display_name : data.address };
    let popupContent = this.createPopupContent(safedata);
    setTimeout(() => {
      if (data.extratags?.wikipedia) {
        this.marker.bindPopup(`${popupContent}<br><i>Loading image...</i>`).openPopup();
        this.mapService.getplacephoto(data.extratags.wikipedia).subscribe((imageUrl: string | null) => {
          if (imageUrl) popupContent += `<br><img src="${imageUrl}" class="popup-image"/>`;
          this.marker.setPopupContent(popupContent);
        });
      } else {
        this.marker.bindPopup(popupContent).openPopup();
      }
    }, 100);

  }

  private locateUser() {
    this.map.locate({ setView: true, maxZoom: 19, enableHighAccuracy: true });
    this.map.on('locationfound', (e: any) => {
      if (this.userMarker) this.map.removeLayer(this.userMarker);
      this.userMarker = this.L.circleMarker(e.latlng, { radius: 8, fillColor: '#3388ff', color: 'white', fillOpacity: 1 }).addTo(this.map).bindPopup("Current location");

      this.mapService.getreversegeocode(e.latitude, e.longitude).subscribe((data: any) => {
        const myLoc = { ...data, lat: e.latitude, lon: e.longitude, name: "My Location" };
        this.updateMarker(myLoc);
        this.mapclick.emit(myLoc);
      });
    });
  }
  onRestore(id: number) { this.requestRestore.emit(id); }

onAddCategory(label: string) { this.requestAddCategory.emit(label); }

onDeleteCategory(label: string) { this.requestDeleteCategory.emit(label); }
hasDeletedCategories(): boolean {
  return this.categories.some(cat => cat.isDeleted);
}

  togglesettings() {
    this.isshowsettings = !this.isshowsettings;
  }
  
  toggleScrollZoom() {
    if (this.scrollZoomEnabled) {
      this.map.scrollWheelZoom.enable();
    } else {
      this.map.scrollWheelZoom.disable();
    }
  }

  getDeletedCategories() {
  return this.categories.filter(cat => cat.isDeleted);
}

hasItemsInActiveTab(): boolean {
  if (this.trashTab === 'locations') return this.trashedList.length > 0;
  return this.getDeletedCategories().length > 0;
}

onRestoreAll() {
  if (this.trashTab === 'locations') {
    this.trashedList.forEach(loc => this.requestRestore.emit(loc.id));
  } else {
    this.getDeletedCategories().forEach(cat => this.requestAddCategory.emit(cat.label));
  }
}

onPermanentDeleteLoc(id: number) {
  this.requestPermanentDeleteLoc.emit(id);
}

onPermanentDeleteCat(label: string) {
  this.requestPermanentDeleteCat.emit(label);
}

onPermanentDeleteAll() {
  const type = this.trashTab === 'locations' ? 'locations' : 'categories';
  this.requestEmptyTrash.emit(this.trashTab);
}
  
  applystyle() {
    if (!this.map) return;
        if (this.baselayer) {
      this.map.removeLayer(this.baselayer);
    }
    if (this.labellayer) {
      this.map.removeLayer(this.labellayer);
    }
    switch (this.currentstyle) {
      case 'street':
        if (this.currenttheme === 'light') {
          this.baselayer = this.streetLayer;
          this.baselayer.addTo(this.map);
          return;
        }
        if (this.currenttheme === 'dark') {
          this.baselayer = this.L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_nolabels/{z}/{x}/{y}{r}.png', { maxZoom: 20, maxNativeZoom: 19 });
          this.baselayer.addTo(this.map);
          this.labellayer = this.L.tileLayer('https://{s}.basemaps.cartocdn.com/light_only_labels/{z}/{x}/{y}{r}.png', { maxZoom: 20, maxNativeZoom: 19 });
          this.labellayer.addTo(this.map);
          return;
        }
        break;
      case 'satellite':
        this.baselayer = this.satelliteLayer;
        this.baselayer.addTo(this.map);
        return;
      case 'hybrid':
        this.baselayer = this.satelliteLayer;
        this.baselayer.addTo(this.map);

        if (this.showlabels) {
          this.labellayer = this.labelLayer;
          this.labellayer.addTo(this.map);
        }
        return;
      case 'terrain':
        this.baselayer = this.terrainLayer;
        this.baselayer.addTo(this.map);
        if (this.showlabels) {
          this.labellayer = this.labelLayer;
          this.labellayer.addTo(this.map);
        }
        return;
    }
  }
}