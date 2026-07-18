"use client";
import { useState } from "react";
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";

export default function Home() {
  const [qrData, setQrData] = useState("");
  const [bg, setBg] = useState("#f8f2ec");
  const [fg, setFg] = useState("#552048");
  const [finderFrame, setFinderFrame] = useState("square");
  const [finderCenter, setFinderCenter] = useState("square");
  const [moduleShape, setModuleShape] = useState("square");
  const [loading, setLoading] = useState(false);
  const [pngLoading, setPngLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [svgResult, setSvgResult] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSvgResult(null);
    
    const payload = { qrData, backgroundColor: bg, foregroundColor: fg, finderFrame, finderCenter, moduleShape };
    
    try {
      const response = await fetch("/api/qrcode", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: "Request failed" }));
        throw new Error(errorData.error || `HTTP error! status: ${response.status}`);
      }
      
      const svg = await response.text();
      setSvgResult(svg);
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setLoading(false);
    }
  }

  function downloadBlob(blob: Blob, filename: string) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  function handleSvgDownload() {
    if (!svgResult) return;

    const blob = new Blob([svgResult], { type: "image/svg+xml" });
    downloadBlob(blob, "qrcode.svg");
  }

  async function handlePngDownload() {
    if (!svgResult) return;

    setPngLoading(true);
    setError(null);

    const svgBlob = new Blob([svgResult], { type: "image/svg+xml" });
    const svgUrl = URL.createObjectURL(svgBlob);

    try {
      const svgDocument = new DOMParser().parseFromString(svgResult, "image/svg+xml");
      if (svgDocument.querySelector("parsererror")) {
        throw new Error("The generated QR code could not be converted to PNG");
      }

      const svgElement = svgDocument.documentElement;
      const viewBox = svgElement
        .getAttribute("viewBox")
        ?.trim()
        .split(/[\s,]+/)
        .map(Number);
      const viewBoxWidth = viewBox?.length === 4 ? viewBox[2] : undefined;
      const viewBoxHeight = viewBox?.length === 4 ? viewBox[3] : undefined;
      const widthAttribute = Number.parseFloat(svgElement.getAttribute("width") ?? "");
      const heightAttribute = Number.parseFloat(svgElement.getAttribute("height") ?? "");

      const image = new Image();
      await new Promise<void>((resolve, reject) => {
        image.onload = () => resolve();
        image.onerror = () => reject(new Error("The generated QR code could not be loaded"));
        image.src = svgUrl;
      });

      const width = Math.round(
        (Number.isFinite(widthAttribute) && widthAttribute > 0
          ? widthAttribute
          : viewBoxWidth) || image.naturalWidth || 1024
      );
      const height = Math.round(
        (Number.isFinite(heightAttribute) && heightAttribute > 0
          ? heightAttribute
          : viewBoxHeight) || image.naturalHeight || width
      );
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;

      const context = canvas.getContext("2d");
      if (!context) {
        throw new Error("PNG export is not supported by this browser");
      }

      context.drawImage(image, 0, 0, width, height);
      const pngBlob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob((blob) => {
          if (blob) {
            resolve(blob);
          } else {
            reject(new Error("The PNG file could not be created"));
          }
        }, "image/png");
      });

      downloadBlob(pngBlob, "qrcode.png");
    } catch (err) {
      setError(err instanceof Error ? err.message : "The PNG file could not be created");
    } finally {
      URL.revokeObjectURL(svgUrl);
      setPngLoading(false);
    }
  }

  const formCard = (
    <Card className="w-full max-w-lg lg:w-[400px] lg:min-w-[400px] lg:self-stretch flex flex-col transition-all duration-500 ease-in-out">
      <CardHeader>
        <CardTitle>QR Maker by @nowxnick</CardTitle>
      </CardHeader>
      <form onSubmit={onSubmit} className="flex flex-col flex-1">
        <CardContent className="flex-1">
          <div className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="qrData">QR Data (url)</Label>
              <Input id="qrData" placeholder="https://example.com" value={qrData} onChange={(e) => setQrData(e.target.value)} required />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label htmlFor="bg">Background color</Label>
                <Input id="bg" type="color" value={bg} onChange={(e) => setBg(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="fg">Foreground color</Label>
                <Input id="fg" type="color" value={fg} onChange={(e) => setFg(e.target.value)} />
              </div>
            </div>

            {/* Finder frame shape */}
            <div className="space-y-2">
              <Label>Finder frame shape</Label>
              <Select value={finderFrame} onValueChange={setFinderFrame}>
                <SelectTrigger className="w-full"><SelectValue placeholder="Select shape" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="square">square</SelectItem>
                  <SelectItem value="rounded">rounded</SelectItem>
                  <SelectItem value="circle">circle</SelectItem>
                  <SelectItem value="diamond">diamond</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Finder center shape */}
            <div className="space-y-2">
              <Label>Finder center shape</Label>
              <Select value={finderCenter} onValueChange={setFinderCenter}>
                <SelectTrigger className="w-full"><SelectValue placeholder="Select shape" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="square">square</SelectItem>
                  <SelectItem value="rounded">rounded</SelectItem>
                  <SelectItem value="circle">circle</SelectItem>
                  <SelectItem value="diamond">diamond</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Module shape */}
            <div className="space-y-2">
              <Label>Module shape</Label>
              <Select value={moduleShape} onValueChange={setModuleShape}>
                <SelectTrigger className="w-full"><SelectValue placeholder="Select shape" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="square">square</SelectItem>
                  <SelectItem value="rounded">rounded</SelectItem>
                  <SelectItem value="circle">circle</SelectItem>
                  <SelectItem value="diamond">diamond</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          
          {error && (
            <div className="mt-4 p-4 bg-destructive/10 text-destructive rounded-md">
              <p className="text-sm">{error}</p>
            </div>
          )}
        </CardContent>
        <CardFooter className="mt-4">
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? "Generating..." : "Submit"}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );

  return (
    <div className="min-h-screen w-full flex items-center justify-center p-6 bg-background">
      <div className={`w-full transition-all duration-500 ease-in-out ${svgResult ? "max-w-fit" : "max-w-lg flex justify-center"}`}>
        <div className={`flex transition-all duration-500 ease-in-out ${svgResult ? "flex-col lg:flex-row gap-6 items-center lg:items-stretch" : "flex-col items-center"}`}>
          {formCard}
          {svgResult && (
            <Card className="w-fit lg:min-w-[400px] lg:self-stretch flex flex-col animate-[fadeIn_0.5s_ease-in-out_forwards] lg:animate-[fadeInSlide_0.5s_ease-in-out_forwards]">
              <CardHeader>
                <CardTitle>QR Code</CardTitle>
              </CardHeader>
              <CardContent className="flex-1">
                <div className="flex justify-center p-4 bg-muted rounded-md">
                  <div dangerouslySetInnerHTML={{ __html: svgResult }} />
                </div>
              </CardContent>
              <CardFooter className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2">
                <Button onClick={handleSvgDownload} className="w-full">
                  Download SVG
                </Button>
                <Button onClick={handlePngDownload} className="w-full" disabled={pngLoading}>
                  {pngLoading ? "Creating PNG..." : "Download PNG"}
                </Button>
              </CardFooter>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
