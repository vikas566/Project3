import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Editor } from "@monaco-editor/react";
import { motion, AnimatePresence } from "framer-motion";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Toggle } from "@/components/ui/toggle";
import { Slider } from "@/components/ui/slider";
import { Separator } from "@/components/ui/separator";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { toast } from "sonner";
import { Copy, Download, Maximize2, Monitor, PanelLeftRight, Play, RotateCcw, Share2, SplitSquareVertical, Square, Upload } from "lucide-react";
import LZString from "lz-string";

/* ------------------- DEFAULT TEMPLATES ------------------- */
const DEFAULT_HTML = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Live Preview</title>
  </head>
  <body>
    <main>
      <h1>Hello, Live Preview 👋</h1>
      <p>Edit HTML, CSS, and JS on the left. Changes update automatically.</p>
      <button id="btn">Click me</button>
      <div id="time"></div>
    </main>
  </body>
</html>`;

const DEFAULT_CSS = `body{ font-family: system-ui, sans-serif; margin:32px }
button{ background:#4f46e5; color:#fff; border:none; padding:10px 14px; border-radius:10px; cursor:pointer }`;

const DEFAULT_JS = `const btn = document.getElementById('btn');
const time = document.getElementById('time');
btn?.addEventListener('click', ()=> alert('It works!'));
setInterval(()=>{ time.textContent = new Date().toLocaleTimeString(); }, 1000);`;

/* ------------------- UTILITIES ------------------- */
function useDebounced(value, delay) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(id);
  }, [value, delay]);
  return debounced;
}

const LS_KEY = "ocelv-snippet";

function encodeState(state) {
  try {
    return LZString.compressToEncodedURIComponent(JSON.stringify(state));
  } catch {
    return "";
  }
}

function decodeState(hash) {
  try {
    const json = LZString.decompressFromEncodedURIComponent(hash);
    return json ? JSON.parse(json) : null;
  } catch {
    return null;
  }
}

function buildSrcDoc(html, css, js) {
  return `<!doctype html>
<html><head><meta charset="utf-8"/><style>${css}</style></head><body>${html}
<script>try {${js}} catch(e){document.body.innerHTML += '<pre style="color:red">'+e+'</pre>'}</script>
</body></html>`;
}

/* ------------------- MAIN COMPONENT ------------------- */
export default function OnlineCodeEditor() {
  const [html, setHtml] = useState(DEFAULT_HTML);
  const [css, setCss] = useState(DEFAULT_CSS);
  const [js, setJs] = useState(DEFAULT_JS);
  const [layout, setLayout] = useState("split");
  const [autoRun, setAutoRun] = useState(true);
  const [fontSize, setFontSize] = useState(14);
  const [name, setName] = useState("");

  // Load from URL or localStorage
  useEffect(() => {
    const hash = window.location.hash.replace(/^#/, "");
    const loaded = decodeState(hash);
    if (loaded) {
      setHtml(loaded.html ?? DEFAULT_HTML);
      setCss(loaded.css ?? DEFAULT_CSS);
      setJs(loaded.js ?? DEFAULT_JS);
      setName(loaded.name ?? "");
    } else {
      const raw = localStorage.getItem(LS_KEY);
      if (raw) {
        try {
          const parsed = JSON.parse(raw);
          setHtml(parsed.html ?? DEFAULT_HTML);
          setCss(parsed.css ?? DEFAULT_CSS);
          setJs(parsed.js ?? DEFAULT_JS);
          setName(parsed.name ?? "");
        } catch {}
      }
    }
  }, []);

  // Debounce
  const debouncedHtml = useDebounced(html, autoRun ? 350 : 0);
  const debouncedCss = useDebounced(css, autoRun ? 350 : 0);
  const debouncedJs = useDebounced(js, autoRun ? 350 : 0);
  const srcDoc = useMemo(() => buildSrcDoc(debouncedHtml, debouncedCss, debouncedJs), [debouncedHtml, debouncedCss, debouncedJs]);

  const [manualSrcDoc, setManualSrcDoc] = useState(srcDoc);
  useEffect(() => { if (autoRun) setManualSrcDoc(srcDoc); }, [srcDoc, autoRun]);

  // Save local
  useEffect(() => {
    localStorage.setItem(LS_KEY, JSON.stringify({ html, css, js, name }));
  }, [debouncedHtml, debouncedCss, debouncedJs, name]);

  const runNow = () => setManualSrcDoc(buildSrcDoc(html, css, js));

  return (
    <div className="w-full min-h-screen bg-slate-50">
      <header className="p-3 border-b bg-white flex items-center gap-2">
        <Square className="w-6 h-6" />
        <h1 className="font-semibold">Online Code Editor</h1>
        <div className="flex-1" />
        <Button size="sm" variant="outline" onClick={runNow}><Play className="w-4 h-4 mr-1" />Run</Button>
      </header>

      <main className={layout === "split" ? "grid grid-cols-1 lg:grid-cols-2 gap-2 p-3" : "p-3"}>
        {(layout === "split" || layout === "editor") && (
          <Card className="overflow-hidden">
            <CardHeader><CardTitle>Editor</CardTitle></CardHeader>
            <CardContent className="p-0">
              <Tabs defaultValue="html">
                <TabsList className="grid grid-cols-3">
                  <TabsTrigger value="html">HTML</TabsTrigger>
                  <TabsTrigger value="css">CSS</TabsTrigger>
                  <TabsTrigger value="js">JS</TabsTrigger>
                </TabsList>
                <TabsContent value="html"><Editor height="70vh" language="html" value={html} onChange={v=>setHtml(v??"")} options={{fontSize}}/></TabsContent>
                <TabsContent value="css"><Editor height="70vh" language="css" value={css} onChange={v=>setCss(v??"")} options={{fontSize}}/></TabsContent>
                <TabsContent value="js"><Editor height="70vh" language="javascript" value={js} onChange={v=>setJs(v??"")} options={{fontSize}}/></TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        )}

        {(layout === "split" || layout === "preview") && (
          <Card className="overflow-hidden">
            <CardHeader><CardTitle>Live Preview</CardTitle></CardHeader>
            <CardContent className="p-0">
              <iframe title="live-preview" sandbox="allow-scripts" className="w-full h-[70vh] bg-white" srcDoc={manualSrcDoc} />
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  );
}
