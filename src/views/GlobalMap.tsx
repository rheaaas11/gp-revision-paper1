import { useState, useRef } from "react";
import * as d3 from "d3";
import { Card, CardContent, CardHeader, CardTitle } from "@/src/components/ui/card";
import { Button } from "@/src/components/ui/button";
import Markdown from "react-markdown";
import { Loader2, Globe2, MapPin, Search, BookOpenText } from "lucide-react";
import { ComposableMap, Geographies, Geography, ZoomableGroup } from "react-simple-maps";
import { Tooltip } from "react-tooltip";
import "react-tooltip/dist/react-tooltip.css";
import { Banner } from "../components/Banner";
import { db, auth, collection, addDoc, serverTimestamp } from "@/src/firebase";
import { generateAIContent } from "../lib/ai";

const geoUrl = "https://cdn.jsdelivr.net/npm/world-atlas@2/countries-50m.json";

const CONTINENTS = [
  { name: "World", center: [0, 20], zoom: 1 },
  { name: "Asia", center: [103.8, 1.3], zoom: 8 },
  { name: "Europe", center: [15, 50], zoom: 3 },
  { name: "Africa", center: [20, 0], zoom: 2 },
  { name: "North America", center: [-100, 40], zoom: 2 },
  { name: "South America", center: [-60, -15], zoom: 2 },
  { name: "Oceania", center: [135, -25], zoom: 3 },
];

const MapChart = ({ onCountryClick, selectedCountry, setTooltipContent, position, setPosition }: { 
  onCountryClick: (country: string) => void, 
  selectedCountry: string | null, 
  setTooltipContent: (content: string) => void, 
  position: { coordinates: [number, number], zoom: number },
  setPosition: (pos: { coordinates: [number, number], zoom: number }) => void
}) => {
  const colorScale = d3.scaleSequential(d3.interpolateSpectral).domain([0, 100]);

  return (
    <ComposableMap width={800} height={400} projection="geoMercator" projectionConfig={{ scale: 120 }} className="w-full h-full outline-none">
      <ZoomableGroup 
        center={position.coordinates as [number, number]} 
        zoom={position.zoom}
        onMoveEnd={(transform) => setPosition(transform)}
      >
        <Geographies geography={geoUrl}>
          {({ geographies }) =>
            geographies.map((geo) => {
              const countryName = geo.properties.name;
              const isSelected = selectedCountry === countryName;
              const colorValue = (countryName.length * 13) % 100;
              const fillColor = isSelected ? "#f59e0b" : colorScale(colorValue);
              
              return (
                <Geography
                  key={geo.rsmKey}
                  geography={geo}
                  onClick={() => onCountryClick(countryName)}
                  onMouseEnter={() => {
                    setTooltipContent(countryName);
                  }}
                  onMouseLeave={() => {
                    setTooltipContent("");
                  }}
                  data-tooltip-id="map-tooltip"
                  style={{
                    default: {
                      fill: fillColor,
                      stroke: "white",
                      strokeWidth: 0.2,
                      outline: "none",
                      transition: "all 0.2s",
                    },
                    hover: {
                      fill: "#f59e0b",
                      stroke: "white",
                      strokeWidth: 0.5,
                      outline: "none",
                      cursor: "pointer",
                      transition: "all 0.2s",
                    },
                    pressed: {
                      fill: "#f59e0b",
                      stroke: "white",
                      strokeWidth: 0.5,
                      outline: "none",
                    },
                  }}
                />
              );
            })
          }
        </Geographies>
      </ZoomableGroup>
    </ComposableMap>
  );
};

