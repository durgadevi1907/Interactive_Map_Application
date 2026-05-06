# Interactive Map Component

A reusable Angular + Leaflet based Interactive Map Component developed for integration into an enterprise low-code/no-code platform.

The component provides map rendering, route navigation, geolocation support, nearby location filtering, dynamic marker management, and customizable map styles. It was designed as a modular non-standalone Angular component to support seamless integration into template-driven applications.

---

# Features

- Interactive map rendering using Leaflet.js
- Location search using Nominatim Geocoding API
- Multiple map styles — Street, Satellite, Terrain
- Nearby location filtering using Haversine distance calculations
- Dynamic location management using JSON Server
- Upload and Filter custom location data (JSON)
- Dynamic marker popups with location details
- Dynamic map updates without page refresh
- Responsive Angular Material UI
- Reusable non-standalone Angular component architecture
- Configurable and integration-friendly design

---

# Technologies Used

| Category | Technologies |
|---|---|
| Frontend | Angular, TypeScript, HTML5, CSS3 |
| UI Components | Angular Material |
| Mapping | Leaflet.js, OpenStreetMap |
| APIs | Nominatim Geocoding API, OSRM Routing API |

---

# Component Architecture

The project was designed as a reusable Angular component intended for integration into a low-code/no-code platform.

The component supports:

- Dynamic data binding
- Modular frontend architecture
- Configurable map rendering
- API integration
- Nearby location filtering
- Dynamic marker management
- Integration into template-driven applications

---

# Project Structure

```text
src/
 ├── app/
 │    ├── components/
 │    │     ├── mapview/
 │    │     └── sidebar/
 │    │
 │    ├── model/
 │    ├── services/
 │    └── utils/
 │
 ├── styles.css
 └── main.ts
```

---

# Installation & Setup

## Prerequisites

- Node.js (v16 or above)
- Angular CLI

Install Angular CLI:

```bash
npm install -g @angular/cli
```

## Clone Repository

```bash
git clone https://github.com/durgadevi1907/Interactive_Map_Application.git
```

## Navigate to Project Folder

```bash
cd Interactive_Map_Application
```

## Install Dependencies

```bash
npm install
```

## Run Application

```bash
ng serve
```

## Open in Browser

```text
http://localhost:4200
```

---

# Functional Modules

## Map View Module

- Interactive Leaflet map rendering
- Marker management
- Route overlays
- Dynamic layer updates
- Multiple map themes

## Sidebar Module

- Location search inputs
- Nearby location filtering
- Saved locations management
- JSON upload handling
- Dynamic user interactions

## Services Module

- Nominatim geocoding integration
- Notification handling
- API communication layer

## Utility Module

- Haversine distance calculations
- Coordinate extraction utilities
- Location normalization
- Filtering helper functions

---

# Key Concepts Implemented

- Component-based Angular architecture
- Reusable frontend component development
- REST API integration
- Local storage state management
- Geospatial distance calculations
- Modular frontend structure
- Integration-ready component design

---

# Future Enhancements

- User authentication
- Database integration
- Real-time traffic updates
- Marker clustering optimization
- Location sharing
- Weather integration


---

# Screenshots
# Mapview

![Map View](screenshots/mapview.jpeg)
# Map settings panel
![Map View](screenshots/mapsettings.jpeg)
# Searching
![Map View](screenshots/mapview2.jpeg)
# Mapstyles
![Map View](screenshots/map_styles.jpeg)
# save location
![Map View](screenshots/save_locations.jpeg)
# Nearby Filter based on category and marker clustering
![Map View](screenshots/nearby_and_marker_clustering.jpeg)




---

# Author

**Durgadevi**


Software Developer | Angular Developer | Python & Data Analytics Learner

---

# License

This project was developed for educational and learning purposes.