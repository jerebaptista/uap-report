"use client";

import { useState, useCallback, useRef, useEffect, useMemo } from "react";
import { MapView, type MapMarker, type MapViewHandle } from "@/components/map/MapView";
import { MapCaseDetailContent } from "@/components/map/MapCaseDrawer";
import { MapHeader } from "@/components/layout/MapHeader";
import { CaseCard } from "@/components/casos/CaseCard";
import { searchCases } from "@/lib/search-cases";
import type { CaseMapMarker } from "@/lib/cases-db";
import type { CaseListItem } from "@/data/casos";
import { MapPin } from "lucide-react";

type HomeMapClientProps = {
  markers: CaseMapMarker[];
  caseList: CaseListItem[];
};

const MARKER_SLUGS = (markers: CaseMapMarker[]) => new Set(markers.map((m) => m.slug));
const SUGGESTIONS_LIMIT = 6;
const DEFAULT_SUGGESTIONS_LIMIT = 8; // ao focar com campo vazio, exibe estes casos (estilo Google Maps)
const RESULTS_LIMIT = 30;

type SelectedCaseSource = "search" | "map" | null;

export function HomeMapClient({ markers, caseList }: HomeMapClientProps) {
  const [selectedCase, setSelectedCase] = useState<MapMarker | null>(null);
  const [selectedCaseSource, setSelectedCaseSource] = useState<SelectedCaseSource>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);
  const [searchDrawerOpen, setSearchDrawerOpen] = useState(false);
  const [searchResults, setSearchResults] = useState<CaseListItem[]>([]);
  const mapViewRef = useRef<MapViewHandle>(null);
  /** Ref: mostra botão Voltar quando o caso foi aberto pela busca (não depende de estado; evita sumir em re-renders/Strict Mode). */
  const showBackButtonRef = useRef(false);
  const markerSlugs = useMemo(() => MARKER_SLUGS(markers), [markers]);
  const markerBySlug = useMemo(() => {
    const m: Record<string, MapMarker> = {};
    markers.forEach((marker) => { m[marker.slug] = marker; });
    return m;
  }, [markers]);

  const onSelectCase = useCallback((item: MapMarker) => {
    showBackButtonRef.current = false;
    setSelectedCase(item);
    setSelectedCaseSource("map");
    setSearchQuery(item.title);
  }, []);

  useEffect(() => {
    mapViewRef.current?.updateSelectedMarker(selectedCase?.slug ?? null);
  }, [selectedCase?.slug]);

  /** Sugestões ao digitar OU ao focar com campo vazio (casos no mapa, estilo Google Maps). */
  const suggestions = useMemo(() => {
    const q = searchQuery.trim();
    if (q) {
      return searchCases(caseList, q, { markerSlugs, limit: SUGGESTIONS_LIMIT });
    }
    return caseList
      .filter((c) => markerSlugs.has(c.slug))
      .slice(0, DEFAULT_SUGGESTIONS_LIMIT);
  }, [caseList, searchQuery, markerSlugs]);

  const handleSearchSubmit = useCallback(
    (query: string) => {
      const q = query.trim();
      if (!q) {
        setSearchDrawerOpen(false);
        return;
      }
      const results = searchCases(caseList, q, { markerSlugs, limit: RESULTS_LIMIT });
      setSearchResults(results);
      setSearchDrawerOpen(true);
    },
    [caseList, markerSlugs]
  );

  const handleSelectSuggestion = useCallback((slug: string, title: string) => {
    setSearchQuery(title);
    handleSearchSubmit(title);
  }, [handleSearchSubmit]);

  const handleCaseCardClick = useCallback(
    (slug: string) => {
      const marker = markerBySlug[slug];
      if (marker) {
        showBackButtonRef.current = true;
        mapViewRef.current?.flyToCaseAndSelect(slug);
        setSelectedCase(marker);
        setSelectedCaseSource("search");
        setSearchDrawerOpen(false);
      }
    },
    [markerBySlug]
  );

  const handleBackToSearchResults = useCallback(() => {
    showBackButtonRef.current = false;
    setSelectedCase(null);
    setSelectedCaseSource(null);
    setSearchDrawerOpen(true);
  }, []);

  const handleClearSearch = useCallback(() => {
    showBackButtonRef.current = false;
    setSearchQuery("");
    setSuggestionsOpen(false);
    setSearchDrawerOpen(false);
    setSelectedCase(null);
    setSelectedCaseSource(null);
    setSearchResults([]);
  }, []);

  const handleClearSearchRef = useRef(handleClearSearch);
  handleClearSearchRef.current = handleClearSearch;

  useEffect(() => {
    if (selectedCase == null) return;
    const onDocumentMouseDown = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (target.closest?.(".mapboxgl-marker")) return;
      if (target.closest?.("[data-map-header]")) return;
      if (target.closest?.(".mapboxgl-ctrl") && !target.closest?.(".map-style-switcher")) return;
      handleClearSearchRef.current();
    };
    document.addEventListener("mousedown", onDocumentMouseDown, true);
    return () => document.removeEventListener("mousedown", onDocumentMouseDown, true);
  }, [selectedCase]);

  /** Tudo dentro do mesmo componente de busca: sugestões | resultados | sem resultados | detalhe do caso */
  const showSearchContent =
    suggestionsOpen || searchDrawerOpen || !!selectedCase;

  const searchContent = useMemo(() => {
    if (selectedCase) {
      return (
        <div
          key={`case-detail-${selectedCase.slug}`}
          className="flex flex-col min-h-0 overflow-y-auto flex-1"
        >
          <MapCaseDetailContent
            case={selectedCase}
            onBack={showBackButtonRef.current ? handleBackToSearchResults : undefined}
          />
        </div>
      );
    }
    if (searchDrawerOpen) {
      if (searchResults.length === 0) {
        return (
          <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
            <p className="text-sm text-muted-foreground">
              Nenhum caso encontrado para essa busca.
            </p>
          </div>
        );
      }
      return (
        <div className="flex flex-col overflow-y-auto py-2 px-2 space-y-2 min-h-0 flex-1">
          <p className="text-xs font-medium text-muted-foreground px-2 pb-1">Resultados</p>
          {searchResults.map((item) => (
            <CaseCard
              key={item.slug}
              {...item}
              onNavigate={() => handleCaseCardClick(item.slug)}
            />
          ))}
        </div>
      );
    }
    if (suggestionsOpen && suggestions.length > 0) {
      return (
        <ul className="p-2 max-h-[320px] overflow-y-auto" role="listbox">
          {suggestions.map((c) => (
            <li key={c.slug} role="option">
              <button
                type="button"
                className="w-full flex items-center gap-3 text-left p-2 text-sm hover:bg-muted focus:bg-muted focus:outline-none rounded-lg transition-colors"
                onMouseDown={(e) => {
                  e.preventDefault();
                  handleSelectSuggestion(c.slug, c.title);
                }}
              >
                <MapPin className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
                <span className="truncate">{c.title}</span>
              </button>
            </li>
          ))}
        </ul>
      );
    }
    return null;
  }, [
    selectedCase,
    searchDrawerOpen,
    searchResults,
    suggestionsOpen,
    suggestions,
    handleBackToSearchResults,
    handleCaseCardClick,
    handleSelectSuggestion,
  ]);

  return (
    <main className="fixed inset-0 top-0 left-0 right-0 bottom-0">
      <MapHeader
        searchProps={{
          value: searchQuery,
          onChange: setSearchQuery,
          onSubmit: handleSearchSubmit,
          suggestions: suggestions.map((c) => ({ slug: c.slug, title: c.title })),
          onSelectSuggestion: handleSelectSuggestion,
          onSuggestionsOpenChange: setSuggestionsOpen,
          onClear: handleClearSearch,
        }}
        searchContent={searchContent}
        showSearchContent={showSearchContent && !!searchContent}
      />
      <MapView
        ref={mapViewRef}
        markers={markers}
        className="h-full w-full min-h-full rounded-none"
        onSelectCase={onSelectCase}
        onDeselect={handleClearSearch}
      />
    </main>
  );
}