export function GlobalMap() {
  const [selectedCountry, setSelectedCountry] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<string>("GENERAL");
  const [insights, setInsights] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [position, setPosition] = useState({ coordinates: [0, 20] as [number, number], zoom: 1 });
  const [tooltipContent, setTooltipContent] = useState("");

  const CATEGORIES = [
    "GENERAL", "Technology", "Environment", "Media", "Culture", "Gender", "Scientific advancements", "Social issues"
  ];

  const handleZoomIn = () => {
    if (position.zoom >= 8) return;
    setPosition((pos) => ({ ...pos, zoom: pos.zoom * 2 }));
  };

  const handleZoomOut = () => {
    if (position.zoom <= 1) return;
    setPosition((pos) => ({ ...pos, zoom: pos.zoom / 2 }));
  };

  const handleContinentChange = (continentName: string) => {
    const continent = CONTINENTS.find(c => c.name === continentName);
    if (continent) {
      setPosition({ coordinates: continent.center as [number, number], zoom: continent.zoom });
    }
  };

  const fetchInsights = async (country: string, category: string) => {
    setLoading(true);
    try {
      const prompt = category === "GENERAL" 
        ? `Provide a structured summary of key insights for ${country} from 2024 to the present day useful for General Paper essays. Include: Key policies, Innovations, Culture, Challenges, Notable news from articles such as NYT and ST (Straits Times). Ensure the information is recent and diverse.`
        : `Provide a list of recent examples (from 2024-present) and direct article links for ${category} in ${country} for General Paper essays. Use ONLY sources from: Straits Times, CNA, or New York Times. Format as a list of examples with links.`;
      
      const resultText = await generateAIContent({
        prompt,
        systemInstruction: "You are a highly experienced General Paper (GP) teacher in a top Junior College. Provide examiner-level insights."
      });

      setInsights(prev => ({ ...prev, [category]: resultText }));

      // Save to history
      if (auth.currentUser && !auth.currentUser.isAnonymous) {
        await addDoc(collection(db, "history"), {
          userId: auth.currentUser.uid,
          tool: "Explorer (Map)",
          query: `${country} - ${category}`,
          result: resultText.substring(0, 200) + "...",
          timestamp: serverTimestamp()
        });
      }
    } catch (error: any) {
      console.error(error);
      setInsights(prev => ({ ...prev, [category]: `### ⚠️ Error\n${error.message || "Error generating insights. Please try again."}` }));
    } finally {
      setLoading(false);
    }
  };

  const handleCountryClick = (country: string) => {
    setSelectedCountry(country);
    setActiveTab("GENERAL");
    setInsights({});
    fetchInsights(country, "GENERAL");
  };

  const handleTabChange = (category: string) => {
    setActiveTab(category);
    if (!insights[category] && selectedCountry) {
      fetchInsights(selectedCountry, category);
    }
  };

  return (
    <div className="space-y-6">
      <Banner 
        title="Explorer"
        description="Map global issues for academic discourse with real-time insights."
        icon={<Globe2 className="w-5 h-5 text-white" />}
        gradientClass="from-indigo-600 to-blue-600"
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <Card className="lg:col-span-2 rounded-2xl shadow-sm border-slate-100 bg-white overflow-hidden">
          <CardHeader className="flex flex-row items-center justify-between pb-2 border-b border-slate-100">
            <CardTitle className="flex items-center gap-2 font-display text-lg">
              <Globe2 className="w-5 h-5 text-indigo-600" />
              Interactive Research Map
            </CardTitle>
            <div className="flex gap-1">
              <Button size="sm" variant="outline" className="rounded-lg border-slate-100 hover:bg-slate-50 h-8 w-8" onClick={handleZoomOut}>-</Button>
              <Button size="sm" variant="outline" className="rounded-lg border-slate-100 hover:bg-slate-50 h-8 w-8" onClick={handleZoomIn}>+</Button>
            </div>
          </CardHeader>
          <CardContent className="h-[400px] p-0 bg-slate-50 relative">
            <div className="absolute top-2 left-2 z-10 flex flex-col gap-1">
              {CONTINENTS.map(c => (
                <Button 
                  key={c.name} 
                  variant="secondary"
                  size="sm"
                  className="rounded-lg bg-white/80 hover:bg-white text-slate-700 shadow-sm border border-slate-100 text-xs h-7"
                  onClick={() => handleContinentChange(c.name)}
                >
                  {c.name}
                </Button>
              ))}
            </div>
            <MapChart 
              onCountryClick={handleCountryClick} 
              selectedCountry={selectedCountry} 
              setTooltipContent={setTooltipContent} 
              position={position}
              setPosition={setPosition}
            />
            <Tooltip id="map-tooltip">{tooltipContent}</Tooltip>
          </CardContent>
        </Card>

        {selectedCountry && (
          <Card className="rounded-2xl shadow-sm border-slate-100 bg-white flex flex-col">
            <CardHeader className="border-b border-slate-100 pb-2">
              <CardTitle className="font-display text-xl">Insights: {selectedCountry}</CardTitle>
              <div className="flex flex-wrap gap-1 mt-2">
                {CATEGORIES.map(cat => (
                  <Button
                    key={cat}
                    variant={activeTab === cat ? "default" : "outline"}
                    size="sm"
                    className={`rounded-lg text-[10px] h-7 ${activeTab === cat ? "bg-indigo-600 text-white hover:bg-indigo-700" : "border-slate-100 text-slate-600 hover:bg-slate-50"}`}
                    onClick={() => handleTabChange(cat)}
                  >
                    {cat}
                  </Button>
                ))}
              </div>
            </CardHeader>
            <CardContent className="pt-4 flex-1 overflow-y-auto">
              {loading ? (
                <div className="h-full flex flex-col items-center justify-center text-slate-500 space-y-2">
                  <Loader2 className="w-6 h-6 animate-spin text-indigo-600" />
                  <p className="font-display italic text-xs">Synthesizing data for {selectedCountry}...</p>
                </div>
              ) : insights[activeTab] ? (
                <div className="prose prose-xs max-w-none">
                  <Markdown>{insights[activeTab]}</Markdown>
                </div>
              ) : (
                <div className="text-slate-500 text-xs text-center font-display italic">
                  No insights available for this category.
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
