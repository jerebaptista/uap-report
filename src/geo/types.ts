export interface GeoStateRecord {
  ibgeCode: string;
  abbreviation: string;
  name: string;
  nameNormalized: string;
  latitude: number;
  longitude: number;
}

export interface GeoMunicipalityRecord {
  ibgeCode: string;
  name: string;
  nameNormalized: string;
  uf: string;
  latitude: number;
  longitude: number;
}

export interface GeoGazetteer {
  states: GeoStateRecord[];
  municipalities: GeoMunicipalityRecord[];
}
