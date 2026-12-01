import type {
  DatePrecision,
  EvidenceKind,
  LocationPrecision,
  SourceKind,
} from "./enums";

// The index is an auditable 0 to 100 checklist of objective criteria. It says how
// well a case is documented, never whether it is true.
export const DOCUMENTATION_INDEX_WEIGHTS = {
  independentSources: 20,
  officialRecord: 25,
  multipleWitnesses: 20,
  complementaryEvidence: 20,
  spatialPrecision: 8,
  temporalPrecision: 7,
} as const;

export type DocumentationCriterion = keyof typeof DOCUMENTATION_INDEX_WEIGHTS;

export type DocumentationIndexInput = {
  sources: ReadonlyArray<{ kind: SourceKind; publisher: string | null }>;
  witnessPersonIds: ReadonlyArray<string>;
  evidenceKinds: ReadonlyArray<EvidenceKind>;
  locationPrecision: LocationPrecision;
  datePrecision: DatePrecision;
};

export type DocumentationIndex = {
  score: number;
  breakdown: Record<DocumentationCriterion, number>;
};

const PRECISE_LOCATIONS: ReadonlySet<LocationPrecision> = new Set([
  "EXACT_SITE",
  "NEIGHBORHOOD",
]);

function countDistinctPublishers(sources: DocumentationIndexInput["sources"]) {
  const publishers = sources
    .map((source) => source.publisher?.trim().toLowerCase())
    .filter((publisher): publisher is string => Boolean(publisher));
  return new Set(publishers).size;
}

export function calculateDocumentationIndex(
  input: DocumentationIndexInput,
): DocumentationIndex {
  const weights = DOCUMENTATION_INDEX_WEIGHTS;

  // Independence means different publishers. Sources without a publisher are
  // never counted as independent.
  const breakdown: Record<DocumentationCriterion, number> = {
    independentSources:
      countDistinctPublishers(input.sources) >= 2 ? weights.independentSources : 0,
    officialRecord: input.sources.some((source) => source.kind === "OFFICIAL_RECORD")
      ? weights.officialRecord
      : 0,
    multipleWitnesses:
      new Set(input.witnessPersonIds).size >= 2 ? weights.multipleWitnesses : 0,
    complementaryEvidence:
      input.evidenceKinds.length > 0 ? weights.complementaryEvidence : 0,
    spatialPrecision: PRECISE_LOCATIONS.has(input.locationPrecision)
      ? weights.spatialPrecision
      : 0,
    temporalPrecision:
      input.datePrecision === "EXACT" ? weights.temporalPrecision : 0,
  };

  const score = Object.values(breakdown).reduce((sum, points) => sum + points, 0);
  return { score, breakdown };
}
