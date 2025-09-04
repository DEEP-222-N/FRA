"use client"

import { useEffect, useState, useRef, useCallback } from "react"
import dynamic from "next/dynamic"
import { initLeaflet, cleanupMap } from "@/lib/leaflet-utils"

// Initialize Leaflet with proper configuration
if (typeof window !== 'undefined') {
  initLeaflet()
}

// Dynamically import Leaflet components with proper SSR handling
const MapContainer = dynamic(
  () => import("react-leaflet").then((mod) => {
    return mod.MapContainer
  }),
  { 
    ssr: false,
    loading: () => (
      <div className="h-full w-full flex items-center justify-center">
        <div className="animate-pulse">Loading map...</div>
      </div>
    )
  }
)

const TileLayer = dynamic(
  () => import("react-leaflet").then((mod) => mod.TileLayer),
  { ssr: false }
)

const Rectangle = dynamic(
  () => import("react-leaflet").then((mod) => mod.Rectangle),
  { 
    ssr: false,
    loading: () => null
  }
)

const Popup = dynamic(
  () => import("react-leaflet").then((mod) => mod.Popup),
  { ssr: false }
)

const mockFRARegions = [
  {
    id: "region_001",
    bounds: [
      [23.2, 77.3],
      [23.4, 77.6],
    ], // Madhya Pradesh region
    pattaHolder: "Ramesh Kumar Bhil",
    ownershipType: "Individual Forest Rights (IFR)",
    claimType: "IFR",
    village: "Khargone",
    district: "Bhopal",
    state: "Madhya Pradesh",
    area: 2.5,
    status: "Approved",
    tribalGroup: "Bhil",
    landFertilityScore: 0.78,
    soilFertilityIndex: "High",
    irrigationFacility: "Moderate",
    cattleGrazingIndex: 0.62,
    pattaNumber: "MP/IFR/2024/001",
    applicationDate: "2024-01-15",
    approvalDate: "2024-03-20",
    surveyNumber: "Survey-123",
    documents: ["Land_Survey_Report.pdf", "Tribal_Certificate.pdf", "Application_Form.pdf"],
  },
  {
    id: "region_002",
    bounds: [
      [23.8, 91.8],
      [24.1, 92.1],
    ], // Tripura region
    pattaHolder: "Tripura Tribal Council",
    ownershipType: "Community Rights (CR)",
    claimType: "CR",
    village: "Agartala",
    district: "West Tripura",
    state: "Tripura",
    area: 15.8,
    status: "Pending",
    tribalGroup: "Tripuri",
    landFertilityScore: 0.65,
    soilFertilityIndex: "Medium",
    irrigationFacility: "Limited",
    cattleGrazingIndex: 0.45,
    pattaNumber: "TR/CR/2024/001",
    applicationDate: "2024-02-20",
    documents: ["Community_Application.pdf", "Village_Resolution.pdf"],
  },
  {
    id: "region_003",
    bounds: [
      [20.8, 85.0],
      [21.1, 85.3],
    ], // Odisha region
    pattaHolder: "Kondh Forest Committee",
    ownershipType: "Community Forest Resource (CFR)",
    claimType: "CFR",
    village: "Rayagada",
    district: "Khordha",
    state: "Odisha",
    area: 45.2,
    status: "Approved",
    tribalGroup: "Kondh",
    landFertilityScore: 0.85,
    soilFertilityIndex: "High",
    irrigationFacility: "Good",
    cattleGrazingIndex: 0.72,
    pattaNumber: "OD/CFR/2024/001",
    applicationDate: "2024-01-10",
    approvalDate: "2024-02-15",
    documents: ["Forest_Management_Plan.pdf", "CFR_Certificate.pdf", "Boundary_Survey.pdf"],
  },
  {
    id: "region_004",
    bounds: [
      [18.0, 78.9],
      [18.3, 79.2],
    ], // Telangana region
    pattaHolder: "Lakshmi Devi Gond",
    ownershipType: "Individual Forest Rights (IFR)",
    claimType: "IFR",
    village: "Warangal",
    district: "Hyderabad",
    state: "Telangana",
    area: 1.8,
    status: "Restricted",
    tribalGroup: "Gond",
    landFertilityScore: 0.45,
    soilFertilityIndex: "Low",
    irrigationFacility: "None",
    cattleGrazingIndex: 0.25,
    pattaNumber: "TG/IFR/2024/002",
    applicationDate: "2024-03-05",
    documents: ["Rejection_Notice.pdf"],
  },
  {
    id: "region_005",
    bounds: [
      [22.5, 88.2],
      [22.8, 88.5],
    ], // No claim region
    pattaHolder: null,
    ownershipType: "No Claim Filed",
    claimType: "No Claim",
    village: "Sundarbans",
    district: "South 24 Parganas",
    state: "West Bengal",
    area: 12.3,
    status: "No Claim",
    tribalGroup: null,
    landFertilityScore: 0.55,
    soilFertilityIndex: "Medium",
    irrigationFacility: "Seasonal",
    cattleGrazingIndex: 0.35,
    documents: [],
  },
]

