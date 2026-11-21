/**
 * Normalized GeoJSON FeatureCollection of Bengaluru Urban Flooding Locations
 * Extracted directly from Bits2wave_Data.zip:
 * - BBMP Low Lying Areas.kml (129 raw -> 128 valid Point features; 1 record with 'nan,nan' skipped)
 * - Flood Prone Locations Map.kml (70 raw -> 70 valid Point features)
 * - Map of Locations Vulnerable to Flooding in....kml (200 raw -> 200 valid Point features with Ward/Zone metadata)
 *
 * Total Valid Features: 398
 */

export const BENGALURU_FLOOD_LOCATIONS_SKIPPED = [
  {
    "source_file": "BBMP Low Lying Areas.kml",
    "source_id": "bbmp_low_lying_areas",
    "placemark_id": "lowlying_locations.83",
    "object_id": 83,
    "name": "KARAMCHAND LAYOUT NEAR KARIYANNA PALYA",
    "raw_coordinates": "nan,nan",
    "reason": "Missing or NaN coordinates in raw KML (<coordinates>nan,nan</coordinates>)"
  }
];

export const BENGALURU_FLOOD_LOCATIONS = {
  "type": "FeatureCollection",
  "metadata": {
    "title": "Bengaluru Urban Flooding Locations (BBMP & KGIS)",
    "total_raw_records": 399,
    "valid_feature_count": 398,
    "skipped_record_count": 1,
    "crs": "EPSG:4326",
    "bounds": {
      "minLon": 77.47808,
      "maxLon": 77.763192,
      "minLat": 12.857844,
      "maxLat": 13.110278
    },
    "sources": {
      "BBMP Low Lying Areas.kml": {
        "total": 129,
        "valid": 128,
        "skipped": 1,
        "bounds": {
          "minLon": 77.481959,
          "maxLon": 77.763192,
          "minLat": 12.857844,
          "maxLat": 13.107285
        }
      },
      "Flood Prone Locations Map.kml": {
        "total": 70,
        "valid": 70,
        "skipped": 0,
        "bounds": {
          "minLon": 77.482736,
          "maxLon": 77.682264,
          "minLat": 12.87097,
          "maxLat": 13.048408
        }
      },
      "Map of Locations Vulnerable to Flooding in....kml": {
        "total": 200,
        "valid": 200,
        "skipped": 0,
        "bounds": {
          "minLon": 77.47808,
          "maxLon": 77.746844,
          "minLat": 12.867499,
          "maxLat": 13.110278
        }
      }
    }
  },
  "features": [
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_1",
      "properties": {
        "id": "bbmp_low_lying_areas_1",
        "object_id": 1,
        "placemark_id": "lowlying_locations.1",
        "name": "Gurudarshan Layout,Near Doddabommasandra",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.559324,
          13.071537
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_2",
      "properties": {
        "id": "bbmp_low_lying_areas_2",
        "object_id": 2,
        "placemark_id": "lowlying_locations.2",
        "name": "Devi Nagara",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.573025,
          13.052073
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_3",
      "properties": {
        "id": "bbmp_low_lying_areas_3",
        "object_id": 3,
        "placemark_id": "lowlying_locations.3",
        "name": "JRD Tata Nagar",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.573364,
          13.055279
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_4",
      "properties": {
        "id": "bbmp_low_lying_areas_4",
        "object_id": 4,
        "placemark_id": "lowlying_locations.4",
        "name": "Bhadrappa Layout, Nagashettihalli",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.573961,
          13.048669
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_5",
      "properties": {
        "id": "bbmp_low_lying_areas_5",
        "object_id": 5,
        "placemark_id": "lowlying_locations.5",
        "name": "Someshwara Nagar",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.579297,
          13.092327
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_6",
      "properties": {
        "id": "bbmp_low_lying_areas_6",
        "object_id": 6,
        "placemark_id": "lowlying_locations.6",
        "name": "EWS working colony 3rd stage",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.582441,
          13.093543
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_7",
      "properties": {
        "id": "bbmp_low_lying_areas_7",
        "object_id": 7,
        "placemark_id": "lowlying_locations.7",
        "name": "Attur, Near Dairy Circle",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.568995,
          13.107285
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_8",
      "properties": {
        "id": "bbmp_low_lying_areas_8",
        "object_id": 8,
        "placemark_id": "lowlying_locations.8",
        "name": "Balaji Layout, Near Tata Nagar",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.576472,
          13.05401
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_9",
      "properties": {
        "id": "bbmp_low_lying_areas_9",
        "object_id": 9,
        "placemark_id": "lowlying_locations.9",
        "name": "Shankrappa Layout,MAruthi nagar",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.605114,
          13.103662
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_10",
      "properties": {
        "id": "bbmp_low_lying_areas_10",
        "object_id": 10,
        "placemark_id": "lowlying_locations.10",
        "name": "Kempapura",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.60481,
          13.048485
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_11",
      "properties": {
        "id": "bbmp_low_lying_areas_11",
        "object_id": 11,
        "placemark_id": "lowlying_locations.11",
        "name": "Mariyanna Palya",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.615372,
          13.051319
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_12",
      "properties": {
        "id": "bbmp_low_lying_areas_12",
        "object_id": 12,
        "placemark_id": "lowlying_locations.12",
        "name": "Telecom layout,Ashwathnagar",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.634656,
          13.055844
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_13",
      "properties": {
        "id": "bbmp_low_lying_areas_13",
        "object_id": 13,
        "placemark_id": "lowlying_locations.13",
        "name": "Sanguruvanahalli",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.540867,
          12.990867
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_14",
      "properties": {
        "id": "bbmp_low_lying_areas_14",
        "object_id": 14,
        "placemark_id": "lowlying_locations.14",
        "name": "8TH CROSS 6TH BLOCK SANKARAPPA GARDEN ,RAJAJINAGAR",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.552533,
          12.981399
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_15",
      "properties": {
        "id": "bbmp_low_lying_areas_15",
        "object_id": 15,
        "placemark_id": "lowlying_locations.15",
        "name": "BHAKSHI GARDEN",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.566055,
          12.96843
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_16",
      "properties": {
        "id": "bbmp_low_lying_areas_16",
        "object_id": 16,
        "placemark_id": "lowlying_locations.16",
        "name": "SANJEEVAPPA GARDEN",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.558805,
          13.028223
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_17",
      "properties": {
        "id": "bbmp_low_lying_areas_17",
        "object_id": 17,
        "placemark_id": "lowlying_locations.17",
        "name": "NAGANNA NAGAR,NEAR BINNIY MILL ROAD",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.568751,
          12.967097
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_18",
      "properties": {
        "id": "bbmp_low_lying_areas_18",
        "object_id": 18,
        "placemark_id": "lowlying_locations.18",
        "name": "KANTEERAVA NAGARA",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.541546,
          13.019605
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_19",
      "properties": {
        "id": "bbmp_low_lying_areas_19",
        "object_id": 19,
        "placemark_id": "lowlying_locations.19",
        "name": "KAMALANAGAR",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.557861,
          13.022687
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_20",
      "properties": {
        "id": "bbmp_low_lying_areas_20",
        "object_id": 20,
        "placemark_id": "lowlying_locations.20",
        "name": "12th cross gubbanalayout industrial area",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.555546,
          12.978705
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_21",
      "properties": {
        "id": "bbmp_low_lying_areas_21",
        "object_id": 21,
        "placemark_id": "lowlying_locations.21",
        "name": "SARVABHOUMA NAGAR-WARD NO 131 NAYANDHALLI",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.526379,
          12.950779
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_22",
      "properties": {
        "id": "bbmp_low_lying_areas_22",
        "object_id": 22,
        "placemark_id": "lowlying_locations.22",
        "name": "14TH CROSS P&T COLONY,CHOLARPALYA",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.547741,
          12.991323
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_23",
      "properties": {
        "id": "bbmp_low_lying_areas_23",
        "object_id": 23,
        "placemark_id": "lowlying_locations.23",
        "name": "1ST MAIN 8TH CROSS N.R.GARDEN,CHOLARPALYA",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.543553,
          12.992941
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_24",
      "properties": {
        "id": "bbmp_low_lying_areas_24",
        "object_id": 24,
        "placemark_id": "lowlying_locations.24",
        "name": "MUDALPALYA",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.531387,
          13.014327
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_25",
      "properties": {
        "id": "bbmp_low_lying_areas_25",
        "object_id": 25,
        "placemark_id": "lowlying_locations.25",
        "name": "METRO LAYOUT-WARD NO 131,NEAR NAYANDHALLI",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.530224,
          12.965437
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_26",
      "properties": {
        "id": "bbmp_low_lying_areas_26",
        "object_id": 26,
        "placemark_id": "lowlying_locations.26",
        "name": "bismillanagar",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.603111,
          12.926952
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_27",
      "properties": {
        "id": "bbmp_low_lying_areas_27",
        "object_id": 27,
        "placemark_id": "lowlying_locations.27",
        "name": "rudrappa garden",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.547572,
          12.956324
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_28",
      "properties": {
        "id": "bbmp_low_lying_areas_28",
        "object_id": 28,
        "placemark_id": "lowlying_locations.28",
        "name": "samrudhinagar",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.546893,
          12.952625
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_29",
      "properties": {
        "id": "bbmp_low_lying_areas_29",
        "object_id": 29,
        "placemark_id": "lowlying_locations.29",
        "name": "silkboardjunction",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.559872,
          12.896674
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_30",
      "properties": {
        "id": "bbmp_low_lying_areas_30",
        "object_id": 30,
        "placemark_id": "lowlying_locations.30",
        "name": "SARVABHOUMA NAGAR-WARD NO 131 NAYANDHALLI",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.526379,
          12.950779
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_31",
      "properties": {
        "id": "bbmp_low_lying_areas_31",
        "object_id": 31,
        "placemark_id": "lowlying_locations.31",
        "name": "SOMESHWARA COLONY NEAR SILK BOARD JUNCTION",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.615996,
          12.915518
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_32",
      "properties": {
        "id": "bbmp_low_lying_areas_32",
        "object_id": 32,
        "placemark_id": "lowlying_locations.32",
        "name": "MARUTHI NAGAR, SANKRAPPA LAYOUT",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.628961,
          12.917843
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_33",
      "properties": {
        "id": "bbmp_low_lying_areas_33",
        "object_id": 33,
        "placemark_id": "lowlying_locations.33",
        "name": "VENKATAREDDY NAGAR,SIDDAPURA",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.596505,
          12.948752
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_34",
      "properties": {
        "id": "bbmp_low_lying_areas_34",
        "object_id": 34,
        "placemark_id": "lowlying_locations.34",
        "name": "VITTALA NAGAR , NEAR KEMPEGOWDANAGAR",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.542285,
          12.953108
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_35",
      "properties": {
        "id": "bbmp_low_lying_areas_35",
        "object_id": 35,
        "placemark_id": "lowlying_locations.35",
        "name": "MARUTHI NAGARA ,NEAR BAPUJI NAGARA",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.538396,
          12.955497
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_36",
      "properties": {
        "id": "bbmp_low_lying_areas_36",
        "object_id": 36,
        "placemark_id": "lowlying_locations.36",
        "name": "RANGANATHA LAYOUT,BHEL CIRCLE",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.535384,
          12.947511
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_37",
      "properties": {
        "id": "bbmp_low_lying_areas_37",
        "object_id": 37,
        "placemark_id": "lowlying_locations.37",
        "name": "PWD QUARTERS NEAR WISLSON GARDEN",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.597968,
          12.948594
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_38",
      "properties": {
        "id": "bbmp_low_lying_areas_38",
        "object_id": 38,
        "placemark_id": "lowlying_locations.38",
        "name": "ASHWINI LAYOUT",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.62919,
          12.940539
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_39",
      "properties": {
        "id": "bbmp_low_lying_areas_39",
        "object_id": 39,
        "placemark_id": "lowlying_locations.39",
        "name": "EJIPURA",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.627296,
          12.943109
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_40",
      "properties": {
        "id": "bbmp_low_lying_areas_40",
        "object_id": 40,
        "placemark_id": "lowlying_locations.40",
        "name": "LAKSHMAN RAO NAGARA",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.614683,
          12.949079
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_41",
      "properties": {
        "id": "bbmp_low_lying_areas_41",
        "object_id": 41,
        "placemark_id": "lowlying_locations.41",
        "name": "Kengunta,Near Mallathalli",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.499259,
          12.959254
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_42",
      "properties": {
        "id": "bbmp_low_lying_areas_42",
        "object_id": 42,
        "placemark_id": "lowlying_locations.42",
        "name": "Sri Hari layout",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.494171,
          12.957438
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_43",
      "properties": {
        "id": "bbmp_low_lying_areas_43",
        "object_id": 43,
        "placemark_id": "lowlying_locations.43",
        "name": "Near Vidyanikethan School",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.488698,
          12.956032
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_44",
      "properties": {
        "id": "bbmp_low_lying_areas_44",
        "object_id": 44,
        "placemark_id": "lowlying_locations.44",
        "name": "Vinayaka Layout,Near Nagarabhavi",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.514889,
          12.964788
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_45",
      "properties": {
        "id": "bbmp_low_lying_areas_45",
        "object_id": 45,
        "placemark_id": "lowlying_locations.45",
        "name": "Bandemata-Near Kengeri",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.488522,
          12.913138
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_46",
      "properties": {
        "id": "bbmp_low_lying_areas_46",
        "object_id": 46,
        "placemark_id": "lowlying_locations.46",
        "name": "Janapriya Apartments,Near Rajarajeshwari Temple",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.508905,
          12.927633
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_47",
      "properties": {
        "id": "bbmp_low_lying_areas_47",
        "object_id": 47,
        "placemark_id": "lowlying_locations.47",
        "name": "Kenchenahalli",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.509445,
          12.930472
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_48",
      "properties": {
        "id": "bbmp_low_lying_areas_48",
        "object_id": 48,
        "placemark_id": "lowlying_locations.48",
        "name": "Shivanna Layout,Near Halagevaddarahalli",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.51902,
          12.920464
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_49",
      "properties": {
        "id": "bbmp_low_lying_areas_49",
        "object_id": 49,
        "placemark_id": "lowlying_locations.49",
        "name": "BRINDAVAN NAGAR",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.55458,
          13.034625
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_50",
      "properties": {
        "id": "bbmp_low_lying_areas_50",
        "object_id": 50,
        "placemark_id": "lowlying_locations.50",
        "name": "CHICKKABIDRIKAL",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.490517,
          13.044566
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_51",
      "properties": {
        "id": "bbmp_low_lying_areas_51",
        "object_id": 51,
        "placemark_id": "lowlying_locations.51",
        "name": "ANJANA NAGARA ,NEAR ANJANEYA TEMPLE (WARD NO 72)",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.481959,
          12.988674
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_52",
      "properties": {
        "id": "bbmp_low_lying_areas_52",
        "object_id": 52,
        "placemark_id": "lowlying_locations.52",
        "name": "BYRAVESHWARA NAGARA , HAGGANAHALLI",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.504201,
          12.989322
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_53",
      "properties": {
        "id": "bbmp_low_lying_areas_53",
        "object_id": 53,
        "placemark_id": "lowlying_locations.53",
        "name": "CHOWDESHWARINAGAR,RAJIV GANDHI CIRCLE ,LAGGERE",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.526952,
          13.009711
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_54",
      "properties": {
        "id": "bbmp_low_lying_areas_54",
        "object_id": 54,
        "placemark_id": "lowlying_locations.54",
        "name": "KALIKA NAGARA MAIN ROAD (WARD NO 41)",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.491958,
          13.009936
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_55",
      "properties": {
        "id": "bbmp_low_lying_areas_55",
        "object_id": 55,
        "placemark_id": "lowlying_locations.55",
        "name": "KOTTIGEPALYA",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.512042,
          12.98597
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_56",
      "properties": {
        "id": "bbmp_low_lying_areas_56",
        "object_id": 56,
        "placemark_id": "lowlying_locations.56",
        "name": "RUKMINI NAGARA NEAR MAGADI ROAD (WARD NO 73)",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.493881,
          13.041586
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_57",
      "properties": {
        "id": "bbmp_low_lying_areas_57",
        "object_id": 57,
        "placemark_id": "lowlying_locations.57",
        "name": "SHIVANANDANAGARA",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.495142,
          13.006781
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_58",
      "properties": {
        "id": "bbmp_low_lying_areas_58",
        "object_id": 58,
        "placemark_id": "lowlying_locations.58",
        "name": "KALLAPA LAYOUT NEAR BASAVANAGARA",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.6869,
          12.96784
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_59",
      "properties": {
        "id": "bbmp_low_lying_areas_59",
        "object_id": 59,
        "placemark_id": "lowlying_locations.59",
        "name": "TALA KAVERI LAYOUT NEAR HAL AIRPORT",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.686208,
          12.960494
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_60",
      "properties": {
        "id": "bbmp_low_lying_areas_60",
        "object_id": 60,
        "placemark_id": "lowlying_locations.60",
        "name": "SJR DENTAL COLLEGE MAIN ROAD",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.703029,
          12.948996
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_61",
      "properties": {
        "id": "bbmp_low_lying_areas_61",
        "object_id": 61,
        "placemark_id": "lowlying_locations.61",
        "name": "GANDHIPURAM NEAR WHITE FIELD",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.755935,
          12.971316
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_62",
      "properties": {
        "id": "bbmp_low_lying_areas_62",
        "object_id": 62,
        "placemark_id": "lowlying_locations.62",
        "name": "UDAYANAGARA NEAR A NARAYANPURA",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.675599,
          12.990081
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_63",
      "properties": {
        "id": "bbmp_low_lying_areas_63",
        "object_id": 63,
        "placemark_id": "lowlying_locations.63",
        "name": "PAI LAYOUT",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.668829,
          12.991415
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_64",
      "properties": {
        "id": "bbmp_low_lying_areas_64",
        "object_id": 64,
        "placemark_id": "lowlying_locations.64",
        "name": "CHINAPPA LAYOUT",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.685587,
          12.985366
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_65",
      "properties": {
        "id": "bbmp_low_lying_areas_65",
        "object_id": 65,
        "placemark_id": "lowlying_locations.65",
        "name": "GARUDACHARPLAYA BASAVANAGARA",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.719487,
          12.986618
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_66",
      "properties": {
        "id": "bbmp_low_lying_areas_66",
        "object_id": 66,
        "placemark_id": "lowlying_locations.66",
        "name": "PASTTANDUR AGRAHARA NEAR ITPL",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.735077,
          12.974947
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_67",
      "properties": {
        "id": "bbmp_low_lying_areas_67",
        "object_id": 67,
        "placemark_id": "lowlying_locations.67",
        "name": "SAI BABA ASHRAM KADUGODI",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.754159,
          13.001554
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_68",
      "properties": {
        "id": "bbmp_low_lying_areas_68",
        "object_id": 68,
        "placemark_id": "lowlying_locations.68",
        "name": "PATTALAMMA LAYOUT NEAR KADUGODI",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.759073,
          12.998829
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_69",
      "properties": {
        "id": "bbmp_low_lying_areas_69",
        "object_id": 69,
        "placemark_id": "lowlying_locations.69",
        "name": "SIDDHARTHA LAYOUT KADUGODI",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.763192,
          12.997007
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_70",
      "properties": {
        "id": "bbmp_low_lying_areas_70",
        "object_id": 70,
        "placemark_id": "lowlying_locations.70",
        "name": "TRIVENI NAGAR NEAR KR PURAM",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.719902,
          13.023151
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_71",
      "properties": {
        "id": "bbmp_low_lying_areas_71",
        "object_id": 71,
        "placemark_id": "lowlying_locations.71",
        "name": "KRISHNANAGARA , NEAR CHIKKADEVSANDRA",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.706548,
          13.005344
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_72",
      "properties": {
        "id": "bbmp_low_lying_areas_72",
        "object_id": 72,
        "placemark_id": "lowlying_locations.72",
        "name": "VINAYAKA LAYOUT NEAR BASAVANAPURA MAIN ROAD",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.706673,
          13.014299
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_73",
      "properties": {
        "id": "bbmp_low_lying_areas_73",
        "object_id": 73,
        "placemark_id": "lowlying_locations.73",
        "name": "HOYSALANAGARA KR PURA",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.665983,
          13.017243
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_74",
      "properties": {
        "id": "bbmp_low_lying_areas_74",
        "object_id": 74,
        "placemark_id": "lowlying_locations.74",
        "name": "RR LAYOUT NEAR VIJNANAPURA",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.675809,
          13.011501
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_75",
      "properties": {
        "id": "bbmp_low_lying_areas_75",
        "object_id": 75,
        "placemark_id": "lowlying_locations.75",
        "name": "DR AMBEDKAR NAGAR NEAR VIJNANAPURA",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.686649,
          13.015196
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_76",
      "properties": {
        "id": "bbmp_low_lying_areas_76",
        "object_id": 76,
        "placemark_id": "lowlying_locations.76",
        "name": "ABBAREDDY LAYOUT ,VIJNANA NAGARA",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.680829,
          12.980353
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_77",
      "properties": {
        "id": "bbmp_low_lying_areas_77",
        "object_id": 77,
        "placemark_id": "lowlying_locations.77",
        "name": "Vaddara palya, Near Hennur Bande",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.644374,
          13.04011
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_78",
      "properties": {
        "id": "bbmp_low_lying_areas_78",
        "object_id": 78,
        "placemark_id": "lowlying_locations.78",
        "name": "BHUVANESHWARI NAGARA WARD NO 15",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.507982,
          13.042979
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_79",
      "properties": {
        "id": "bbmp_low_lying_areas_79",
        "object_id": 79,
        "placemark_id": "lowlying_locations.79",
        "name": "BAGALKUNTE( L NARSIMHAYA LAYOUT)",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.503017,
          13.064251
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_80",
      "properties": {
        "id": "bbmp_low_lying_areas_80",
        "object_id": 80,
        "placemark_id": "lowlying_locations.80",
        "name": "KEMPEGOWDANAGAR",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.510646,
          13.045112
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_81",
      "properties": {
        "id": "bbmp_low_lying_areas_81",
        "object_id": 81,
        "placemark_id": "lowlying_locations.81",
        "name": "NELEGADARANAHALLI",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.502142,
          13.033632
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_82",
      "properties": {
        "id": "bbmp_low_lying_areas_82",
        "object_id": 82,
        "placemark_id": "lowlying_locations.82",
        "name": "SHIVAPURA KERE NEAR NTTF",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.505858,
          13.026011
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_84",
      "properties": {
        "id": "bbmp_low_lying_areas_84",
        "object_id": 84,
        "placemark_id": "lowlying_locations.84",
        "name": "SHAMPURA SLUM",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.613497,
          13.022821
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_85",
      "properties": {
        "id": "bbmp_low_lying_areas_85",
        "object_id": 85,
        "placemark_id": "lowlying_locations.85",
        "name": "BASAVANNA NAGARA NEAR KADUGODANAHALLI",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.619731,
          13.019739
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_86",
      "properties": {
        "id": "bbmp_low_lying_areas_86",
        "object_id": 86,
        "placemark_id": "lowlying_locations.86",
        "name": "THAMMANA LAYOUT NEAR LINGARAJAPURA,",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.628758,
          13.009947
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_87",
      "properties": {
        "id": "bbmp_low_lying_areas_87",
        "object_id": 87,
        "placemark_id": "lowlying_locations.87",
        "name": "MUNIREDDY PALYA",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.601026,
          13.007065
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_88",
      "properties": {
        "id": "bbmp_low_lying_areas_88",
        "object_id": 88,
        "placemark_id": "lowlying_locations.88",
        "name": "CHINAPPA GARDEN",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.6026,
          13.002968
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_89",
      "properties": {
        "id": "bbmp_low_lying_areas_89",
        "object_id": 89,
        "placemark_id": "lowlying_locations.89",
        "name": "AMBEDKAR NAGAR NEAR BYAPPANAHALLI",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.640502,
          12.988099
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_90",
      "properties": {
        "id": "bbmp_low_lying_areas_90",
        "object_id": 90,
        "placemark_id": "lowlying_locations.90",
        "name": "BANDAPPA COLONY , NEAR NEW BYAPPANAHALLI",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.640679,
          12.984318
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_91",
      "properties": {
        "id": "bbmp_low_lying_areas_91",
        "object_id": 91,
        "placemark_id": "lowlying_locations.91",
        "name": "CAMBRIDGE LAYOUT",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.62667,
          12.97329
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_92",
      "properties": {
        "id": "bbmp_low_lying_areas_92",
        "object_id": 92,
        "placemark_id": "lowlying_locations.92",
        "name": "BHARATHI NAGARA",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.611414,
          12.987921
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_93",
      "properties": {
        "id": "bbmp_low_lying_areas_93",
        "object_id": 93,
        "placemark_id": "lowlying_locations.93",
        "name": "RAJIV GANDHI COLONY ,NEAR QUEENS ROAD",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.601206,
          12.989232
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_94",
      "properties": {
        "id": "bbmp_low_lying_areas_94",
        "object_id": 94,
        "placemark_id": "lowlying_locations.94",
        "name": "MURUGESHPALYA",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.655992,
          12.956135
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_95",
      "properties": {
        "id": "bbmp_low_lying_areas_95",
        "object_id": 95,
        "placemark_id": "lowlying_locations.95",
        "name": "SRINIVAGILU TANK BED LAYOUT",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.636726,
          12.936238
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_96",
      "properties": {
        "id": "bbmp_low_lying_areas_96",
        "object_id": 96,
        "placemark_id": "lowlying_locations.96",
        "name": "SHANTHI NAGARA",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.599551,
          12.956486
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_97",
      "properties": {
        "id": "bbmp_low_lying_areas_97",
        "object_id": 97,
        "placemark_id": "lowlying_locations.97",
        "name": "SAMPANGI RAMA NAGARA",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.592226,
          12.972939
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_98",
      "properties": {
        "id": "bbmp_low_lying_areas_98",
        "object_id": 98,
        "placemark_id": "lowlying_locations.98",
        "name": "SEETHAPPA LAYOUT NEAR RABINDRANATH TAGORE LAYOUT",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.603767,
          13.033872
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_99",
      "properties": {
        "id": "bbmp_low_lying_areas_99",
        "object_id": 99,
        "placemark_id": "lowlying_locations.99",
        "name": "BAMBOO BAZAR",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.603824,
          12.992651
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_100",
      "properties": {
        "id": "bbmp_low_lying_areas_100",
        "object_id": 100,
        "placemark_id": "lowlying_locations.100",
        "name": "munireddypalya anekappa block",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.594439,
          13.013126
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_101",
      "properties": {
        "id": "bbmp_low_lying_areas_101",
        "object_id": 101,
        "placemark_id": "lowlying_locations.101",
        "name": "SHANKAR NAGAR",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.571187,
          13.031118
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_102",
      "properties": {
        "id": "bbmp_low_lying_areas_102",
        "object_id": 102,
        "placemark_id": "lowlying_locations.102",
        "name": "Govindapura,Nesar Nagavara",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.615025,
          13.033684
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_103",
      "properties": {
        "id": "bbmp_low_lying_areas_103",
        "object_id": 103,
        "placemark_id": "lowlying_locations.103",
        "name": "ILLIYAS NAGAR KUMARSWAMY LAYOUT",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.569786,
          12.90583
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_104",
      "properties": {
        "id": "bbmp_low_lying_areas_104",
        "object_id": 104,
        "placemark_id": "lowlying_locations.104",
        "name": "MUNISUBBAREDDY LAYOUT HONGASANDRA",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.62847,
          12.898934
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_105",
      "properties": {
        "id": "bbmp_low_lying_areas_105",
        "object_id": 105,
        "placemark_id": "lowlying_locations.105",
        "name": "AMBEDKAR COLONY NEAR HONGASANDRA",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.628147,
          12.892687
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_106",
      "properties": {
        "id": "bbmp_low_lying_areas_106",
        "object_id": 106,
        "placemark_id": "lowlying_locations.106",
        "name": "MICO LAYOUT",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.626956,
          12.887503
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_107",
      "properties": {
        "id": "bbmp_low_lying_areas_107",
        "object_id": 107,
        "placemark_id": "lowlying_locations.107",
        "name": "ROYQAL MERIDIAN LAYOUT",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.624363,
          12.887586
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_108",
      "properties": {
        "id": "bbmp_low_lying_areas_108",
        "object_id": 108,
        "placemark_id": "lowlying_locations.108",
        "name": "VISHWA PRIYA NAGARA NEAR BEGUR MAIN RAOD",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.629051,
          12.882051
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_109",
      "properties": {
        "id": "bbmp_low_lying_areas_109",
        "object_id": 109,
        "placemark_id": "lowlying_locations.109",
        "name": "BEGUR KERE AREA",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.624941,
          12.876405
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_110",
      "properties": {
        "id": "bbmp_low_lying_areas_110",
        "object_id": 110,
        "placemark_id": "lowlying_locations.110",
        "name": "SUBASH NAGARA",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.639541,
          12.869882
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_111",
      "properties": {
        "id": "bbmp_low_lying_areas_111",
        "object_id": 111,
        "placemark_id": "lowlying_locations.111",
        "name": "GARVE BHAVI PALYA",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.63798,
          12.894441
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_112",
      "properties": {
        "id": "bbmp_low_lying_areas_112",
        "object_id": 112,
        "placemark_id": "lowlying_locations.112",
        "name": "PARAPPAN AGRAHARA",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.661159,
          12.880294
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_113",
      "properties": {
        "id": "bbmp_low_lying_areas_113",
        "object_id": 113,
        "placemark_id": "lowlying_locations.113",
        "name": "G K LAYOUT",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.660327,
          12.873697
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_114",
      "properties": {
        "id": "bbmp_low_lying_areas_114",
        "object_id": 114,
        "placemark_id": "lowlying_locations.114",
        "name": "KUDLU VILLAGE",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.657504,
          12.889427
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_115",
      "properties": {
        "id": "bbmp_low_lying_areas_115",
        "object_id": 115,
        "placemark_id": "lowlying_locations.115",
        "name": "B.T.R GARDEN LAYOUT",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.642364,
          12.888512
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_116",
      "properties": {
        "id": "bbmp_low_lying_areas_116",
        "object_id": 116,
        "placemark_id": "lowlying_locations.116",
        "name": "RAGHAVENDRA SLUM NEAR LAKSHMI LAYOUT",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.631708,
          12.890726
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_117",
      "properties": {
        "id": "bbmp_low_lying_areas_117",
        "object_id": 117,
        "placemark_id": "lowlying_locations.117",
        "name": "MUNIREDDY LAYOUT NEAR MANGAMMNAPALYA",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.637142,
          12.905057
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_118",
      "properties": {
        "id": "bbmp_low_lying_areas_118",
        "object_id": 118,
        "placemark_id": "lowlying_locations.118",
        "name": "VYSHYA BANK COLONY NEAR AREKERE",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.604285,
          12.88335
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_119",
      "properties": {
        "id": "bbmp_low_lying_areas_119",
        "object_id": 119,
        "placemark_id": "lowlying_locations.119",
        "name": "KRISHNA LAYOUT NEAR HULIMAVU KERE",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.605805,
          12.877822
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_120",
      "properties": {
        "id": "bbmp_low_lying_areas_120",
        "object_id": 120,
        "placemark_id": "lowlying_locations.120",
        "name": "BDA LAYOUT",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.591492,
          12.857844
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_121",
      "properties": {
        "id": "bbmp_low_lying_areas_121",
        "object_id": 121,
        "placemark_id": "lowlying_locations.121",
        "name": "PUTTENHALLI",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.58492,
          12.901192
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_122",
      "properties": {
        "id": "bbmp_low_lying_areas_122",
        "object_id": 122,
        "placemark_id": "lowlying_locations.122",
        "name": "ASHTA LAKSHMI LAYOUT ,PUTTENHALLI",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.586612,
          12.901839
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_123",
      "properties": {
        "id": "bbmp_low_lying_areas_123",
        "object_id": 123,
        "placemark_id": "lowlying_locations.123",
        "name": "GANAPATHPURA NEAR CHUNCHANGHATTA MAIN RAOD",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.57039,
          12.886308
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_124",
      "properties": {
        "id": "bbmp_low_lying_areas_124",
        "object_id": 124,
        "placemark_id": "lowlying_locations.124",
        "name": "HARI NAGAR NEAR KONANKUNTTE",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.575201,
          12.883297
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_125",
      "properties": {
        "id": "bbmp_low_lying_areas_125",
        "object_id": 125,
        "placemark_id": "lowlying_locations.125",
        "name": "VITTAL NAGAR NEAR ISRO LAYOUT,UTTARAHALLI",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.553865,
          12.902625
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_126",
      "properties": {
        "id": "bbmp_low_lying_areas_126",
        "object_id": 126,
        "placemark_id": "lowlying_locations.126",
        "name": "sanjaynagar",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.545009,
          12.917834
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_127",
      "properties": {
        "id": "bbmp_low_lying_areas_127",
        "object_id": 127,
        "placemark_id": "lowlying_locations.127",
        "name": "Yelechenahalli",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.571272,
          12.905651
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_128",
      "properties": {
        "id": "bbmp_low_lying_areas_128",
        "object_id": 128,
        "placemark_id": "lowlying_locations.128",
        "name": "Kanakanagar-Near kumaraswamylayout",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.571761,
          12.90248
        ]
      }
    },
    {
      "type": "Feature",
      "id": "bbmp_low_lying_areas_129",
      "properties": {
        "id": "bbmp_low_lying_areas_129",
        "object_id": 129,
        "placemark_id": "lowlying_locations.129",
        "name": "Dorakere",
        "category": "LOW_LYING_AREA",
        "source_dataset": "bbmp_low_lying_areas",
        "source_file": "BBMP Low Lying Areas.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.545712,
          12.903358
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_prone_locations_1",
      "properties": {
        "id": "flood_prone_locations_1",
        "object_id": 1,
        "placemark_id": "flood_prone_locations.1",
        "name": "Bhadrappa layout",
        "category": "FLOOD_PRONE_LOCATION",
        "source_dataset": "flood_prone_locations",
        "source_file": "Flood Prone Locations Map.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.57602,
          13.048408
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_prone_locations_2",
      "properties": {
        "id": "flood_prone_locations_2",
        "object_id": 2,
        "placemark_id": "flood_prone_locations.2",
        "name": "Sampangiram Nagar",
        "category": "FLOOD_PRONE_LOCATION",
        "source_dataset": "flood_prone_locations",
        "source_file": "Flood Prone Locations Map.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.57468,
          12.993629
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_prone_locations_3",
      "properties": {
        "id": "flood_prone_locations_3",
        "object_id": 3,
        "placemark_id": "flood_prone_locations.3",
        "name": "KEB Compound Maththikere",
        "category": "FLOOD_PRONE_LOCATION",
        "source_dataset": "flood_prone_locations",
        "source_file": "Flood Prone Locations Map.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.558617,
          13.036299
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_prone_locations_4",
      "properties": {
        "id": "flood_prone_locations_4",
        "object_id": 4,
        "placemark_id": "flood_prone_locations.4",
        "name": "Gubbanna Layout",
        "category": "FLOOD_PRONE_LOCATION",
        "source_dataset": "flood_prone_locations",
        "source_file": "Flood Prone Locations Map.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.555646,
          12.979209
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_prone_locations_5",
      "properties": {
        "id": "flood_prone_locations_5",
        "object_id": 5,
        "placemark_id": "flood_prone_locations.5",
        "name": "Minerva Mill",
        "category": "FLOOD_PRONE_LOCATION",
        "source_dataset": "flood_prone_locations",
        "source_file": "Flood Prone Locations Map.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.564464,
          12.979452
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_prone_locations_6",
      "properties": {
        "id": "flood_prone_locations_6",
        "object_id": 6,
        "placemark_id": "flood_prone_locations.6",
        "name": "Binny Mill Tank Area",
        "category": "FLOOD_PRONE_LOCATION",
        "source_dataset": "flood_prone_locations",
        "source_file": "Flood Prone Locations Map.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.568083,
          12.968746
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_prone_locations_7",
      "properties": {
        "id": "flood_prone_locations_7",
        "object_id": 7,
        "placemark_id": "flood_prone_locations.7",
        "name": "Binny Mill Tank Area",
        "category": "FLOOD_PRONE_LOCATION",
        "source_dataset": "flood_prone_locations",
        "source_file": "Flood Prone Locations Map.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.571703,
          12.97424
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_prone_locations_8",
      "properties": {
        "id": "flood_prone_locations_8",
        "object_id": 8,
        "placemark_id": "flood_prone_locations.8",
        "name": "Kamakshipalya Tank Slum Area",
        "category": "FLOOD_PRONE_LOCATION",
        "source_dataset": "flood_prone_locations",
        "source_file": "Flood Prone Locations Map.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.527091,
          12.988683
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_prone_locations_9",
      "properties": {
        "id": "flood_prone_locations_9",
        "object_id": 9,
        "placemark_id": "flood_prone_locations.9",
        "name": "Shivananda circle_Railway under pass",
        "category": "FLOOD_PRONE_LOCATION",
        "source_dataset": "flood_prone_locations",
        "source_file": "Flood Prone Locations Map.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.577829,
          12.987788
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_prone_locations_10",
      "properties": {
        "id": "flood_prone_locations_10",
        "object_id": 10,
        "placemark_id": "flood_prone_locations.10",
        "name": "Okalipuram Junction",
        "category": "FLOOD_PRONE_LOCATION",
        "source_dataset": "flood_prone_locations",
        "source_file": "Flood Prone Locations Map.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.56893,
          12.982687
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_prone_locations_11",
      "properties": {
        "id": "flood_prone_locations_11",
        "object_id": 11,
        "placemark_id": "flood_prone_locations.11",
        "name": "Mekhri circle",
        "category": "FLOOD_PRONE_LOCATION",
        "source_dataset": "flood_prone_locations",
        "source_file": "Flood Prone Locations Map.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.583793,
          13.016991
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_prone_locations_12",
      "properties": {
        "id": "flood_prone_locations_12",
        "object_id": 12,
        "placemark_id": "flood_prone_locations.12",
        "name": "Railway underbridge near Kino theatre",
        "category": "FLOOD_PRONE_LOCATION",
        "source_dataset": "flood_prone_locations",
        "source_file": "Flood Prone Locations Map.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.574868,
          12.984507
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_prone_locations_13",
      "properties": {
        "id": "flood_prone_locations_13",
        "object_id": 13,
        "placemark_id": "flood_prone_locations.13",
        "name": "Jagajeevan ram nagar",
        "category": "FLOOD_PRONE_LOCATION",
        "source_dataset": "flood_prone_locations",
        "source_file": "Flood Prone Locations Map.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.550679,
          12.965588
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_prone_locations_14",
      "properties": {
        "id": "flood_prone_locations_14",
        "object_id": 14,
        "placemark_id": "flood_prone_locations.14",
        "name": "Padarayan pura",
        "category": "FLOOD_PRONE_LOCATION",
        "source_dataset": "flood_prone_locations",
        "source_file": "Flood Prone Locations Map.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.549606,
          12.964563
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_prone_locations_15",
      "properties": {
        "id": "flood_prone_locations_15",
        "object_id": 15,
        "placemark_id": "flood_prone_locations.15",
        "name": "Cotton pete",
        "category": "FLOOD_PRONE_LOCATION",
        "source_dataset": "flood_prone_locations",
        "source_file": "Flood Prone Locations Map.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.565447,
          12.966685
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_prone_locations_16",
      "properties": {
        "id": "flood_prone_locations_16",
        "object_id": 16,
        "placemark_id": "flood_prone_locations.16",
        "name": "City Market Area",
        "category": "FLOOD_PRONE_LOCATION",
        "source_dataset": "flood_prone_locations",
        "source_file": "Flood Prone Locations Map.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.584138,
          12.965265
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_prone_locations_17",
      "properties": {
        "id": "flood_prone_locations_17",
        "object_id": 17,
        "placemark_id": "flood_prone_locations.17",
        "name": "Jayanagar 3rd Block LIC Colony",
        "category": "FLOOD_PRONE_LOCATION",
        "source_dataset": "flood_prone_locations",
        "source_file": "Flood Prone Locations Map.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.589531,
          12.929768
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_prone_locations_18",
      "properties": {
        "id": "flood_prone_locations_18",
        "object_id": 18,
        "placemark_id": "flood_prone_locations.18",
        "name": "Krishnappa Garden behind Byrasandra Tank D/s",
        "category": "FLOOD_PRONE_LOCATION",
        "source_dataset": "flood_prone_locations",
        "source_file": "Flood Prone Locations Map.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.598476,
          12.929943
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_prone_locations_19",
      "properties": {
        "id": "flood_prone_locations_19",
        "object_id": 19,
        "placemark_id": "flood_prone_locations.19",
        "name": "Wilson Garden Area up to Bannerghatta Road",
        "category": "FLOOD_PRONE_LOCATION",
        "source_dataset": "flood_prone_locations",
        "source_file": "Flood Prone Locations Map.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.597177,
          12.948034
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_prone_locations_20",
      "properties": {
        "id": "flood_prone_locations_20",
        "object_id": 20,
        "placemark_id": "flood_prone_locations.20",
        "name": "Arekempannahalli Area",
        "category": "FLOOD_PRONE_LOCATION",
        "source_dataset": "flood_prone_locations",
        "source_file": "Flood Prone Locations Map.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.593107,
          12.946265
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_prone_locations_21",
      "properties": {
        "id": "flood_prone_locations_21",
        "object_id": 21,
        "placemark_id": "flood_prone_locations.21",
        "name": "Marehahalli Tank",
        "category": "FLOOD_PRONE_LOCATION",
        "source_dataset": "flood_prone_locations",
        "source_file": "Flood Prone Locations Map.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.588436,
          12.915301
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_prone_locations_22",
      "properties": {
        "id": "flood_prone_locations_22",
        "object_id": 22,
        "placemark_id": "flood_prone_locations.22",
        "name": "Bismillanagar – Agencies",
        "category": "FLOOD_PRONE_LOCATION",
        "source_dataset": "flood_prone_locations",
        "source_file": "Flood Prone Locations Map.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.602199,
          12.925853
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_prone_locations_23",
      "properties": {
        "id": "flood_prone_locations_23",
        "object_id": 23,
        "placemark_id": "flood_prone_locations.23",
        "name": "Ejipura",
        "category": "FLOOD_PRONE_LOCATION",
        "source_dataset": "flood_prone_locations",
        "source_file": "Flood Prone Locations Map.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.63082,
          12.938392
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_prone_locations_24",
      "properties": {
        "id": "flood_prone_locations_24",
        "object_id": 24,
        "placemark_id": "flood_prone_locations.24",
        "name": "Koramangala Slum",
        "category": "FLOOD_PRONE_LOCATION",
        "source_dataset": "flood_prone_locations",
        "source_file": "Flood Prone Locations Map.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.627974,
          12.924817
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_prone_locations_25",
      "properties": {
        "id": "flood_prone_locations_25",
        "object_id": 25,
        "placemark_id": "flood_prone_locations.25",
        "name": "Cholurpalya",
        "category": "FLOOD_PRONE_LOCATION",
        "source_dataset": "flood_prone_locations",
        "source_file": "Flood Prone Locations Map.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.549051,
          12.97201
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_prone_locations_26",
      "properties": {
        "id": "flood_prone_locations_26",
        "object_id": 26,
        "placemark_id": "flood_prone_locations.26",
        "name": "Bapujinagar",
        "category": "FLOOD_PRONE_LOCATION",
        "source_dataset": "flood_prone_locations",
        "source_file": "Flood Prone Locations Map.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.539729,
          12.956771
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_prone_locations_27",
      "properties": {
        "id": "flood_prone_locations_27",
        "object_id": 27,
        "placemark_id": "flood_prone_locations.27",
        "name": "Sanjaya Gandhi Slum Area",
        "category": "FLOOD_PRONE_LOCATION",
        "source_dataset": "flood_prone_locations",
        "source_file": "Flood Prone Locations Map.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.592459,
          12.927233
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_prone_locations_28",
      "properties": {
        "id": "flood_prone_locations_28",
        "object_id": 28,
        "placemark_id": "flood_prone_locations.28",
        "name": "NGV to HSR Layout",
        "category": "FLOOD_PRONE_LOCATION",
        "source_dataset": "flood_prone_locations",
        "source_file": "Flood Prone Locations Map.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.620147,
          12.948554
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_prone_locations_29",
      "properties": {
        "id": "flood_prone_locations_29",
        "object_id": 29,
        "placemark_id": "flood_prone_locations.29",
        "name": "Shanthi Nagar",
        "category": "FLOOD_PRONE_LOCATION",
        "source_dataset": "flood_prone_locations",
        "source_file": "Flood Prone Locations Map.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.593239,
          12.954259
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_prone_locations_30",
      "properties": {
        "id": "flood_prone_locations_30",
        "object_id": 30,
        "placemark_id": "flood_prone_locations.30",
        "name": "Vidyapeeta circle",
        "category": "FLOOD_PRONE_LOCATION",
        "source_dataset": "flood_prone_locations",
        "source_file": "Flood Prone Locations Map.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.560866,
          12.933396
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_prone_locations_31",
      "properties": {
        "id": "flood_prone_locations_31",
        "object_id": 31,
        "placemark_id": "flood_prone_locations.31",
        "name": "Srinvas nagar",
        "category": "FLOOD_PRONE_LOCATION",
        "source_dataset": "flood_prone_locations",
        "source_file": "Flood Prone Locations Map.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.554778,
          12.935582
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_prone_locations_32",
      "properties": {
        "id": "flood_prone_locations_32",
        "object_id": 32,
        "placemark_id": "flood_prone_locations.32",
        "name": "KH Road",
        "category": "FLOOD_PRONE_LOCATION",
        "source_dataset": "flood_prone_locations",
        "source_file": "Flood Prone Locations Map.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.592032,
          12.955464
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_prone_locations_33",
      "properties": {
        "id": "flood_prone_locations_33",
        "object_id": 33,
        "placemark_id": "flood_prone_locations.33",
        "name": "Magadi Police station",
        "category": "FLOOD_PRONE_LOCATION",
        "source_dataset": "flood_prone_locations",
        "source_file": "Flood Prone Locations Map.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.55151,
          12.974491
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_prone_locations_34",
      "properties": {
        "id": "flood_prone_locations_34",
        "object_id": 34,
        "placemark_id": "flood_prone_locations.34",
        "name": "RPC layout",
        "category": "FLOOD_PRONE_LOCATION",
        "source_dataset": "flood_prone_locations",
        "source_file": "Flood Prone Locations Map.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.537898,
          12.962782
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_prone_locations_35",
      "properties": {
        "id": "flood_prone_locations_35",
        "object_id": 35,
        "placemark_id": "flood_prone_locations.35",
        "name": "Ghali Anjaneya temple road",
        "category": "FLOOD_PRONE_LOCATION",
        "source_dataset": "flood_prone_locations",
        "source_file": "Flood Prone Locations Map.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.541289,
          12.952727
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_prone_locations_36",
      "properties": {
        "id": "flood_prone_locations_36",
        "object_id": 36,
        "placemark_id": "flood_prone_locations.36",
        "name": "Brindavananagar below Matthikere Tank Market",
        "category": "FLOOD_PRONE_LOCATION",
        "source_dataset": "flood_prone_locations",
        "source_file": "Flood Prone Locations Map.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.555149,
          13.034809
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_prone_locations_37",
      "properties": {
        "id": "flood_prone_locations_37",
        "object_id": 37,
        "placemark_id": "flood_prone_locations.37",
        "name": "Shankarappa Garden Gopalapura",
        "category": "FLOOD_PRONE_LOCATION",
        "source_dataset": "flood_prone_locations",
        "source_file": "Flood Prone Locations Map.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.523011,
          12.921671
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_prone_locations_38",
      "properties": {
        "id": "flood_prone_locations_38",
        "object_id": 38,
        "placemark_id": "flood_prone_locations.38",
        "name": "Kamakshipalya Tank Slum Area",
        "category": "FLOOD_PRONE_LOCATION",
        "source_dataset": "flood_prone_locations",
        "source_file": "Flood Prone Locations Map.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.522042,
          12.992806
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_prone_locations_39",
      "properties": {
        "id": "flood_prone_locations_39",
        "object_id": 39,
        "placemark_id": "flood_prone_locations.39",
        "name": "Yeshwanthpur Railway station",
        "category": "FLOOD_PRONE_LOCATION",
        "source_dataset": "flood_prone_locations",
        "source_file": "Flood Prone Locations Map.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.550377,
          13.023777
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_prone_locations_40",
      "properties": {
        "id": "flood_prone_locations_40",
        "object_id": 40,
        "placemark_id": "flood_prone_locations.40",
        "name": "BEML Layout in RR Nagar",
        "category": "FLOOD_PRONE_LOCATION",
        "source_dataset": "flood_prone_locations",
        "source_file": "Flood Prone Locations Map.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.519661,
          12.907736
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_prone_locations_41",
      "properties": {
        "id": "flood_prone_locations_41",
        "object_id": 41,
        "placemark_id": "flood_prone_locations.41",
        "name": "Nayandahalli",
        "category": "FLOOD_PRONE_LOCATION",
        "source_dataset": "flood_prone_locations",
        "source_file": "Flood Prone Locations Map.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.524762,
          12.941093
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_prone_locations_42",
      "properties": {
        "id": "flood_prone_locations_42",
        "object_id": 42,
        "placemark_id": "flood_prone_locations.42",
        "name": "Kengeri Yellamma temple",
        "category": "FLOOD_PRONE_LOCATION",
        "source_dataset": "flood_prone_locations",
        "source_file": "Flood Prone Locations Map.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.482736,
          12.898912
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_prone_locations_43",
      "properties": {
        "id": "flood_prone_locations_43",
        "object_id": 43,
        "placemark_id": "flood_prone_locations.43",
        "name": "Bhovi Colony, near Sane Guruvanahalli Tank",
        "category": "FLOOD_PRONE_LOCATION",
        "source_dataset": "flood_prone_locations",
        "source_file": "Flood Prone Locations Map.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.676207,
          13.012097
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_prone_locations_44",
      "properties": {
        "id": "flood_prone_locations_44",
        "object_id": 44,
        "placemark_id": "flood_prone_locations.44",
        "name": "HAL Airport Road",
        "category": "FLOOD_PRONE_LOCATION",
        "source_dataset": "flood_prone_locations",
        "source_file": "Flood Prone Locations Map.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.682264,
          12.954504
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_prone_locations_45",
      "properties": {
        "id": "flood_prone_locations_45",
        "object_id": 45,
        "placemark_id": "flood_prone_locations.45",
        "name": "Sulthan Palya Main Road",
        "category": "FLOOD_PRONE_LOCATION",
        "source_dataset": "flood_prone_locations",
        "source_file": "Flood Prone Locations Map.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.604783,
          13.029909
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_prone_locations_46",
      "properties": {
        "id": "flood_prone_locations_46",
        "object_id": 46,
        "placemark_id": "flood_prone_locations.46",
        "name": "Pillappa Garden – Agencies",
        "category": "FLOOD_PRONE_LOCATION",
        "source_dataset": "flood_prone_locations",
        "source_file": "Flood Prone Locations Map.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.591178,
          13.025907
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_prone_locations_47",
      "properties": {
        "id": "flood_prone_locations_47",
        "object_id": 47,
        "placemark_id": "flood_prone_locations.47",
        "name": "Anandanagara",
        "category": "FLOOD_PRONE_LOCATION",
        "source_dataset": "flood_prone_locations",
        "source_file": "Flood Prone Locations Map.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.591312,
          13.031328
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_prone_locations_48",
      "properties": {
        "id": "flood_prone_locations_48",
        "object_id": 48,
        "placemark_id": "flood_prone_locations.48",
        "name": "Miller Tank,",
        "category": "FLOOD_PRONE_LOCATION",
        "source_dataset": "flood_prone_locations",
        "source_file": "Flood Prone Locations Map.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.598064,
          12.991994
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_prone_locations_49",
      "properties": {
        "id": "flood_prone_locations_49",
        "object_id": 49,
        "placemark_id": "flood_prone_locations.49",
        "name": "Miller Tank, Chinnappa Garden",
        "category": "FLOOD_PRONE_LOCATION",
        "source_dataset": "flood_prone_locations",
        "source_file": "Flood Prone Locations Map.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.602972,
          13.002206
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_prone_locations_50",
      "properties": {
        "id": "flood_prone_locations_50",
        "object_id": 50,
        "placemark_id": "flood_prone_locations.50",
        "name": "Saraswathipuram – Jogu Palya",
        "category": "FLOOD_PRONE_LOCATION",
        "source_dataset": "flood_prone_locations",
        "source_file": "Flood Prone Locations Map.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.63289,
          12.972383
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_prone_locations_51",
      "properties": {
        "id": "flood_prone_locations_51",
        "object_id": 51,
        "placemark_id": "flood_prone_locations.51",
        "name": "K R Garden",
        "category": "FLOOD_PRONE_LOCATION",
        "source_dataset": "flood_prone_locations",
        "source_file": "Flood Prone Locations Map.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.656156,
          12.954015
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_prone_locations_52",
      "properties": {
        "id": "flood_prone_locations_52",
        "object_id": 52,
        "placemark_id": "flood_prone_locations.52",
        "name": "Rudrappa Garden",
        "category": "FLOOD_PRONE_LOCATION",
        "source_dataset": "flood_prone_locations",
        "source_file": "Flood Prone Locations Map.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.617996,
          12.959964
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_prone_locations_53",
      "properties": {
        "id": "flood_prone_locations_53",
        "object_id": 53,
        "placemark_id": "flood_prone_locations.53",
        "name": "TV tower-Jaymahal extension",
        "category": "FLOOD_PRONE_LOCATION",
        "source_dataset": "flood_prone_locations",
        "source_file": "Flood Prone Locations Map.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.591904,
          13.008077
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_prone_locations_54",
      "properties": {
        "id": "flood_prone_locations_54",
        "object_id": 54,
        "placemark_id": "flood_prone_locations.54",
        "name": "hotel Chalukya Junction",
        "category": "FLOOD_PRONE_LOCATION",
        "source_dataset": "flood_prone_locations",
        "source_file": "Flood Prone Locations Map.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.588161,
          12.984499
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_prone_locations_55",
      "properties": {
        "id": "flood_prone_locations_55",
        "object_id": 55,
        "placemark_id": "flood_prone_locations.55",
        "name": "Dommlur",
        "category": "FLOOD_PRONE_LOCATION",
        "source_dataset": "flood_prone_locations",
        "source_file": "Flood Prone Locations Map.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.638739,
          12.960933
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_prone_locations_56",
      "properties": {
        "id": "flood_prone_locations_56",
        "object_id": 56,
        "placemark_id": "flood_prone_locations.56",
        "name": "Ulsoor",
        "category": "FLOOD_PRONE_LOCATION",
        "source_dataset": "flood_prone_locations",
        "source_file": "Flood Prone Locations Map.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.623968,
          12.981958
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_prone_locations_57",
      "properties": {
        "id": "flood_prone_locations_57",
        "object_id": 57,
        "placemark_id": "flood_prone_locations.57",
        "name": "DJ Halli",
        "category": "FLOOD_PRONE_LOCATION",
        "source_dataset": "flood_prone_locations",
        "source_file": "Flood Prone Locations Map.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.610288,
          13.009268
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_prone_locations_58",
      "properties": {
        "id": "flood_prone_locations_58",
        "object_id": 58,
        "placemark_id": "flood_prone_locations.58",
        "name": "KR circle Underpass",
        "category": "FLOOD_PRONE_LOCATION",
        "source_dataset": "flood_prone_locations",
        "source_file": "Flood Prone Locations Map.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.587323,
          12.975429
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_prone_locations_59",
      "properties": {
        "id": "flood_prone_locations_59",
        "object_id": 59,
        "placemark_id": "flood_prone_locations.59",
        "name": "Ashok Nagar ,museum road",
        "category": "FLOOD_PRONE_LOCATION",
        "source_dataset": "flood_prone_locations",
        "source_file": "Flood Prone Locations Map.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.604797,
          12.970776
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_prone_locations_60",
      "properties": {
        "id": "flood_prone_locations_60",
        "object_id": 60,
        "placemark_id": "flood_prone_locations.60",
        "name": "UB city road",
        "category": "FLOOD_PRONE_LOCATION",
        "source_dataset": "flood_prone_locations",
        "source_file": "Flood Prone Locations Map.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.596618,
          12.971329
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_prone_locations_61",
      "properties": {
        "id": "flood_prone_locations_61",
        "object_id": 61,
        "placemark_id": "flood_prone_locations.61",
        "name": "New Thippasandra",
        "category": "FLOOD_PRONE_LOCATION",
        "source_dataset": "flood_prone_locations",
        "source_file": "Flood Prone Locations Map.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.654143,
          12.972032
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_prone_locations_62",
      "properties": {
        "id": "flood_prone_locations_62",
        "object_id": 62,
        "placemark_id": "flood_prone_locations.62",
        "name": "Cox town",
        "category": "FLOOD_PRONE_LOCATION",
        "source_dataset": "flood_prone_locations",
        "source_file": "Flood Prone Locations Map.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.623408,
          12.995442
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_prone_locations_63",
      "properties": {
        "id": "flood_prone_locations_63",
        "object_id": 63,
        "placemark_id": "flood_prone_locations.63",
        "name": "Thippasandra",
        "category": "FLOOD_PRONE_LOCATION",
        "source_dataset": "flood_prone_locations",
        "source_file": "Flood Prone Locations Map.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.646811,
          12.973707
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_prone_locations_64",
      "properties": {
        "id": "flood_prone_locations_64",
        "object_id": 64,
        "placemark_id": "flood_prone_locations.64",
        "name": "Indiranagar 80ft road",
        "category": "FLOOD_PRONE_LOCATION",
        "source_dataset": "flood_prone_locations",
        "source_file": "Flood Prone Locations Map.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.647744,
          12.968873
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_prone_locations_65",
      "properties": {
        "id": "flood_prone_locations_65",
        "object_id": 65,
        "placemark_id": "flood_prone_locations.65",
        "name": "Pulakeshinagara",
        "category": "FLOOD_PRONE_LOCATION",
        "source_dataset": "flood_prone_locations",
        "source_file": "Flood Prone Locations Map.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.609904,
          12.996841
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_prone_locations_66",
      "properties": {
        "id": "flood_prone_locations_66",
        "object_id": 66,
        "placemark_id": "flood_prone_locations.66",
        "name": "Banaswadi",
        "category": "FLOOD_PRONE_LOCATION",
        "source_dataset": "flood_prone_locations",
        "source_file": "Flood Prone Locations Map.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.647129,
          13.011904
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_prone_locations_67",
      "properties": {
        "id": "flood_prone_locations_67",
        "object_id": 67,
        "placemark_id": "flood_prone_locations.67",
        "name": "Sarjapur road",
        "category": "FLOOD_PRONE_LOCATION",
        "source_dataset": "flood_prone_locations",
        "source_file": "Flood Prone Locations Map.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.499379,
          13.006586
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_prone_locations_68",
      "properties": {
        "id": "flood_prone_locations_68",
        "object_id": 68,
        "placemark_id": "flood_prone_locations.68",
        "name": "NGV to HSR Layout",
        "category": "FLOOD_PRONE_LOCATION",
        "source_dataset": "flood_prone_locations",
        "source_file": "Flood Prone Locations Map.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.647668,
          12.90677
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_prone_locations_69",
      "properties": {
        "id": "flood_prone_locations_69",
        "object_id": 69,
        "placemark_id": "flood_prone_locations.69",
        "name": "Kallena Agrahara in Arekere",
        "category": "FLOOD_PRONE_LOCATION",
        "source_dataset": "flood_prone_locations",
        "source_file": "Flood Prone Locations Map.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.593502,
          12.87097
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_prone_locations_70",
      "properties": {
        "id": "flood_prone_locations_70",
        "object_id": 70,
        "placemark_id": "flood_prone_locations.70",
        "name": "RR Layout in Arekere & Hulimavu junction",
        "category": "FLOOD_PRONE_LOCATION",
        "source_dataset": "flood_prone_locations",
        "source_file": "Flood Prone Locations Map.kml",
        "ward_name": null,
        "ward_no": null,
        "zone": null,
        "kgis_fvl_id": null
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.596581,
          12.88424
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_1",
      "properties": {
        "id": "flood_vulnerable_locations_1",
        "object_id": 1,
        "placemark_id": null,
        "name": "Mantri Lake view Appartment Next to Talagattapura Lake",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Hemmigepura",
        "ward_no": 198,
        "zone": "RR Nagar",
        "kgis_fvl_id": 1
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.532435,
          12.867499
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_2",
      "properties": {
        "id": "flood_vulnerable_locations_2",
        "object_id": 2,
        "placemark_id": null,
        "name": "Kendriya nagara",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Hemmigepura",
        "ward_no": 198,
        "zone": "RR Nagar",
        "kgis_fvl_id": 2
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.528083,
          12.871775
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_3",
      "properties": {
        "id": "flood_vulnerable_locations_3",
        "object_id": 3,
        "placemark_id": null,
        "name": "Raghuvanahalli",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Hemmigepura",
        "ward_no": 198,
        "zone": "RR Nagar",
        "kgis_fvl_id": 3
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.542694,
          12.877711
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_4",
      "properties": {
        "id": "flood_vulnerable_locations_4",
        "object_id": 4,
        "placemark_id": null,
        "name": "Balaji Layout, Kanakapura Road",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Hemmigepura",
        "ward_no": 198,
        "zone": "RR Nagar",
        "kgis_fvl_id": 4
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.541273,
          12.877865
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_5",
      "properties": {
        "id": "flood_vulnerable_locations_5",
        "object_id": 5,
        "placemark_id": null,
        "name": "Singasandra Country club road",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Begur",
        "ward_no": 192,
        "zone": "Bommanahalli",
        "kgis_fvl_id": 5
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.637418,
          12.878907
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_6",
      "properties": {
        "id": "flood_vulnerable_locations_6",
        "object_id": 6,
        "placemark_id": null,
        "name": "Someshwara layout Arekere",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Arakere",
        "ward_no": 193,
        "zone": "Bommanahalli",
        "kgis_fvl_id": 6
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.604051,
          12.879969
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_7",
      "properties": {
        "id": "flood_vulnerable_locations_7",
        "object_id": 7,
        "placemark_id": null,
        "name": "BDA layout Hulimavu",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Arakere",
        "ward_no": 193,
        "zone": "Bommanahalli",
        "kgis_fvl_id": 7
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.603987,
          12.880518
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_8",
      "properties": {
        "id": "flood_vulnerable_locations_8",
        "object_id": 8,
        "placemark_id": null,
        "name": "Kempamma layout RSD Arekere",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Arakere",
        "ward_no": 193,
        "zone": "Bommanahalli",
        "kgis_fvl_id": 8
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.604415,
          12.880586
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_9",
      "properties": {
        "id": "flood_vulnerable_locations_9",
        "object_id": 9,
        "placemark_id": null,
        "name": "Hulimavu Sri Lanka colony",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Arakere",
        "ward_no": 193,
        "zone": "Bommanahalli",
        "kgis_fvl_id": 9
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.608253,
          12.881756
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_10",
      "properties": {
        "id": "flood_vulnerable_locations_10",
        "object_id": 10,
        "placemark_id": null,
        "name": "Hosur road near Royal Enfield show room",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Singasandra",
        "ward_no": 191,
        "zone": "Bommanahalli",
        "kgis_fvl_id": 10
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.642075,
          12.885937
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_11",
      "properties": {
        "id": "flood_vulnerable_locations_11",
        "object_id": 11,
        "placemark_id": null,
        "name": "Anugraha layout Billekahalli",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Bilekhalli",
        "ward_no": 188,
        "zone": "Bommanahalli",
        "kgis_fvl_id": 11
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.611508,
          12.89657
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_12",
      "properties": {
        "id": "flood_vulnerable_locations_12",
        "object_id": 12,
        "placemark_id": null,
        "name": "Doddakannelli",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Bellandur",
        "ward_no": 150,
        "zone": "Bommanahalli",
        "kgis_fvl_id": 12
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.692907,
          12.897817
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_13",
      "properties": {
        "id": "flood_vulnerable_locations_13",
        "object_id": 13,
        "placemark_id": null,
        "name": "Garebhavipalya NH service road junction",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Hongasandra",
        "ward_no": 189,
        "zone": "Bommanahalli",
        "kgis_fvl_id": 13
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.633121,
          12.900922
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_14",
      "properties": {
        "id": "flood_vulnerable_locations_14",
        "object_id": 14,
        "placemark_id": null,
        "name": "Oxford college NH Junction",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Hongasandra",
        "ward_no": 189,
        "zone": "Bommanahalli",
        "kgis_fvl_id": 14
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.631443,
          12.90136
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_15",
      "properties": {
        "id": "flood_vulnerable_locations_15",
        "object_id": 15,
        "placemark_id": null,
        "name": "Anugraha layout RSD phase 1",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Bilekhalli",
        "ward_no": 188,
        "zone": "Bommanahalli",
        "kgis_fvl_id": 15
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.611262,
          12.901886
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_16",
      "properties": {
        "id": "flood_vulnerable_locations_16",
        "object_id": 16,
        "placemark_id": null,
        "name": "Dollars Colony JP Nagar",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "JP Nagar",
        "ward_no": 177,
        "zone": "Bommanahalli",
        "kgis_fvl_id": 16
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.598853,
          12.903331
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_17",
      "properties": {
        "id": "flood_vulnerable_locations_17",
        "object_id": 17,
        "placemark_id": null,
        "name": "Dollars Colony NS palya (BTM 2nd stage)",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Bilekhalli",
        "ward_no": 188,
        "zone": "Bommanahalli",
        "kgis_fvl_id": 17
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.602807,
          12.904455
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_18",
      "properties": {
        "id": "flood_vulnerable_locations_18",
        "object_id": 18,
        "placemark_id": null,
        "name": "Hongasandara Ambedkar Nagar",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Bommanahalli",
        "ward_no": 175,
        "zone": "Bommanahalli",
        "kgis_fvl_id": 18
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.626758,
          12.904782
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_19",
      "properties": {
        "id": "flood_vulnerable_locations_19",
        "object_id": 19,
        "placemark_id": null,
        "name": "NS palya RSD",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Bilekhalli",
        "ward_no": 188,
        "zone": "Bommanahalli",
        "kgis_fvl_id": 19
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.603036,
          12.904903
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_20",
      "properties": {
        "id": "flood_vulnerable_locations_20",
        "object_id": 20,
        "placemark_id": null,
        "name": "HSR sector 2 Garden layout",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "HSR Layout",
        "ward_no": 174,
        "zone": "Bommanahalli",
        "kgis_fvl_id": 20
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.644933,
          12.909073
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_21",
      "properties": {
        "id": "flood_vulnerable_locations_21",
        "object_id": 21,
        "placemark_id": null,
        "name": "HSR 3rd sector lead off drains",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "HSR Layout",
        "ward_no": 174,
        "zone": "Bommanahalli",
        "kgis_fvl_id": 21
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.641585,
          12.909359
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_22",
      "properties": {
        "id": "flood_vulnerable_locations_22",
        "object_id": 22,
        "placemark_id": null,
        "name": "BEML layout",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Hemmigepura",
        "ward_no": 198,
        "zone": "RR Nagar",
        "kgis_fvl_id": 22
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.512709,
          12.911066
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_23",
      "properties": {
        "id": "flood_vulnerable_locations_23",
        "object_id": 23,
        "placemark_id": null,
        "name": "Sector 6 lead off drains surrounding 5th and 9th main",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "HSR Layout",
        "ward_no": 174,
        "zone": "Bommanahalli",
        "kgis_fvl_id": 23
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.632402,
          12.911655
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_24",
      "properties": {
        "id": "flood_vulnerable_locations_24",
        "object_id": 24,
        "placemark_id": null,
        "name": "HSR layout 9th and 5th main",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "HSR Layout",
        "ward_no": 174,
        "zone": "Bommanahalli",
        "kgis_fvl_id": 24
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.632402,
          12.911655
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_25",
      "properties": {
        "id": "flood_vulnerable_locations_25",
        "object_id": 25,
        "placemark_id": null,
        "name": "Navodaya Layout",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Shakambari Nagar",
        "ward_no": 179,
        "zone": "South",
        "kgis_fvl_id": 25
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.574917,
          12.914056
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_26",
      "properties": {
        "id": "flood_vulnerable_locations_26",
        "object_id": 26,
        "placemark_id": null,
        "name": "BTM layout",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "BTM Layout",
        "ward_no": 176,
        "zone": "South",
        "kgis_fvl_id": 26
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.61675,
          12.91575
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_27",
      "properties": {
        "id": "flood_vulnerable_locations_27",
        "object_id": 27,
        "placemark_id": null,
        "name": "Near Kapi Katte hotel, BEML Layout, 3rd Stage",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Rajarajeshwari Nagar",
        "ward_no": 160,
        "zone": "RR Nagar",
        "kgis_fvl_id": 27
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.520507,
          12.915793
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_28",
      "properties": {
        "id": "flood_vulnerable_locations_28",
        "object_id": 28,
        "placemark_id": null,
        "name": "Shankarappa Layout to BEML gate",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Rajarajeshwari Nagar",
        "ward_no": 160,
        "zone": "RR Nagar",
        "kgis_fvl_id": 28
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.522556,
          12.916406
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_29",
      "properties": {
        "id": "flood_vulnerable_locations_29",
        "object_id": 29,
        "placemark_id": null,
        "name": "RR nagar BEML 5th stage near Kapi katte hotel",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Rajarajeshwari Nagar",
        "ward_no": 160,
        "zone": "RR Nagar",
        "kgis_fvl_id": 29
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.520883,
          12.916433
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_30",
      "properties": {
        "id": "flood_vulnerable_locations_30",
        "object_id": 30,
        "placemark_id": null,
        "name": "Hosur road Jayadeva flyover to Udupi Garden Signal",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "JP Nagar",
        "ward_no": 177,
        "zone": "South",
        "kgis_fvl_id": 30
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.599889,
          12.916472
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_31",
      "properties": {
        "id": "flood_vulnerable_locations_31",
        "object_id": 31,
        "placemark_id": null,
        "name": "Silk Board junction",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Bommanahalli",
        "ward_no": 175,
        "zone": "South",
        "kgis_fvl_id": 31
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.622722,
          12.917194
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_32",
      "properties": {
        "id": "flood_vulnerable_locations_32",
        "object_id": 32,
        "placemark_id": null,
        "name": "Global Village Joining V Valley at Global Village Property",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Hemmigepura",
        "ward_no": 198,
        "zone": "RR Nagar",
        "kgis_fvl_id": 32
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.501991,
          12.918067
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_33",
      "properties": {
        "id": "flood_vulnerable_locations_33",
        "object_id": 33,
        "placemark_id": null,
        "name": "Silk Board",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Jakkasandra",
        "ward_no": 173,
        "zone": "South",
        "kgis_fvl_id": 33
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.621889,
          12.918639
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_34",
      "properties": {
        "id": "flood_vulnerable_locations_34",
        "object_id": 34,
        "placemark_id": null,
        "name": "Gunjur",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Varthuru",
        "ward_no": 149,
        "zone": "Mahadevapura",
        "kgis_fvl_id": 34
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.732498,
          12.92109
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_35",
      "properties": {
        "id": "flood_vulnerable_locations_35",
        "object_id": 35,
        "placemark_id": null,
        "name": "Bannerghatta road near Oakyard Apartment",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Jayanagar East",
        "ward_no": 170,
        "zone": "South",
        "kgis_fvl_id": 35
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.599944,
          12.921694
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_36",
      "properties": {
        "id": "flood_vulnerable_locations_36",
        "object_id": 36,
        "placemark_id": null,
        "name": "Heorhalli, Mahadeshwara Nagara",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Hemmigepura",
        "ward_no": 198,
        "zone": "RR Nagar",
        "kgis_fvl_id": 36
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.51148,
          12.922204
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_37",
      "properties": {
        "id": "flood_vulnerable_locations_37",
        "object_id": 37,
        "placemark_id": null,
        "name": "Basaveshwara Circle BEML 3rd stage",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Rajarajeshwari Nagar",
        "ward_no": 160,
        "zone": "RR Nagar",
        "kgis_fvl_id": 37
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.518522,
          12.922817
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_38",
      "properties": {
        "id": "flood_vulnerable_locations_38",
        "object_id": 38,
        "placemark_id": null,
        "name": "Gurappanapalya Banneragatta main road",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Gurappanapalya",
        "ward_no": 171,
        "zone": "South",
        "kgis_fvl_id": 38
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.600444,
          12.923
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_39",
      "properties": {
        "id": "flood_vulnerable_locations_39",
        "object_id": 39,
        "placemark_id": null,
        "name": "Gurudutta Layout to Sapthagiri Layout",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Rajarajeshwari Nagar",
        "ward_no": 160,
        "zone": "RR Nagar",
        "kgis_fvl_id": 39
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.538937,
          12.923239
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_40",
      "properties": {
        "id": "flood_vulnerable_locations_40",
        "object_id": 40,
        "placemark_id": null,
        "name": "Pattanagere main road beside RV college",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Hemmigepura",
        "ward_no": 198,
        "zone": "RR Nagar",
        "kgis_fvl_id": 40
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.505003,
          12.923415
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_41",
      "properties": {
        "id": "flood_vulnerable_locations_41",
        "object_id": 41,
        "placemark_id": null,
        "name": "Near Dattarthraya Temple, Hosakerehalli",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Hosakerehalli",
        "ward_no": 161,
        "zone": "South",
        "kgis_fvl_id": 41
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.539133,
          12.924696
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_42",
      "properties": {
        "id": "flood_vulnerable_locations_42",
        "object_id": 42,
        "placemark_id": null,
        "name": "Halagevadeyarahalli lake to Kenchenahalli lake",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Rajarajeshwari Nagar",
        "ward_no": 160,
        "zone": "RR Nagar",
        "kgis_fvl_id": 42
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.521556,
          12.924817
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_43",
      "properties": {
        "id": "flood_vulnerable_locations_43",
        "object_id": 43,
        "placemark_id": null,
        "name": "Tavarekere Main road",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Madivala",
        "ward_no": 172,
        "zone": "South",
        "kgis_fvl_id": 43
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.609028,
          12.924944
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_44",
      "properties": {
        "id": "flood_vulnerable_locations_44",
        "object_id": 44,
        "placemark_id": null,
        "name": "Bellandur",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Bellandur",
        "ward_no": 150,
        "zone": "Mahadevapura",
        "kgis_fvl_id": 44
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.678116,
          12.926464
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_45",
      "properties": {
        "id": "flood_vulnerable_locations_45",
        "object_id": 45,
        "placemark_id": null,
        "name": "Jawaregowdana Doddi, Bangarappa Nagara",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Rajarajeshwari Nagar",
        "ward_no": 160,
        "zone": "RR Nagar",
        "kgis_fvl_id": 45
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.520331,
          12.928569
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_46",
      "properties": {
        "id": "flood_vulnerable_locations_46",
        "object_id": 46,
        "placemark_id": null,
        "name": "Sarjapura road",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Varthuru",
        "ward_no": 149,
        "zone": "Mahadevapura",
        "kgis_fvl_id": 46
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.717908,
          12.928796
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_47",
      "properties": {
        "id": "flood_vulnerable_locations_47",
        "object_id": 47,
        "placemark_id": null,
        "name": "Bannerghatta Road near spar super market",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Suddgunte Palya",
        "ward_no": 152,
        "zone": "South",
        "kgis_fvl_id": 47
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.601028,
          12.93025
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_48",
      "properties": {
        "id": "flood_vulnerable_locations_48",
        "object_id": 48,
        "placemark_id": null,
        "name": "Near DIAT college",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Rajarajeshwari Nagar",
        "ward_no": 160,
        "zone": "RR Nagar",
        "kgis_fvl_id": 48
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.512992,
          12.931592
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_49",
      "properties": {
        "id": "flood_vulnerable_locations_49",
        "object_id": 49,
        "placemark_id": null,
        "name": "Gulbarga Calony RBI extension",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Jayanagar",
        "ward_no": 153,
        "zone": "South",
        "kgis_fvl_id": 49
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.593917,
          12.931917
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_50",
      "properties": {
        "id": "flood_vulnerable_locations_50",
        "object_id": 50,
        "placemark_id": null,
        "name": "Hosakerehalli, near D'souza Nagara",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Hosakerehalli",
        "ward_no": 161,
        "zone": "South",
        "kgis_fvl_id": 50
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.535323,
          12.932023
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_51",
      "properties": {
        "id": "flood_vulnerable_locations_51",
        "object_id": 51,
        "placemark_id": null,
        "name": "Ideal Homes beside Akkamahadevi choultry",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Rajarajeshwari Nagar",
        "ward_no": 160,
        "zone": "RR Nagar",
        "kgis_fvl_id": 51
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.516858,
          12.932791
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_52",
      "properties": {
        "id": "flood_vulnerable_locations_52",
        "object_id": 52,
        "placemark_id": null,
        "name": "Byrasandara Fire station",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Byrasandra",
        "ward_no": 169,
        "zone": "South",
        "kgis_fvl_id": 52
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.588972,
          12.932944
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_53",
      "properties": {
        "id": "flood_vulnerable_locations_53",
        "object_id": 53,
        "placemark_id": null,
        "name": "Koramangala 4 th block",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Ejipura",
        "ward_no": 148,
        "zone": "South",
        "kgis_fvl_id": 53
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.630389,
          12.933806
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_54",
      "properties": {
        "id": "flood_vulnerable_locations_54",
        "object_id": 54,
        "placemark_id": null,
        "name": "ST Bed Koramangala",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Ejipura",
        "ward_no": 148,
        "zone": "South",
        "kgis_fvl_id": 54
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.630139,
          12.934722
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_55",
      "properties": {
        "id": "flood_vulnerable_locations_55",
        "object_id": 55,
        "placemark_id": null,
        "name": "Panathur",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Varthuru",
        "ward_no": 149,
        "zone": "Mahadevapura",
        "kgis_fvl_id": 55
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.705013,
          12.936355
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_56",
      "properties": {
        "id": "flood_vulnerable_locations_56",
        "object_id": 56,
        "placemark_id": null,
        "name": "Sony Signal to Maharaja signal in Koramangala",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Koramangala",
        "ward_no": 151,
        "zone": "South",
        "kgis_fvl_id": 56
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.626417,
          12.936889
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_57",
      "properties": {
        "id": "flood_vulnerable_locations_57",
        "object_id": 57,
        "placemark_id": null,
        "name": "Varthur police station",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Varthuru",
        "ward_no": 149,
        "zone": "Mahadevapura",
        "kgis_fvl_id": 57
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.746844,
          12.938078
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_58",
      "properties": {
        "id": "flood_vulnerable_locations_58",
        "object_id": 58,
        "placemark_id": null,
        "name": "Ejipura Ashwini layout",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Ejipura",
        "ward_no": 148,
        "zone": "South",
        "kgis_fvl_id": 58
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.62875,
          12.938639
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_59",
      "properties": {
        "id": "flood_vulnerable_locations_59",
        "object_id": 59,
        "placemark_id": null,
        "name": "Balagere",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Varthuru",
        "ward_no": 149,
        "zone": "Mahadevapura",
        "kgis_fvl_id": 59
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.723178,
          12.938932
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_60",
      "properties": {
        "id": "flood_vulnerable_locations_60",
        "object_id": 60,
        "placemark_id": null,
        "name": "Sonnenahalli Bridge Upstream Gollarahatti",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Ullalu",
        "ward_no": 130,
        "zone": "RR Nagar",
        "kgis_fvl_id": 60
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.482942,
          12.942045
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_61",
      "properties": {
        "id": "flood_vulnerable_locations_61",
        "object_id": 61,
        "placemark_id": null,
        "name": "RV Teachers College",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Jayanagar",
        "ward_no": 153,
        "zone": "South",
        "kgis_fvl_id": 61
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.581472,
          12.943583
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_62",
      "properties": {
        "id": "flood_vulnerable_locations_62",
        "object_id": 62,
        "placemark_id": null,
        "name": "Nayandahalli and near Railway track",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Nayandahalli",
        "ward_no": 131,
        "zone": "West",
        "kgis_fvl_id": 62
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.525586,
          12.944653
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_63",
      "properties": {
        "id": "flood_vulnerable_locations_63",
        "object_id": 63,
        "placemark_id": null,
        "name": "Ranganatha Colony",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Deepanjali Nagar",
        "ward_no": 158,
        "zone": "South",
        "kgis_fvl_id": 63
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.53507,
          12.945302
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_64",
      "properties": {
        "id": "flood_vulnerable_locations_64",
        "object_id": 64,
        "placemark_id": null,
        "name": "Nayandahalli Junction, Mysore road",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Deepanjali Nagar",
        "ward_no": 158,
        "zone": "South",
        "kgis_fvl_id": 64
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.528937,
          12.94548
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_65",
      "properties": {
        "id": "flood_vulnerable_locations_65",
        "object_id": 65,
        "placemark_id": null,
        "name": "Siddpapura gate",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Siddapura",
        "ward_no": 144,
        "zone": "South",
        "kgis_fvl_id": 65
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.589639,
          12.946306
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_66",
      "properties": {
        "id": "flood_vulnerable_locations_66",
        "object_id": 66,
        "placemark_id": null,
        "name": "Kempegowda Nagar",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Hanumanth Nagar",
        "ward_no": 155,
        "zone": "South",
        "kgis_fvl_id": 66
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.563378,
          12.947235
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_67",
      "properties": {
        "id": "flood_vulnerable_locations_67",
        "object_id": 67,
        "placemark_id": null,
        "name": "Anjanappa Layout to Kempegowda Nagara",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Hanumanth Nagar",
        "ward_no": 155,
        "zone": "South",
        "kgis_fvl_id": 67
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.563375,
          12.947328
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_68",
      "properties": {
        "id": "flood_vulnerable_locations_68",
        "object_id": 68,
        "placemark_id": null,
        "name": "Rajendra Nagar slum opp KPWD quarters",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Nilasandra",
        "ward_no": 116,
        "zone": "South",
        "kgis_fvl_id": 68
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.619194,
          12.947861
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_69",
      "properties": {
        "id": "flood_vulnerable_locations_69",
        "object_id": 69,
        "placemark_id": null,
        "name": "Vinayaka layout",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Ullalu",
        "ward_no": 130,
        "zone": "RR Nagar",
        "kgis_fvl_id": 69
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.487694,
          12.949595
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_70",
      "properties": {
        "id": "flood_vulnerable_locations_70",
        "object_id": 70,
        "placemark_id": null,
        "name": "S G R Dental college",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Bellandur",
        "ward_no": 150,
        "zone": "Mahadevapura",
        "kgis_fvl_id": 70
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.700679,
          12.949943
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_71",
      "properties": {
        "id": "flood_vulnerable_locations_71",
        "object_id": 71,
        "placemark_id": null,
        "name": "Ejipura opp army land",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Vannarpet",
        "ward_no": 115,
        "zone": "East",
        "kgis_fvl_id": 71
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.625889,
          12.950389
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_72",
      "properties": {
        "id": "flood_vulnerable_locations_72",
        "object_id": 72,
        "placemark_id": null,
        "name": "Kavika Bridge to Nice road bridge",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Gali Anjanaya Temple",
        "ward_no": 157,
        "zone": "South",
        "kgis_fvl_id": 72
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.538597,
          12.950568
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_73",
      "properties": {
        "id": "flood_vulnerable_locations_73",
        "object_id": 73,
        "placemark_id": null,
        "name": "Anepalya junction",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Shanthi Nagar",
        "ward_no": 117,
        "zone": "East",
        "kgis_fvl_id": 73
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.605611,
          12.951
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_74",
      "properties": {
        "id": "flood_vulnerable_locations_74",
        "object_id": 74,
        "placemark_id": null,
        "name": "JK Pura",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Shanthi Nagar",
        "ward_no": 117,
        "zone": "East",
        "kgis_fvl_id": 74
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.599,
          12.951167
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_75",
      "properties": {
        "id": "flood_vulnerable_locations_75",
        "object_id": 75,
        "placemark_id": null,
        "name": "Anepalya Gajendranagar SWD surroundings",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Shanthi Nagar",
        "ward_no": 117,
        "zone": "East",
        "kgis_fvl_id": 75
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.605944,
          12.951944
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_76",
      "properties": {
        "id": "flood_vulnerable_locations_76",
        "object_id": 76,
        "placemark_id": null,
        "name": "Wilson garden PWD quarters",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Shanthi Nagar",
        "ward_no": 117,
        "zone": "East",
        "kgis_fvl_id": 76
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.596833,
          12.952972
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_77",
      "properties": {
        "id": "flood_vulnerable_locations_77",
        "object_id": 77,
        "placemark_id": null,
        "name": "Sri Galianjaneya swamy temple, Mysore road",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Hampinagar",
        "ward_no": 133,
        "zone": "South",
        "kgis_fvl_id": 77
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.541253,
          12.953035
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_78",
      "properties": {
        "id": "flood_vulnerable_locations_78",
        "object_id": 78,
        "placemark_id": null,
        "name": "VV Puram Law College to Mallathhali tank",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Vishveshwara Puram",
        "ward_no": 143,
        "zone": "South",
        "kgis_fvl_id": 78
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.574283,
          12.953748
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_79",
      "properties": {
        "id": "flood_vulnerable_locations_79",
        "object_id": 79,
        "placemark_id": null,
        "name": "Deepa nursing home",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Marathahalli",
        "ward_no": 86,
        "zone": "Mahadevapura",
        "kgis_fvl_id": 79
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.690549,
          12.955021
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_80",
      "properties": {
        "id": "flood_vulnerable_locations_80",
        "object_id": 80,
        "placemark_id": null,
        "name": "BDA Layout Konena Agrahara",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Konena Agrahara",
        "ward_no": 113,
        "zone": "East",
        "kgis_fvl_id": 80
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.649048,
          12.955624
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_81",
      "properties": {
        "id": "flood_vulnerable_locations_81",
        "object_id": 81,
        "placemark_id": null,
        "name": "Thubarahalli",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Doddanekkundi",
        "ward_no": 85,
        "zone": "Mahadevapura",
        "kgis_fvl_id": 81
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.720545,
          12.955652
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_82",
      "properties": {
        "id": "flood_vulnerable_locations_82",
        "object_id": 82,
        "placemark_id": null,
        "name": "Micheal church",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Shanthi Nagar",
        "ward_no": 117,
        "zone": "East",
        "kgis_fvl_id": 82
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.597028,
          12.956139
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_83",
      "properties": {
        "id": "flood_vulnerable_locations_83",
        "object_id": 83,
        "placemark_id": null,
        "name": "Ramagondanahalli",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Hagadur",
        "ward_no": 84,
        "zone": "Mahadevapura",
        "kgis_fvl_id": 83
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.741044,
          12.956182
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_84",
      "properties": {
        "id": "flood_vulnerable_locations_84",
        "object_id": 84,
        "placemark_id": null,
        "name": "Hosaguddadahalli, Bapujinagara",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Bapuji Nagar",
        "ward_no": 134,
        "zone": "South",
        "kgis_fvl_id": 84
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.54258,
          12.956317
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_85",
      "properties": {
        "id": "flood_vulnerable_locations_85",
        "object_id": 85,
        "placemark_id": null,
        "name": "Varthur",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Hagadur",
        "ward_no": 84,
        "zone": "Mahadevapura",
        "kgis_fvl_id": 85
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.735939,
          12.95694
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_86",
      "properties": {
        "id": "flood_vulnerable_locations_86",
        "object_id": 86,
        "placemark_id": null,
        "name": "Chamarajapet",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Chamrajpet",
        "ward_no": 140,
        "zone": "West",
        "kgis_fvl_id": 86
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.562083,
          12.957039
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_87",
      "properties": {
        "id": "flood_vulnerable_locations_87",
        "object_id": 87,
        "placemark_id": null,
        "name": "Nari Halla",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Chamrajpet",
        "ward_no": 140,
        "zone": "West",
        "kgis_fvl_id": 87
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.568681,
          12.957242
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_88",
      "properties": {
        "id": "flood_vulnerable_locations_88",
        "object_id": 88,
        "placemark_id": null,
        "name": "NGEF layout",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Nagarbhavi",
        "ward_no": 128,
        "zone": "West",
        "kgis_fvl_id": 88
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.514429,
          12.957687
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_89",
      "properties": {
        "id": "flood_vulnerable_locations_89",
        "object_id": 89,
        "placemark_id": null,
        "name": "Varthur Columbia Asia hospital",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Hagadur",
        "ward_no": 84,
        "zone": "Mahadevapura",
        "kgis_fvl_id": 89
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.744919,
          12.958488
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_90",
      "properties": {
        "id": "flood_vulnerable_locations_90",
        "object_id": 90,
        "placemark_id": null,
        "name": "Backside Fortis Hospital NGEF Layout",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Jnana Bharathi",
        "ward_no": 129,
        "zone": "RR Nagar",
        "kgis_fvl_id": 90
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.511303,
          12.959262
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_91",
      "properties": {
        "id": "flood_vulnerable_locations_91",
        "object_id": 91,
        "placemark_id": null,
        "name": "Munnekolalu",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Doddanekkundi",
        "ward_no": 85,
        "zone": "Mahadevapura",
        "kgis_fvl_id": 91
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.708075,
          12.959824
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_92",
      "properties": {
        "id": "flood_vulnerable_locations_92",
        "object_id": 92,
        "placemark_id": null,
        "name": "Nandhini hotel backside on 100 feet road Indiranagar",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Jeevanbhima Nagar",
        "ward_no": 88,
        "zone": "East",
        "kgis_fvl_id": 92
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.643056,
          12.961111
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_93",
      "properties": {
        "id": "flood_vulnerable_locations_93",
        "object_id": 93,
        "placemark_id": null,
        "name": "Kumbaragundi",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Dharmaraya Swamy Temple Ward",
        "ward_no": 119,
        "zone": "South",
        "kgis_fvl_id": 93
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.582806,
          12.962111
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_94",
      "properties": {
        "id": "flood_vulnerable_locations_94",
        "object_id": 94,
        "placemark_id": null,
        "name": "Mallathahalli lake inlet Muddaiahna palya road",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Herohalli",
        "ward_no": 72,
        "zone": "RR Nagar",
        "kgis_fvl_id": 94
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.49191,
          12.96241
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_95",
      "properties": {
        "id": "flood_vulnerable_locations_95",
        "object_id": 95,
        "placemark_id": null,
        "name": "Kumbargundi lead off drains",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Dharmaraya Swamy Temple Ward",
        "ward_no": 119,
        "zone": "South",
        "kgis_fvl_id": 95
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.583972,
          12.962417
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_96",
      "properties": {
        "id": "flood_vulnerable_locations_96",
        "object_id": 96,
        "placemark_id": null,
        "name": "Osaman Khan road near KR Market",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Dharmaraya Swamy Temple Ward",
        "ward_no": 119,
        "zone": "South",
        "kgis_fvl_id": 96
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.579806,
          12.963
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_97",
      "properties": {
        "id": "flood_vulnerable_locations_97",
        "object_id": 97,
        "placemark_id": null,
        "name": "Palm grove road",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Shantala Nagar",
        "ward_no": 111,
        "zone": "East",
        "kgis_fvl_id": 97
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.614639,
          12.963722
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_98",
      "properties": {
        "id": "flood_vulnerable_locations_98",
        "object_id": 98,
        "placemark_id": null,
        "name": "Cheluvadipalya Near by Good Shed Road",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Chalavadipalya",
        "ward_no": 138,
        "zone": "West",
        "kgis_fvl_id": 98
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.566525,
          12.965317
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_99",
      "properties": {
        "id": "flood_vulnerable_locations_99",
        "object_id": 99,
        "placemark_id": null,
        "name": "Siddartha Nagar, Cheluvadipalya",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Chalavadipalya",
        "ward_no": 138,
        "zone": "West",
        "kgis_fvl_id": 99
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.566525,
          12.965317
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_100",
      "properties": {
        "id": "flood_vulnerable_locations_100",
        "object_id": 100,
        "placemark_id": null,
        "name": "Bande Maramma Temple behind Nagarabhavi 10th cross Bus Stop",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Kottegepalya",
        "ward_no": 73,
        "zone": "RR Nagar",
        "kgis_fvl_id": 100
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.517394,
          12.965703
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_101",
      "properties": {
        "id": "flood_vulnerable_locations_101",
        "object_id": 101,
        "placemark_id": null,
        "name": "Rayapuram near Govt. Maternity Hospital",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Rayapuram",
        "ward_no": 137,
        "zone": "West",
        "kgis_fvl_id": 101
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.552619,
          12.965883
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_102",
      "properties": {
        "id": "flood_vulnerable_locations_102",
        "object_id": 102,
        "placemark_id": null,
        "name": "Malagala main road to Vrishabhavathi Valley",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Kottegepalya",
        "ward_no": 73,
        "zone": "RR Nagar",
        "kgis_fvl_id": 102
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.517489,
          12.96595
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_103",
      "properties": {
        "id": "flood_vulnerable_locations_103",
        "object_id": 103,
        "placemark_id": null,
        "name": "Talakaveri layout",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Vijnana Nagar",
        "ward_no": 81,
        "zone": "Mahadevapura",
        "kgis_fvl_id": 103
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.682778,
          12.966389
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_104",
      "properties": {
        "id": "flood_vulnerable_locations_104",
        "object_id": 104,
        "placemark_id": null,
        "name": "Vrishabhavthi main valley near Cholurapalya",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Hosahalli",
        "ward_no": 124,
        "zone": "South",
        "kgis_fvl_id": 104
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.549697,
          12.968405
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_105",
      "properties": {
        "id": "flood_vulnerable_locations_105",
        "object_id": 105,
        "placemark_id": null,
        "name": "Doddenakundi near Gururaja layout",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Doddanekkundi",
        "ward_no": 85,
        "zone": "Mahadevapura",
        "kgis_fvl_id": 105
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.692178,
          12.969066
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_106",
      "properties": {
        "id": "flood_vulnerable_locations_106",
        "object_id": 106,
        "placemark_id": null,
        "name": "Nellurahalli",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Hagadur",
        "ward_no": 84,
        "zone": "Mahadevapura",
        "kgis_fvl_id": 106
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.736686,
          12.9693
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_107",
      "properties": {
        "id": "flood_vulnerable_locations_107",
        "object_id": 107,
        "placemark_id": null,
        "name": "Magrath road and brigade road junction",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Shantala Nagar",
        "ward_no": 111,
        "zone": "East",
        "kgis_fvl_id": 107
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.609667,
          12.970611
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_108",
      "properties": {
        "id": "flood_vulnerable_locations_108",
        "object_id": 108,
        "placemark_id": null,
        "name": "Cambridge layout near Jogupalya",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Jogupalya",
        "ward_no": 89,
        "zone": "East",
        "kgis_fvl_id": 108
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.633611,
          12.970833
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_109",
      "properties": {
        "id": "flood_vulnerable_locations_109",
        "object_id": 109,
        "placemark_id": null,
        "name": "Kalyannagar, Moodalapalya",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Mudalapalya",
        "ward_no": 127,
        "zone": "West",
        "kgis_fvl_id": 109
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.518656,
          12.971169
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_110",
      "properties": {
        "id": "flood_vulnerable_locations_110",
        "object_id": 110,
        "placemark_id": null,
        "name": "Jogupalya in Ulsoor",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Jogupalya",
        "ward_no": 89,
        "zone": "East",
        "kgis_fvl_id": 110
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.633333,
          12.971667
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_111",
      "properties": {
        "id": "flood_vulnerable_locations_111",
        "object_id": 111,
        "placemark_id": null,
        "name": "Kempapura Agrahara Secondary Drain, Magadi road",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Kempapura",
        "ward_no": 122,
        "zone": "South",
        "kgis_fvl_id": 111
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.554109,
          12.972248
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_112",
      "properties": {
        "id": "flood_vulnerable_locations_112",
        "object_id": 112,
        "placemark_id": null,
        "name": "K P Agrahara 7th Cross Road",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Cottonpete",
        "ward_no": 120,
        "zone": "West",
        "kgis_fvl_id": 112
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.562883,
          12.972619
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_113",
      "properties": {
        "id": "flood_vulnerable_locations_113",
        "object_id": 113,
        "placemark_id": null,
        "name": "Manuvana, Pipeline road",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Vijayanagar",
        "ward_no": 123,
        "zone": "South",
        "kgis_fvl_id": 113
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.546651,
          12.97373
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_114",
      "properties": {
        "id": "flood_vulnerable_locations_114",
        "object_id": 114,
        "placemark_id": null,
        "name": "Gopalpura area",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Binnypete",
        "ward_no": 121,
        "zone": "West",
        "kgis_fvl_id": 114
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.560417,
          12.975217
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_115",
      "properties": {
        "id": "flood_vulnerable_locations_115",
        "object_id": 115,
        "placemark_id": null,
        "name": "Gopalpura",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Binnypete",
        "ward_no": 121,
        "zone": "West",
        "kgis_fvl_id": 115
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.560417,
          12.975217
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_116",
      "properties": {
        "id": "flood_vulnerable_locations_116",
        "object_id": 116,
        "placemark_id": null,
        "name": "Netaji Nagara in KP Agrahara",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Okalipuram",
        "ward_no": 96,
        "zone": "West",
        "kgis_fvl_id": 116
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.562704,
          12.975619
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_117",
      "properties": {
        "id": "flood_vulnerable_locations_117",
        "object_id": 117,
        "placemark_id": null,
        "name": "Binnymill Road near Belimath",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Subhash Nagar",
        "ward_no": 95,
        "zone": "West",
        "kgis_fvl_id": 117
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.567347,
          12.976597
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_118",
      "properties": {
        "id": "flood_vulnerable_locations_118",
        "object_id": 118,
        "placemark_id": null,
        "name": "MV garden & Murphy market",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Halsoor",
        "ward_no": 90,
        "zone": "East",
        "kgis_fvl_id": 118
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.627222,
          12.978333
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_119",
      "properties": {
        "id": "flood_vulnerable_locations_119",
        "object_id": 119,
        "placemark_id": null,
        "name": "Pattandur agrahara",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Garudachar Palya",
        "ward_no": 82,
        "zone": "Mahadevapura",
        "kgis_fvl_id": 119
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.733753,
          12.978889
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_120",
      "properties": {
        "id": "flood_vulnerable_locations_120",
        "object_id": 120,
        "placemark_id": null,
        "name": "Nagamma nagara Near Binny mill road",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Subhash Nagar",
        "ward_no": 95,
        "zone": "West",
        "kgis_fvl_id": 120
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.569772,
          12.98
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_121",
      "properties": {
        "id": "flood_vulnerable_locations_121",
        "object_id": 121,
        "placemark_id": null,
        "name": "Gandi Statue, Oklipuram.",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Okalipuram",
        "ward_no": 96,
        "zone": "West",
        "kgis_fvl_id": 121
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.565525,
          12.98345
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_122",
      "properties": {
        "id": "flood_vulnerable_locations_122",
        "object_id": 122,
        "placemark_id": null,
        "name": "Rajajinagar Industrial Area ,1st Cross Road",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Dr. Rajkumar",
        "ward_no": 106,
        "zone": "West",
        "kgis_fvl_id": 122
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.546064,
          12.984117
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_123",
      "properties": {
        "id": "flood_vulnerable_locations_123",
        "object_id": 123,
        "placemark_id": null,
        "name": "Broadway road junction",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Shivaji Nagar",
        "ward_no": 92,
        "zone": "East",
        "kgis_fvl_id": 123
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.604167,
          12.986389
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_124",
      "properties": {
        "id": "flood_vulnerable_locations_124",
        "object_id": 124,
        "placemark_id": null,
        "name": "Armstrong road junction in Shivajinagar",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Bharathi Nagar",
        "ward_no": 91,
        "zone": "East",
        "kgis_fvl_id": 124
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.610278,
          12.986389
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_125",
      "properties": {
        "id": "flood_vulnerable_locations_125",
        "object_id": 125,
        "placemark_id": null,
        "name": "Herohalli lake inlet Handrahalli main road",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Herohalli",
        "ward_no": 72,
        "zone": "RR Nagar",
        "kgis_fvl_id": 125
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.489502,
          12.987014
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_126",
      "properties": {
        "id": "flood_vulnerable_locations_126",
        "object_id": 126,
        "placemark_id": null,
        "name": "Sri Rammandir, Gubbanna Industrial Estate",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Sri Ramamandir",
        "ward_no": 108,
        "zone": "West",
        "kgis_fvl_id": 126
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.559297,
          12.987564
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_127",
      "properties": {
        "id": "flood_vulnerable_locations_127",
        "object_id": 127,
        "placemark_id": null,
        "name": "Shivaganga layout",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Vijnana Nagar",
        "ward_no": 81,
        "zone": "Mahadevapura",
        "kgis_fvl_id": 127
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.690278,
          12.988889
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_128",
      "properties": {
        "id": "flood_vulnerable_locations_128",
        "object_id": 128,
        "placemark_id": null,
        "name": "Pai Layout",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "A Narayanapura",
        "ward_no": 56,
        "zone": "Mahadevapura",
        "kgis_fvl_id": 128
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.668333,
          12.990278
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_129",
      "properties": {
        "id": "flood_vulnerable_locations_129",
        "object_id": 129,
        "placemark_id": null,
        "name": "Netaji ground & Saneguruvanalli",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Basaveshwaranagar",
        "ward_no": 100,
        "zone": "West",
        "kgis_fvl_id": 129
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.54405,
          12.990872
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_130",
      "properties": {
        "id": "flood_vulnerable_locations_130",
        "object_id": 130,
        "placemark_id": null,
        "name": "Near summanahalli bridge (up stream)",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Vrisabhavathi Nagar",
        "ward_no": 102,
        "zone": "West",
        "kgis_fvl_id": 130
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.521437,
          12.991243
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_131",
      "properties": {
        "id": "flood_vulnerable_locations_131",
        "object_id": 131,
        "placemark_id": null,
        "name": "Near Mantri Mall bridge",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Subhash Nagar",
        "ward_no": 95,
        "zone": "West",
        "kgis_fvl_id": 131
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.570564,
          12.991328
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_132",
      "properties": {
        "id": "flood_vulnerable_locations_132",
        "object_id": 132,
        "placemark_id": null,
        "name": "Hoodi",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Garudachar Palya",
        "ward_no": 82,
        "zone": "Mahadevapura",
        "kgis_fvl_id": 132
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.718137,
          12.992015
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_133",
      "properties": {
        "id": "flood_vulnerable_locations_133",
        "object_id": 133,
        "placemark_id": null,
        "name": "Prakashnagar Near Mudalayar Choultry",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Prakash Nagar",
        "ward_no": 98,
        "zone": "West",
        "kgis_fvl_id": 133
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.557167,
          12.993483
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_134",
      "properties": {
        "id": "flood_vulnerable_locations_134",
        "object_id": 134,
        "placemark_id": null,
        "name": "Railway parallel road Sadanadanagar",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Benniganahalli",
        "ward_no": 50,
        "zone": "East",
        "kgis_fvl_id": 134
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.658889,
          12.994722
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_135",
      "properties": {
        "id": "flood_vulnerable_locations_135",
        "object_id": 135,
        "placemark_id": null,
        "name": "Maheshwari nagar",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Garudachar Palya",
        "ward_no": 82,
        "zone": "Mahadevapura",
        "kgis_fvl_id": 135
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.692871,
          12.99492
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_136",
      "properties": {
        "id": "flood_vulnerable_locations_136",
        "object_id": 136,
        "placemark_id": null,
        "name": "Link Road, Malleshwaram",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Dattatreya Temple",
        "ward_no": 77,
        "zone": "West",
        "kgis_fvl_id": 136
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.573383,
          12.996014
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_137",
      "properties": {
        "id": "flood_vulnerable_locations_137",
        "object_id": 137,
        "placemark_id": null,
        "name": "Syndicate Layout beside park",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Herohalli",
        "ward_no": 72,
        "zone": "RR Nagar",
        "kgis_fvl_id": 137
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.488104,
          12.996413
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_138",
      "properties": {
        "id": "flood_vulnerable_locations_138",
        "object_id": 138,
        "placemark_id": null,
        "name": "Guttahalli Circle, Malleshwaram",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Dattatreya Temple",
        "ward_no": 77,
        "zone": "West",
        "kgis_fvl_id": 138
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.578042,
          12.997414
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_139",
      "properties": {
        "id": "flood_vulnerable_locations_139",
        "object_id": 139,
        "placemark_id": null,
        "name": "Near by 2nd Cross Ring Road",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Dattatreya Temple",
        "ward_no": 77,
        "zone": "West",
        "kgis_fvl_id": 139
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.573108,
          12.997669
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_140",
      "properties": {
        "id": "flood_vulnerable_locations_140",
        "object_id": 140,
        "placemark_id": null,
        "name": "Pillappanakatte valley (KTG Roads to DWCC)",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Kottegepalya",
        "ward_no": 73,
        "zone": "Dasarahalli",
        "kgis_fvl_id": 140
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.51674,
          12.99822
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_141",
      "properties": {
        "id": "flood_vulnerable_locations_141",
        "object_id": 141,
        "placemark_id": null,
        "name": "1st main road bridge down stream",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Shankar Matt",
        "ward_no": 75,
        "zone": "West",
        "kgis_fvl_id": 141
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.527878,
          13.001
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_142",
      "properties": {
        "id": "flood_vulnerable_locations_142",
        "object_id": 142,
        "placemark_id": null,
        "name": "Lavakushanagara to Vrishabhavathi Valley",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Rajagopal Nagar",
        "ward_no": 70,
        "zone": "Dasarahalli",
        "kgis_fvl_id": 142
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.516454,
          13.001532
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_143",
      "properties": {
        "id": "flood_vulnerable_locations_143",
        "object_id": 143,
        "placemark_id": null,
        "name": "Jai Maruthi nagar and Nandini layout bridge ( up and down stream)",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Shankar Matt",
        "ward_no": 75,
        "zone": "West",
        "kgis_fvl_id": 143
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.532553,
          13.001756
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_144",
      "properties": {
        "id": "flood_vulnerable_locations_144",
        "object_id": 144,
        "placemark_id": null,
        "name": "Munikrishnappa layout area of Kaveripura",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Kadu Malleshwar",
        "ward_no": 65,
        "zone": "West",
        "kgis_fvl_id": 144
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.563611,
          13.003306
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_145",
      "properties": {
        "id": "flood_vulnerable_locations_145",
        "object_id": 145,
        "placemark_id": null,
        "name": "Sandeep bar",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Shankar Matt",
        "ward_no": 75,
        "zone": "West",
        "kgis_fvl_id": 145
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.529047,
          13.003567
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_146",
      "properties": {
        "id": "flood_vulnerable_locations_146",
        "object_id": 146,
        "placemark_id": null,
        "name": "Kemegowda bridge",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Laggere",
        "ward_no": 69,
        "zone": "West",
        "kgis_fvl_id": 146
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.529492,
          13.004117
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_147",
      "properties": {
        "id": "flood_vulnerable_locations_147",
        "object_id": 147,
        "placemark_id": null,
        "name": "17th and 19th main in Kamalanagar",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Laggere",
        "ward_no": 69,
        "zone": "West",
        "kgis_fvl_id": 147
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.529317,
          13.004175
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_148",
      "properties": {
        "id": "flood_vulnerable_locations_148",
        "object_id": 148,
        "placemark_id": null,
        "name": "Laggere 40-vent Bridge",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Laggere",
        "ward_no": 69,
        "zone": "West",
        "kgis_fvl_id": 148
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.529094,
          13.004406
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_149",
      "properties": {
        "id": "flood_vulnerable_locations_149",
        "object_id": 149,
        "placemark_id": null,
        "name": "Nandini Layout Junction",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Nandini Layout",
        "ward_no": 43,
        "zone": "West",
        "kgis_fvl_id": 149
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.530042,
          13.005864
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_150",
      "properties": {
        "id": "flood_vulnerable_locations_150",
        "object_id": 150,
        "placemark_id": null,
        "name": "RR layout & Ambedkar Nagar",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Vijnanapura",
        "ward_no": 51,
        "zone": "Mahadevapura",
        "kgis_fvl_id": 150
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.672222,
          13.006667
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_151",
      "properties": {
        "id": "flood_vulnerable_locations_151",
        "object_id": 151,
        "placemark_id": null,
        "name": "Devasandra (Nethravathi Badavane)",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Devasandra",
        "ward_no": 55,
        "zone": "Mahadevapura",
        "kgis_fvl_id": 151
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.696389,
          13.006667
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_152",
      "properties": {
        "id": "flood_vulnerable_locations_152",
        "object_id": 152,
        "placemark_id": null,
        "name": "Kalyananagar",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Kammanahalli",
        "ward_no": 28,
        "zone": "East",
        "kgis_fvl_id": 152
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.636944,
          13.008889
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_153",
      "properties": {
        "id": "flood_vulnerable_locations_153",
        "object_id": 153,
        "placemark_id": null,
        "name": "Near ward office ( circular road)",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Nandini Layout",
        "ward_no": 43,
        "zone": "West",
        "kgis_fvl_id": 153
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.535528,
          13.009511
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_154",
      "properties": {
        "id": "flood_vulnerable_locations_154",
        "object_id": 154,
        "placemark_id": null,
        "name": "Back of Presidency school",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Nandini Layout",
        "ward_no": 43,
        "zone": "West",
        "kgis_fvl_id": 154
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.535528,
          13.009511
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_155",
      "properties": {
        "id": "flood_vulnerable_locations_155",
        "object_id": 155,
        "placemark_id": null,
        "name": "3rd circular road Nandini layout",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Nandini Layout",
        "ward_no": 43,
        "zone": "West",
        "kgis_fvl_id": 155
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.535528,
          13.009511
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_156",
      "properties": {
        "id": "flood_vulnerable_locations_156",
        "object_id": 156,
        "placemark_id": null,
        "name": "ITI Layout",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Vijnanapura",
        "ward_no": 51,
        "zone": "Mahadevapura",
        "kgis_fvl_id": 156
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.680278,
          13.010556
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_157",
      "properties": {
        "id": "flood_vulnerable_locations_157",
        "object_id": 157,
        "placemark_id": null,
        "name": "Ambedkar Nagar near Ramamurthy Nagar",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "K R Puram",
        "ward_no": 52,
        "zone": "Mahadevapura",
        "kgis_fvl_id": 157
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.681389,
          13.010833
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_158",
      "properties": {
        "id": "flood_vulnerable_locations_158",
        "object_id": 158,
        "placemark_id": null,
        "name": "Down stream of Aggere bridge (Sakamma badavane)",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Nandini Layout",
        "ward_no": 43,
        "zone": "West",
        "kgis_fvl_id": 158
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.528064,
          13.010953
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_159",
      "properties": {
        "id": "flood_vulnerable_locations_159",
        "object_id": 159,
        "placemark_id": null,
        "name": "Koudenahalli (Ramamurthy Nagar main road)",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Vijnanapura",
        "ward_no": 51,
        "zone": "Mahadevapura",
        "kgis_fvl_id": 159
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.679167,
          13.011389
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_160",
      "properties": {
        "id": "flood_vulnerable_locations_160",
        "object_id": 160,
        "placemark_id": null,
        "name": "Government School & Durgalamma Temple",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Rajagopal Nagar",
        "ward_no": 70,
        "zone": "Dasarahalli",
        "kgis_fvl_id": 160
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.51178,
          13.01264
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_161",
      "properties": {
        "id": "flood_vulnerable_locations_161",
        "object_id": 161,
        "placemark_id": null,
        "name": "NRI layout",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Rammurthynagar",
        "ward_no": 26,
        "zone": "Mahadevapura",
        "kgis_fvl_id": 161
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.678889,
          13.012778
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_162",
      "properties": {
        "id": "flood_vulnerable_locations_162",
        "object_id": 162,
        "placemark_id": null,
        "name": "Near Yashavanthpur TTMC",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Malleshwaram",
        "ward_no": 45,
        "zone": "West",
        "kgis_fvl_id": 162
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.561389,
          13.012895
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_163",
      "properties": {
        "id": "flood_vulnerable_locations_163",
        "object_id": 163,
        "placemark_id": null,
        "name": "Hoysala nagar in Hormavu",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Horamavu",
        "ward_no": 25,
        "zone": "Mahadevapura",
        "kgis_fvl_id": 163
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.665556,
          13.018611
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_164",
      "properties": {
        "id": "flood_vulnerable_locations_164",
        "object_id": 164,
        "placemark_id": null,
        "name": "HRBR Lyt",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Kacharakanahalli",
        "ward_no": 29,
        "zone": "East",
        "kgis_fvl_id": 164
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.634722,
          13.018889
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_165",
      "properties": {
        "id": "flood_vulnerable_locations_165",
        "object_id": 165,
        "placemark_id": null,
        "name": "Jala Dharshani Layout of Hebbal",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Ganganagar",
        "ward_no": 20,
        "zone": "East",
        "kgis_fvl_id": 165
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.5825,
          13.024722
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_166",
      "properties": {
        "id": "flood_vulnerable_locations_166",
        "object_id": 166,
        "placemark_id": null,
        "name": "Vasanthappa block Hebbal",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Ganganagar",
        "ward_no": 20,
        "zone": "East",
        "kgis_fvl_id": 166
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.584636,
          13.029777
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_167",
      "properties": {
        "id": "flood_vulnerable_locations_167",
        "object_id": 167,
        "placemark_id": null,
        "name": "Peenya industrial area 3rd phase 1st main road",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "HMT",
        "ward_no": 38,
        "zone": "RR Nagar",
        "kgis_fvl_id": 167
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.520142,
          13.033097
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_168",
      "properties": {
        "id": "flood_vulnerable_locations_168",
        "object_id": 168,
        "placemark_id": null,
        "name": "Bhavani nagara Doddabidarakallu",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Dodda Bidarakallu",
        "ward_no": 40,
        "zone": "RR Nagar",
        "kgis_fvl_id": 168
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.490582,
          13.033173
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_169",
      "properties": {
        "id": "flood_vulnerable_locations_169",
        "object_id": 169,
        "placemark_id": null,
        "name": "A Block of Hebbal",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Hebbala",
        "ward_no": 21,
        "zone": "East",
        "kgis_fvl_id": 169
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.590278,
          13.033333
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_170",
      "properties": {
        "id": "flood_vulnerable_locations_170",
        "object_id": 170,
        "placemark_id": null,
        "name": "Low Laying areas of Chamundi nagar of Hebbal",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Hebbala",
        "ward_no": 21,
        "zone": "East",
        "kgis_fvl_id": 170
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.600278,
          13.033333
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_171",
      "properties": {
        "id": "flood_vulnerable_locations_171",
        "object_id": 171,
        "placemark_id": null,
        "name": "Sun Rise colony of Hebbal",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Hebbala",
        "ward_no": 21,
        "zone": "East",
        "kgis_fvl_id": 171
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.597222,
          13.035556
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_172",
      "properties": {
        "id": "flood_vulnerable_locations_172",
        "object_id": 172,
        "placemark_id": null,
        "name": "Richi's Garden",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Rammurthynagar",
        "ward_no": 26,
        "zone": "Mahadevapura",
        "kgis_fvl_id": 172
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.681111,
          13.036667
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_173",
      "properties": {
        "id": "flood_vulnerable_locations_173",
        "object_id": 173,
        "placemark_id": null,
        "name": "Andanappa layout Doddabidarakallu",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Dodda Bidarakallu",
        "ward_no": 40,
        "zone": "RR Nagar",
        "kgis_fvl_id": 173
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.487117,
          13.036698
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_174",
      "properties": {
        "id": "flood_vulnerable_locations_174",
        "object_id": 174,
        "placemark_id": null,
        "name": "Near bescom office Mattikere",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "J P Park",
        "ward_no": 17,
        "zone": "West",
        "kgis_fvl_id": 174
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.556706,
          13.036736
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_175",
      "properties": {
        "id": "flood_vulnerable_locations_175",
        "object_id": 175,
        "placemark_id": null,
        "name": "HBR Layout",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "HBR Layout",
        "ward_no": 24,
        "zone": "East",
        "kgis_fvl_id": 175
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.638056,
          13.039167
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_176",
      "properties": {
        "id": "flood_vulnerable_locations_176",
        "object_id": 176,
        "placemark_id": null,
        "name": "Near Jalahalli Metro station",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "HMT",
        "ward_no": 38,
        "zone": "RR Nagar",
        "kgis_fvl_id": 176
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.519926,
          13.039729
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_177",
      "properties": {
        "id": "flood_vulnerable_locations_177",
        "object_id": 177,
        "placemark_id": null,
        "name": "Veerannapalya",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Nagavara",
        "ward_no": 23,
        "zone": "East",
        "kgis_fvl_id": 177
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.612222,
          13.041111
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_178",
      "properties": {
        "id": "flood_vulnerable_locations_178",
        "object_id": 178,
        "placemark_id": null,
        "name": "Shambhavinagar",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": null,
        "ward_no": 40,
        "zone": "Dasarahalli",
        "kgis_fvl_id": 178
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.47808,
          13.04137
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_179",
      "properties": {
        "id": "flood_vulnerable_locations_179",
        "object_id": 179,
        "placemark_id": null,
        "name": "Veerannapalya drain near Manpho convention center",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Thanisandra",
        "ward_no": 6,
        "zone": "Yelahanka",
        "kgis_fvl_id": 179
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.615556,
          13.0425
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_180",
      "properties": {
        "id": "flood_vulnerable_locations_180",
        "object_id": 180,
        "placemark_id": null,
        "name": "Near Shani mahathma temple beside Hebbal Flyover",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Byatarayanapura",
        "ward_no": 7,
        "zone": "East",
        "kgis_fvl_id": 180
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.591389,
          13.0425
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_181",
      "properties": {
        "id": "flood_vulnerable_locations_181",
        "object_id": 181,
        "placemark_id": null,
        "name": "Vaddera Palya (Railway track)",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Horamavu",
        "ward_no": 25,
        "zone": "Mahadevapura",
        "kgis_fvl_id": 181
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.644722,
          13.042778
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_182",
      "properties": {
        "id": "flood_vulnerable_locations_182",
        "object_id": 182,
        "placemark_id": null,
        "name": "Kariyannapalya outer ring road, near Varun motors",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Byatarayanapura",
        "ward_no": 7,
        "zone": "Yelahanka",
        "kgis_fvl_id": 182
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.598889,
          13.043056
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_183",
      "properties": {
        "id": "flood_vulnerable_locations_183",
        "object_id": 183,
        "placemark_id": null,
        "name": "Nanda gokula",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "HBR Layout",
        "ward_no": 24,
        "zone": "East",
        "kgis_fvl_id": 183
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.628056,
          13.043611
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_184",
      "properties": {
        "id": "flood_vulnerable_locations_184",
        "object_id": 184,
        "placemark_id": null,
        "name": "Kariyannapalya Bridge over flowed ORR",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Byatarayanapura",
        "ward_no": 7,
        "zone": "Yelahanka",
        "kgis_fvl_id": 184
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.600278,
          13.043611
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_185",
      "properties": {
        "id": "flood_vulnerable_locations_185",
        "object_id": 185,
        "placemark_id": null,
        "name": "Upstreams of Devinagar (junction of Ring road and railway track) of Hebbal",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Radhakrishna Temple",
        "ward_no": 18,
        "zone": "East",
        "kgis_fvl_id": 185
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.570833,
          13.046667
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_186",
      "properties": {
        "id": "flood_vulnerable_locations_186",
        "object_id": 186,
        "placemark_id": null,
        "name": "Gundappa Layout & Belmar Layout",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Chokkasandra",
        "ward_no": 39,
        "zone": "Dasarahalli",
        "kgis_fvl_id": 186
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.50074,
          13.04681
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_187",
      "properties": {
        "id": "flood_vulnerable_locations_187",
        "object_id": 187,
        "placemark_id": null,
        "name": "Manyata tech park, MS Ramaiah north city To element mall",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Thanisandra",
        "ward_no": 6,
        "zone": "Yelahanka",
        "kgis_fvl_id": 187
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.623611,
          13.047222
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_188",
      "properties": {
        "id": "flood_vulnerable_locations_188",
        "object_id": 188,
        "placemark_id": null,
        "name": "From Esteem mall beside Dhobi Ghat to Yogesh nagar bridge",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Byatarayanapura",
        "ward_no": 7,
        "zone": "Yelahanka",
        "kgis_fvl_id": 188
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.593333,
          13.047222
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_189",
      "properties": {
        "id": "flood_vulnerable_locations_189",
        "object_id": 189,
        "placemark_id": null,
        "name": "TATA nagar 8th cross",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Kodigehalli",
        "ward_no": 8,
        "zone": "Yelahanka",
        "kgis_fvl_id": 189
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.571667,
          13.055
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_190",
      "properties": {
        "id": "flood_vulnerable_locations_190",
        "object_id": 190,
        "placemark_id": null,
        "name": "Near Rachanahalli lake inlet",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Thanisandra",
        "ward_no": 6,
        "zone": "Yelahanka",
        "kgis_fvl_id": 190
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.614722,
          13.057778
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_191",
      "properties": {
        "id": "flood_vulnerable_locations_191",
        "object_id": 191,
        "placemark_id": null,
        "name": "Aaimatha layout, Mallasandra",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Shettihalli",
        "ward_no": 12,
        "zone": "Dasarahalli",
        "kgis_fvl_id": 191
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.51178,
          13.06068
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_192",
      "properties": {
        "id": "flood_vulnerable_locations_192",
        "object_id": 192,
        "placemark_id": null,
        "name": "MEI layout",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Bagalakunte",
        "ward_no": 14,
        "zone": "Dasarahalli",
        "kgis_fvl_id": 192
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.50116,
          13.06087
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_193",
      "properties": {
        "id": "flood_vulnerable_locations_193",
        "object_id": 193,
        "placemark_id": null,
        "name": "Kammagondanahalli near MNTI Polytechnic",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Kuvempu Nagar",
        "ward_no": 11,
        "zone": "Dasarahalli",
        "kgis_fvl_id": 193
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.53471,
          13.06407
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_194",
      "properties": {
        "id": "flood_vulnerable_locations_194",
        "object_id": 194,
        "placemark_id": null,
        "name": "Shettihalli & Chikkasandra Village",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Shettihalli",
        "ward_no": 12,
        "zone": "Dasarahalli",
        "kgis_fvl_id": 194
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.51178,
          13.06634
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_195",
      "properties": {
        "id": "flood_vulnerable_locations_195",
        "object_id": 195,
        "placemark_id": null,
        "name": "Siddeswara Layout",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Bagalakunte",
        "ward_no": 14,
        "zone": "Dasarahalli",
        "kgis_fvl_id": 195
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.50065,
          13.06724
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_196",
      "properties": {
        "id": "flood_vulnerable_locations_196",
        "object_id": 196,
        "placemark_id": null,
        "name": "Shivapura tank",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Bagalakunte",
        "ward_no": 14,
        "zone": "Dasarahalli",
        "kgis_fvl_id": 196
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.50065,
          13.06724
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_197",
      "properties": {
        "id": "flood_vulnerable_locations_197",
        "object_id": 197,
        "placemark_id": null,
        "name": "Thindlu to Doddabommasandra tank",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Vidyaranyapura",
        "ward_no": 9,
        "zone": "Yelahanka",
        "kgis_fvl_id": 197
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.562778,
          13.069167
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_198",
      "properties": {
        "id": "flood_vulnerable_locations_198",
        "object_id": 198,
        "placemark_id": null,
        "name": "LBSnagar Yelahanka",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Yelahanka Satellite Town",
        "ward_no": 4,
        "zone": "Yelahanka",
        "kgis_fvl_id": 198
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.593611,
          13.0925
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_199",
      "properties": {
        "id": "flood_vulnerable_locations_199",
        "object_id": 199,
        "placemark_id": null,
        "name": "Kogilu cross behind Udupi Grand hotel",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Kempegowda",
        "ward_no": 1,
        "zone": "Yelahanka",
        "kgis_fvl_id": 199
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.601111,
          13.103056
        ]
      }
    },
    {
      "type": "Feature",
      "id": "flood_vulnerable_locations_200",
      "properties": {
        "id": "flood_vulnerable_locations_200",
        "object_id": 200,
        "placemark_id": null,
        "name": "Kondappa layout",
        "category": "FLOOD_VULNERABLE_LOCATION",
        "source_dataset": "flood_vulnerable_locations",
        "source_file": "Map of Locations Vulnerable to Flooding in....kml",
        "ward_name": "Kempegowda",
        "ward_no": 1,
        "zone": "Yelahanka",
        "kgis_fvl_id": 200
      },
      "geometry": {
        "type": "Point",
        "coordinates": [
          77.593333,
          13.110278
        ]
      }
    }
  ]
};

export function getFloodLocationsByCategory(category) {
  if (!category) return BENGALURU_FLOOD_LOCATIONS.features;
  return BENGALURU_FLOOD_LOCATIONS.features.filter(
    (f) => f.properties.category === category
  );
}

export default BENGALURU_FLOOD_LOCATIONS;
