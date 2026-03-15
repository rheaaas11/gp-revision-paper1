import { useEffect, useRef, useState } from "react";
import * as d3 from "d3";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/src/components/ui/card";
import { Button } from "@/src/components/ui/button";
import { RefreshCw, ExternalLink, X } from "lucide-react";

export function ResearchBoard({ evidenceList }: { evidenceList: any[] }) {
  const svgRef = useRef<SVGSVGElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [dimensions, setDimensions] = useState({ width: 800, height: 600 });
  const [selectedNode, setSelectedNode] = useState<any | null>(null);

  useEffect(() => {
    if (containerRef.current) {
      setDimensions({
        width: containerRef.current.clientWidth,
        height: containerRef.current.clientHeight,
      });
    }
  }, []);

  useEffect(() => {
    if (!svgRef.current || evidenceList.length === 0) return;

    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove();

    const width = dimensions.width;
    const height = dimensions.height;

    // Create nodes and links based on evidence categories and items
    const nodes: any[] = [{ id: "Central Theme", group: "root", radius: 30 }];
    const links: any[] = [];

    const categories = new Set(evidenceList.map(e => e.category));
    categories.forEach(cat => {
      nodes.push({ id: cat, group: "category", radius: 20 });
      links.push({ source: "Central Theme", target: cat, value: 2 });
    });

    evidenceList.forEach((ev, i) => {
      const nodeId = `ev-${i}`;
      nodes.push({ id: nodeId, label: ev.title, group: "evidence", radius: 10, data: ev });
      links.push({ source: ev.category, target: nodeId, value: 1 });
    });

    const simulation = d3.forceSimulation(nodes)
      .force("link", d3.forceLink(links).id((d: any) => d.id).distance(100))
      .force("charge", d3.forceManyBody().strength(-300))
      .force("center", d3.forceCenter(width / 2, height / 2))
      .force("collide", d3.forceCollide().radius((d: any) => d.radius + 5));

    const link = svg.append("g")
      .attr("stroke", "#94a3b8")
      .attr("stroke-opacity", 0.6)
      .selectAll("line")
      .data(links)
      .join("line")
      .attr("stroke-width", (d: any) => Math.sqrt(d.value));

    const node = svg.append("g")
      .attr("stroke", "#fff")
      .attr("stroke-width", 1.5)
      .selectAll("circle")
      .data(nodes)
      .join("circle")
      .attr("r", (d: any) => d.radius)
      .attr("fill", (d: any) => {
        if (d.group === "root") return "#5a5a40"; // muted olive
        if (d.group === "category") return "#0ea5e9"; // sky-500
        return "#10b981"; // emerald-500
      })
      .attr("cursor", "pointer")
      .on("click", (event, d) => {
        if (d.group === "evidence") {
          setSelectedNode(d.data);
        } else {
          setSelectedNode(null);
        }
      })
      .call(drag(simulation) as any);

    node.append("title")
      .text((d: any) => d.label || d.id);

    const labels = svg.append("g")
      .selectAll("text")
      .data(nodes)
      .join("text")
      .attr("dy", 4)
      .attr("dx", (d: any) => d.radius + 5)
      .text((d: any) => d.label ? (d.label.length > 20 ? d.label.substring(0, 20) + '...' : d.label) : d.id)
      .attr("font-size", "10px")
      .attr("fill", "#334155")
      .attr("pointer-events", "none");

    simulation.on("tick", () => {
      link
        .attr("x1", (d: any) => d.source.x)
        .attr("y1", (d: any) => d.source.y)
        .attr("x2", (d: any) => d.target.x)
        .attr("y2", (d: any) => d.target.y);

      node
        .attr("cx", (d: any) => d.x)
        .attr("cy", (d: any) => d.y);

      labels
        .attr("x", (d: any) => d.x)
        .attr("y", (d: any) => d.y);
    });

    function drag(simulation: any) {
      function dragstarted(event: any) {
        if (!event.active) simulation.alphaTarget(0.3).restart();
        event.subject.fx = event.subject.x;
        event.subject.fy = event.subject.y;
      }

      function dragged(event: any) {
        event.subject.fx = event.x;
        event.subject.fy = event.y;
      }

      function dragended(event: any) {
        if (!event.active) simulation.alphaTarget(0);
        event.subject.fx = null;
        event.subject.fy = null;
      }

      return d3.drag()
        .on("start", dragstarted)
        .on("drag", dragged)
        .on("end", dragended);
    }

    return () => {
      simulation.stop();
    };
  }, [evidenceList, dimensions]);

  return (
    <div className="space-y-6 h-full flex flex-col">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-slate-900">Research Board</h2>
          <p className="text-slate-500">Visual knowledge graph of your saved evidence. Click on nodes to view details.</p>
        </div>
        <Button variant="outline" onClick={() => setDimensions({ ...dimensions })}>
          <RefreshCw className="mr-2 h-4 w-4" /> Recenter
        </Button>
      </div>

      <div className="flex-1 flex gap-6 min-h-[600px]">
        <Card className="flex-1 flex flex-col">
          <CardHeader className="pb-2">
            <CardTitle>Knowledge Graph</CardTitle>
            <CardDescription>Drag nodes to explore connections between categories and evidence.</CardDescription>
          </CardHeader>
          <CardContent className="flex-1 p-0 relative" ref={containerRef}>
            {evidenceList.length === 0 ? (
              <div className="absolute inset-0 flex items-center justify-center text-slate-400 text-sm">
                Save evidence to the bank to visualize connections here.
              </div>
            ) : (
              <svg
                ref={svgRef}
                width={dimensions.width}
                height={dimensions.height}
                className="w-full h-full bg-slate-50/50 rounded-b-xl"
              />
            )}
          </CardContent>
        </Card>

        {selectedNode && (
          <Card className="w-80 flex-shrink-0 flex flex-col h-full overflow-hidden animate-in slide-in-from-right-8">
            <CardHeader className="pb-4 border-b border-slate-100 flex flex-row items-start justify-between space-y-0">
              <div>
                <CardTitle className="text-lg leading-tight">{selectedNode.title}</CardTitle>
                <CardDescription className="mt-1">{selectedNode.category} • {selectedNode.type}</CardDescription>
              </div>
              <Button variant="ghost" size="icon" onClick={() => setSelectedNode(null)} className="-mt-2 -mr-2">
                <X className="h-4 w-4" />
              </Button>
            </CardHeader>
            <CardContent className="flex-1 overflow-y-auto p-4 space-y-4">
              <div>
                <h4 className="text-sm font-semibold text-slate-900 mb-1">Details</h4>
                <p className="text-sm text-slate-600 leading-relaxed">{selectedNode.content}</p>
              </div>
              {selectedNode.source && (
                <div>
                  <h4 className="text-sm font-semibold text-slate-900 mb-1">Source</h4>
                  <div className="flex items-start gap-2 text-sm text-[#5a5a40] bg-[#f9f7f2] p-3 rounded-lg">
                    <ExternalLink className="h-4 w-4 mt-0.5 flex-shrink-0" />
                    {selectedNode.source.startsWith('http') ? (
                      <a href={selectedNode.source} target="_blank" rel="noopener noreferrer" className="hover:underline break-all">
                        {selectedNode.source}
                      </a>
                    ) : (
                      <span className="break-words">{selectedNode.source}</span>
                    )}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