const getStatusColor = (status) => {
  switch (status) {
    case "Approved":
      return "#16a34a" // Green
    case "Pending":
      return "#eab308" // Yellow
    case "Restricted":
      return "#dc2626" // Red
    case "No Claim":
      return "#3b82f6" // Blue
    default:
      return "#6b7280" // Gray
  }
}

const getSuggestedSchemes = (region) => {
  const schemes = []

  if (region.landFertilityScore > 0.6) {
    schemes.push({
      name: "PM-Kisan",
      description: "Individual claim with good land fertility suitable for direct farmer support.",
      eligible: true,
    })
  }

  if (region.irrigationFacility === "Limited" || region.irrigationFacility === "None") {
    schemes.push({
      name: "Jal Jeevan Mission (JJM)",
      description: "Limited irrigation facilities indicate water access improvement is needed.",
      eligible: true,
    })
  }

  if (region.tribalGroup && region.status === "Approved") {
    schemes.push({
      name: "Pradhan Mantri Aadi Adarsh Gram Yojana (PMAAGY)",
      description: "Approved tribal claim eligible for model village development.",
      eligible: true,
    })
  }

  if (region.soilFertilityIndex === "Low" || region.soilFertilityIndex === "Medium") {
    schemes.push({
      name: "National Mission on Sustainable Agriculture (NMSA)",
      description: "Soil fertility improvement needed for sustainable agriculture.",
      eligible: true,
    })
  }

  schemes.push({
    name: "PMAY-G (Pradhan Mantri Awas Yojana – Gramin)",
    description: "Rural housing scheme for eligible tribal families.",
    eligible: region.tribalGroup !== null,
  })

  schemes.push({
    name: "PMGSY (Pradhan Mantri Gram Sadak Yojana)",
    description: "Rural road connectivity for remote tribal areas.",
    eligible: true,
  })

  return schemes
}

export default function FRAAtlasMap({ activeLayers, filters, onClaimClick, useSatellite = true }) {
  const [map, setMap] = useState(null)
  const [bounds, setBounds] = useState(null)
  const [selectedRegion, setSelectedRegion] = useState(null)
  const mapRef = useRef(null)
  const isMounted = useRef(true)

  const handleMapReady = useCallback((mapInstance) => {
    if (isMounted.current) {
      mapRef.current = mapInstance
      setMap(mapInstance)
      
      // Store the original remove method
      const originalRemove = mapInstance.remove;
      
      // Override the remove method to clean up properly
      mapInstance.remove = function() {
        if (this._layers) {
          Object.keys(this._layers).forEach(layerId => {
            const layer = this._layers[layerId];
            if (layer._path) {
              layer._path.remove();
            }
            if (layer._icon) {
              layer._icon.remove();
            }
            if (layer._shadow) {
              layer._shadow.remove();
            }
          });
        }
        
        // Call the original remove method
        originalRemove.call(this);
      };
    }
  }, [])

  // Set initial bounds to show all regions
  useEffect(() => {
    if (mockFRARegions.length > 0) {
      const allBounds = mockFRARegions.map((region) => region.bounds)
      const newBounds = allBounds.flat()
      if (isMounted.current) {
        setBounds(newBounds)
      }
    }

    // Cleanup function
    return () => {
      isMounted.current = false;
      
      const cleanupLeaflet = () => {
        if (!mapRef.current) return;
        
        try {
          // Remove all event listeners
          mapRef.current.off();
          
          // Remove all layers
          mapRef.current.eachLayer(layer => {
            if (layer.remove) layer.remove();
          });
          
          // Remove the map instance
          mapRef.current.remove();
          
          // Additional cleanup for any remaining Leaflet elements
          if (typeof window !== 'undefined') {
            // Clean up any remaining Leaflet elements
            const cleanupElements = [
              '.leaflet-marker-icon',
              '.leaflet-marker-shadow',
              '.leaflet-tile',
              '.leaflet-popup',
              '.leaflet-tooltip',
              '.leaflet-marker-pane',
              '.leaflet-shadow-pane',
              '.leaflet-overlay-pane',
              '.leaflet-tooltip-pane',
              '.leaflet-popup-pane',
              '.leaflet-control-container',
              '.leaflet-pane',
              '.leaflet-zoom-box',
              '.leaflet-image-layer',
              '.leaflet-layer',
              '.leaflet-tile-container',
              '.leaflet-objects-pane',
              '.leaflet-marker-pane',
              '.leaflet-shadow-pane',
              '.leaflet-overlay-pane',
              '.leaflet-tooltip-pane',
              '.leaflet-popup-pane',
              '.leaflet-map-pane',
              '.leaflet-tile-pane',
              '.leaflet-zoom-box',
              'div.leaflet-container',
            ];
            
            cleanupElements.forEach(selector => {
              document.querySelectorAll(selector).forEach(el => {
                try {
                  el.remove();
                } catch (e) {
                  // Ignore errors
                }
              });
            });
            
            // Force garbage collection if available
            if (window.gc) {
              window.gc();
            }
          }
          
        } catch (error) {
          console.error('Error during map cleanup:', error);
        } finally {
          // Clear the reference
          mapRef.current = null;
          setMap(null);
        }
      };
      
      // Run cleanup on next tick to ensure all React updates are processed
      setTimeout(cleanupLeaflet, 0);
    }
  }, [])

  const filterRegions = (regions) => {
    return regions.filter((region) => {
      if (filters.state !== "All States" && region.state !== filters.state) return false
      if (filters.district !== "All Districts" && region.district !== filters.district) return false
      if (filters.village && !region.village.toLowerCase().includes(filters.village.toLowerCase())) return false
      if (filters.tribalGroup !== "All Tribal Groups" && region.tribalGroup !== filters.tribalGroup) return false
      return true
    })
  }

  if (typeof window === 'undefined') {
    return <div className="h-full w-full flex items-center justify-center">Loading map...</div>
  }

  const filteredRegions = filterRegions(mockFRARegions)

  return (
    <div className="h-full w-full relative">
      <MapContainer
        center={[20.5937, 78.9629]}
        zoom={5}
        style={{ height: "100%", width: "100%" }}
        whenCreated={handleMapReady}
        zoomControl={false}
      >
        <TileLayer
          url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
          attribution="Tiles &copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics, and the GIS User Community"
        />

        {filteredRegions.map((region) => {
          const statusColor = getStatusColor(region.status)

          return (
            <Rectangle
              key={region.id}
              bounds={region.bounds}
              pathOptions={{
                fillColor: statusColor,
                fillOpacity: 0.4,
                color: statusColor,
                weight: 3,
                opacity: 0.8,
              }}
              eventHandlers={{
                click: () => {
                  const enhancedClaim = {
                    ...region,
                    suggestedSchemes: getSuggestedSchemes(region),
                  }
                  onClaimClick(enhancedClaim)
                },
              }}
            />
          )
        })}
      </MapContainer>
    </div>
  )
}
