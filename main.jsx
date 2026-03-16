import { useState, useRef, useCallback, useEffect } from “react”;

const BACKENDS = {
replicate_sadtalker: {
name: “SadTalker”,
provider: “Replicate”,
description: “Realistic talking head animation”,
model: “cjwbw/sadtalker:3aa3dac9353cc4d6bd62a8f95957bd844003b401ca4e4a9b33baa574c549d376”,
color: “#FF6B35”,
},
replicate_wav2lip: {
name: “Wav2Lip”,
provider: “Replicate”,
description: “High-quality lip sync overlay”,
model: “devxpy/cog-wav2lip:8d65e3f4f4298520e079198b493c25adfc43c058ffec924f2aefc8010ed25eef”,
color: “#4ECDC4”,
},
hedra: {
name: “Hedra”,
provider: “Hedra API”,
description: “Character-1 lip sync generation”,
color: “#A855F7”,
},
synclabs: {
name: “Sync Labs”,
provider: “Sync Labs API”,
description: “Professional lip sync”,
color: “#F43F5E”,
},
};

// Grained noise SVG filter
const NOISE_SVG = `<svg xmlns="http://www.w3.org/2000/svg"><filter id="noise"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="4" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/></filter></svg>`;

function FileDropZone({ accept, label, icon, file, onFile, preview }) {
const [drag, setDrag] = useState(false);
const inputRef = useRef();

const handleDrop = useCallback(
(e) => {
e.preventDefault();
setDrag(false);
if (e.dataTransfer.files?.[0]) onFile(e.dataTransfer.files[0]);
},
[onFile]
);

return (
<div
onDragOver={(e) => {
e.preventDefault();
setDrag(true);
}}
onDragLeave={() => setDrag(false)}
onDrop={handleDrop}
onClick={() => inputRef.current?.click()}
style={{
position: “relative”,
border: `2px dashed ${drag ? "#FF6B35" : file ? "rgba(255,255,255,0.3)" : "rgba(255,255,255,0.12)"}`,
borderRadius: 16,
padding: file ? 0 : “40px 24px”,
textAlign: “center”,
cursor: “pointer”,
transition: “all 0.3s cubic-bezier(0.4,0,0.2,1)”,
background: drag
? “rgba(255,107,53,0.06)”
: file
? “rgba(255,255,255,0.03)”
: “rgba(255,255,255,0.02)”,
overflow: “hidden”,
minHeight: file && preview ? 200 : “auto”,
}}
>
<input
ref={inputRef}
type=“file”
accept={accept}
onChange={(e) => e.target.files?.[0] && onFile(e.target.files[0])}
style={{ display: “none” }}
/>
{file && preview ? (
<div style={{ position: “relative” }}>
{preview}
<div
style={{
position: “absolute”,
bottom: 0,
left: 0,
right: 0,
padding: “16px”,
background: “linear-gradient(transparent, rgba(0,0,0,0.85))”,
fontSize: 13,
color: “rgba(255,255,255,0.7)”,
fontFamily: “‘JetBrains Mono’, monospace”,
}}
>
{file.name}
</div>
</div>
) : file ? (
<div style={{ padding: “32px 24px” }}>
<div style={{ fontSize: 32, marginBottom: 8 }}>{icon}</div>
<div
style={{
fontSize: 13,
color: “rgba(255,255,255,0.7)”,
fontFamily: “‘JetBrains Mono’, monospace”,
wordBreak: “break-all”,
}}
>
{file.name}
</div>
<div
style={{
fontSize: 11,
color: “rgba(255,255,255,0.35)”,
marginTop: 4,
}}
>
{(file.size / 1024 / 1024).toFixed(2)} MB
</div>
</div>
) : (
<>
<div
style={{
fontSize: 40,
marginBottom: 12,
filter: “grayscale(0.3)”,
}}
>
{icon}
</div>
<div
style={{
fontSize: 15,
fontWeight: 600,
color: “rgba(255,255,255,0.8)”,
marginBottom: 6,
fontFamily: “‘Outfit’, sans-serif”,
}}
>
{label}
</div>
<div style={{ fontSize: 12, color: “rgba(255,255,255,0.3)” }}>
Drop file or click to browse
</div>
</>
)}
</div>
);
}

function WaveformVisualizer({ audioFile }) {
const canvasRef = useRef();
const [duration, setDuration] = useState(0);

useEffect(() => {
if (!audioFile || !canvasRef.current) return;
const ctx = new AudioContext();
const reader = new FileReader();
reader.onload = async () => {
try {
const buf = await ctx.decodeAudioData(reader.result);
setDuration(buf.duration);
const data = buf.getChannelData(0);
const canvas = canvasRef.current;
const c = canvas.getContext(“2d”);
const w = canvas.width;
const h = canvas.height;
c.clearRect(0, 0, w, h);
const step = Math.ceil(data.length / w);
c.beginPath();
for (let i = 0; i < w; i++) {
let min = 1,
max = -1;
for (let j = 0; j < step; j++) {
const d = data[i * step + j] || 0;
if (d < min) min = d;
if (d > max) max = d;
}
const gradient = i / w;
c.fillStyle = `rgba(255, ${Math.floor(107 + gradient * 50)}, ${Math.floor(53 + gradient * 80)}, ${0.6 + Math.abs(max) * 0.4})`;
c.fillRect(i, (1 + min) * (h / 2), 1, Math.max(1, (max - min) * (h / 2)));
}
} catch (e) {
console.error(e);
}
};
reader.readAsArrayBuffer(audioFile);
return () => ctx.close();
}, [audioFile]);

return (
<div>
<canvas
ref={canvasRef}
width={400}
height={80}
style={{ width: “100%”, height: 80, borderRadius: 8 }}
/>
{duration > 0 && (
<div
style={{
fontSize: 11,
color: “rgba(255,255,255,0.4)”,
marginTop: 6,
fontFamily: “‘JetBrains Mono’, monospace”,
}}
>
Duration: {duration.toFixed(1)}s
</div>
)}
</div>
);
}

function Spinner() {
return (
<div
style={{
display: “inline-block”,
width: 20,
height: 20,
border: “2px solid rgba(255,255,255,0.2)”,
borderTopColor: “#FF6B35”,
borderRadius: “50%”,
animation: “spin 0.8s linear infinite”,
}}
/>
);
}

export default function LipSyncStudio() {
const [audioFile, setAudioFile] = useState(null);
const [imageFile, setImageFile] = useState(null);
const [imagePreview, setImagePreview] = useState(null);
const [prompt, setPrompt] = useState(””);
const [backend, setBackend] = useState(“replicate_sadtalker”);
const [apiKey, setApiKey] = useState(””);
const [showApiKey, setShowApiKey] = useState(false);
const [generating, setGenerating] = useState(false);
const [progress, setProgress] = useState(0);
const [resultUrl, setResultUrl] = useState(null);
const [error, setError] = useState(null);
const [logs, setLogs] = useState([]);
const [showSettings, setShowSettings] = useState(false);

const addLog = (msg) =>
setLogs((prev) => [
…prev,
{ time: new Date().toLocaleTimeString(), msg },
]);

const handleImage = (file) => {
setImageFile(file);
const reader = new FileReader();
reader.onload = (e) => setImagePreview(e.target.result);
reader.readAsDataURL(file);
};

const toBase64 = (file) =>
new Promise((res) => {
const r = new FileReader();
r.onload = () => res(r.result);
r.readAsDataURL(file);
});

const pollReplicate = async (predictionUrl, token) => {
for (let i = 0; i < 120; i++) {
await new Promise((r) => setTimeout(r, 3000));
const res = await fetch(predictionUrl, {
headers: { Authorization: `Bearer ${token}` },
});
const data = await res.json();
setProgress(Math.min(90, 10 + i * 2));
addLog(`Status: ${data.status}`);
if (data.status === “succeeded”) {
return data.output;
}
if (data.status === “failed” || data.status === “canceled”) {
throw new Error(data.error || “Generation failed”);
}
}
throw new Error(“Timeout — generation took too long”);
};

const generateWithReplicate = async () => {
const audioData = await toBase64(audioFile);
const imageData = await toBase64(imageFile);
const model = BACKENDS[backend].model;

```
addLog(`Starting ${BACKENDS[backend].name} via Replicate...`);
const input =
  backend === "replicate_sadtalker"
    ? {
        source_image: imageData,
        driven_audio: audioData,
        ...(prompt && { preprocess: prompt.includes("crop") ? "crop" : "full" }),
      }
    : {
        face: imageData,
        audio: audioData,
      };

const res = await fetch("https://api.replicate.com/v1/predictions", {
  method: "POST",
  headers: {
    Authorization: `Bearer ${apiKey}`,
    "Content-Type": "application/json",
  },
  body: JSON.stringify({ version: model.split(":")[1], input }),
});

if (!res.ok) {
  const err = await res.json();
  throw new Error(err.detail || `API error ${res.status}`);
}

const prediction = await res.json();
addLog(`Prediction created: ${prediction.id}`);
setProgress(10);

const output = await pollReplicate(
  `https://api.replicate.com/v1/predictions/${prediction.id}`,
  apiKey
);
return typeof output === "string" ? output : output?.[0] || output;
```

};

const generateWithHedra = async () => {
addLog(“Uploading audio to Hedra…”);
// Upload audio
const audioForm = new FormData();
audioForm.append(“file”, audioFile);
const audioRes = await fetch(“https://mercury.dev.dream-ai.com/api/v1/audio”, {
method: “POST”,
headers: { “X-API-Key”: apiKey },
body: audioForm,
});
if (!audioRes.ok) throw new Error(“Audio upload failed”);
const { url: audioUrl } = await audioRes.json();
setProgress(20);

```
addLog("Uploading image to Hedra...");
const imgForm = new FormData();
imgForm.append("file", imageFile);
const imgRes = await fetch("https://mercury.dev.dream-ai.com/api/v1/portrait", {
  method: "POST",
  headers: { "X-API-Key": apiKey },
  body: imgForm,
});
if (!imgRes.ok) throw new Error("Image upload failed");
const { url: imgUrl } = await imgRes.json();
setProgress(40);

addLog("Creating generation job...");
const genRes = await fetch(
  "https://mercury.dev.dream-ai.com/api/v1/characters",
  {
    method: "POST",
    headers: {
      "X-API-Key": apiKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      text: prompt || "",
      voiceUrl: audioUrl,
      avatarImage: imgUrl,
    }),
  }
);
if (!genRes.ok) throw new Error("Generation failed to start");
const { jobId } = await genRes.json();

addLog(`Job started: ${jobId}`);
for (let i = 0; i < 120; i++) {
  await new Promise((r) => setTimeout(r, 4000));
  const poll = await fetch(
    `https://mercury.dev.dream-ai.com/api/v1/characters/${jobId}`,
    { headers: { "X-API-Key": apiKey } }
  );
  const data = await poll.json();
  setProgress(Math.min(90, 40 + i * 2));
  if (data.status === "completed") return data.videoUrl;
  if (data.status === "failed") throw new Error("Generation failed");
}
throw new Error("Timeout");
```

};

const generateWithSyncLabs = async () => {
addLog(“Starting Sync Labs generation…”);
const audioData = await toBase64(audioFile);
const imageData = await toBase64(imageFile);

```
const res = await fetch("https://api.synclabs.so/lipsync", {
  method: "POST",
  headers: {
    "x-api-key": apiKey,
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    audioUrl: audioData,
    videoUrl: imageData,
    model: "sync-1.7.1-beta",
  }),
});
if (!res.ok) throw new Error(`Sync Labs error: ${res.status}`);
const { id } = await res.json();
addLog(`Job: ${id}`);

for (let i = 0; i < 120; i++) {
  await new Promise((r) => setTimeout(r, 3000));
  const poll = await fetch(`https://api.synclabs.so/lipsync/${id}`, {
    headers: { "x-api-key": apiKey },
  });
  const data = await poll.json();
  setProgress(Math.min(90, 10 + i * 2));
  if (data.status === "COMPLETED") return data.videoUrl;
  if (data.status === "FAILED") throw new Error("Failed");
}
throw new Error("Timeout");
```

};

const handleGenerate = async () => {
if (!audioFile || !imageFile) {
setError(“Serve sia l’audio che l’immagine, genio.”);
return;
}
if (!apiKey) {
setError(“Metti la API key nelle impostazioni.”);
setShowSettings(true);
return;
}
setGenerating(true);
setError(null);
setResultUrl(null);
setProgress(0);
setLogs([]);

```
try {
  let url;
  if (backend.startsWith("replicate_")) {
    url = await generateWithReplicate();
  } else if (backend === "hedra") {
    url = await generateWithHedra();
  } else if (backend === "synclabs") {
    url = await generateWithSyncLabs();
  }
  setProgress(100);
  setResultUrl(url);
  addLog("Done!");
} catch (e) {
  setError(e.message);
  addLog(`Error: ${e.message}`);
} finally {
  setGenerating(false);
}
```

};

const canGenerate = audioFile && imageFile && apiKey && !generating;

return (
<div
style={{
minHeight: “100vh”,
background: “#0A0A0C”,
color: “#fff”,
fontFamily: “‘Outfit’, sans-serif”,
position: “relative”,
overflow: “hidden”,
}}
>
<link
href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800&family=JetBrains+Mono:wght@400;500&family=Syne:wght@700;800&display=swap"
rel="stylesheet"
/>
<style>{`@keyframes spin { to { transform: rotate(360deg) } } @keyframes pulse { 0%,100% { opacity: 0.4 } 50% { opacity: 1 } } @keyframes slideUp { from { opacity: 0; transform: translateY(20px) } to { opacity: 1; transform: translateY(0) } } @keyframes gradientShift { 0% { background-position: 0% 50% } 50% { background-position: 100% 50% } 100% { background-position: 0% 50% } } @keyframes float { 0%,100% { transform: translate(0,0) } 50% { transform: translate(10px,-10px) } } * { box-sizing: border-box; } ::selection { background: rgba(255,107,53,0.4); } textarea:focus, input:focus { outline: none; } ::-webkit-scrollbar { width: 6px; } ::-webkit-scrollbar-track { background: transparent; } ::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.1); border-radius: 3px; }`}</style>

```
  {/* Background effects */}
  <div
    style={{
      position: "fixed",
      top: -200,
      right: -200,
      width: 600,
      height: 600,
      borderRadius: "50%",
      background:
        "radial-gradient(circle, rgba(255,107,53,0.08) 0%, transparent 70%)",
      pointerEvents: "none",
      animation: "float 20s ease-in-out infinite",
    }}
  />
  <div
    style={{
      position: "fixed",
      bottom: -300,
      left: -200,
      width: 700,
      height: 700,
      borderRadius: "50%",
      background:
        "radial-gradient(circle, rgba(78,205,196,0.05) 0%, transparent 70%)",
      pointerEvents: "none",
      animation: "float 25s ease-in-out infinite reverse",
    }}
  />

  {/* Noise overlay */}
  <div
    style={{
      position: "fixed",
      inset: 0,
      opacity: 0.03,
      pointerEvents: "none",
      backgroundImage: `url("data:image/svg+xml,${encodeURIComponent(NOISE_SVG)}")`,
      filter: "url(#noise)",
    }}
  />

  {/* Header */}
  <header
    style={{
      padding: "28px 40px",
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      borderBottom: "1px solid rgba(255,255,255,0.05)",
      backdropFilter: "blur(20px)",
      position: "sticky",
      top: 0,
      zIndex: 100,
      background: "rgba(10,10,12,0.8)",
    }}
  >
    <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
      <div
        style={{
          width: 38,
          height: 38,
          borderRadius: 10,
          background: "linear-gradient(135deg, #FF6B35, #FF8F65)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: 20,
          fontWeight: 800,
          fontFamily: "'Syne', sans-serif",
          boxShadow: "0 4px 20px rgba(255,107,53,0.3)",
        }}
      >
        ▶
      </div>
      <div>
        <div
          style={{
            fontSize: 20,
            fontWeight: 800,
            fontFamily: "'Syne', sans-serif",
            letterSpacing: "-0.02em",
            background: "linear-gradient(135deg, #fff 30%, rgba(255,255,255,0.6))",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
          }}
        >
          VOXFRAME
        </div>
        <div
          style={{
            fontSize: 10,
            color: "rgba(255,255,255,0.3)",
            letterSpacing: "0.15em",
            textTransform: "uppercase",
            fontFamily: "'JetBrains Mono', monospace",
          }}
        >
          AI Lip Sync Studio
        </div>
      </div>
    </div>
    <button
      onClick={() => setShowSettings(!showSettings)}
      style={{
        background: showSettings
          ? "rgba(255,107,53,0.15)"
          : "rgba(255,255,255,0.05)",
        border: "1px solid rgba(255,255,255,0.1)",
        borderRadius: 10,
        padding: "10px 18px",
        color: showSettings ? "#FF6B35" : "rgba(255,255,255,0.6)",
        cursor: "pointer",
        fontSize: 13,
        fontFamily: "'Outfit', sans-serif",
        fontWeight: 500,
        transition: "all 0.2s",
        display: "flex",
        alignItems: "center",
        gap: 8,
      }}
    >
      ⚙ Settings
    </button>
  </header>

  {/* Settings panel */}
  {showSettings && (
    <div
      style={{
        margin: "0 40px",
        padding: 24,
        background: "rgba(255,255,255,0.03)",
        borderBottom: "1px solid rgba(255,255,255,0.06)",
        animation: "slideUp 0.3s ease",
      }}
    >
      <div
        style={{
          fontSize: 12,
          color: "rgba(255,255,255,0.4)",
          textTransform: "uppercase",
          letterSpacing: "0.1em",
          marginBottom: 14,
          fontFamily: "'JetBrains Mono', monospace",
        }}
      >
        API Configuration
      </div>
      <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
        <input
          type={showApiKey ? "text" : "password"}
          placeholder={`Inserisci la API key per ${BACKENDS[backend].provider}...`}
          value={apiKey}
          onChange={(e) => setApiKey(e.target.value)}
          style={{
            flex: 1,
            background: "rgba(255,255,255,0.05)",
            border: "1px solid rgba(255,255,255,0.1)",
            borderRadius: 10,
            padding: "12px 16px",
            color: "#fff",
            fontSize: 14,
            fontFamily: "'JetBrains Mono', monospace",
          }}
        />
        <button
          onClick={() => setShowApiKey(!showApiKey)}
          style={{
            background: "rgba(255,255,255,0.05)",
            border: "1px solid rgba(255,255,255,0.1)",
            borderRadius: 10,
            padding: "12px 14px",
            color: "rgba(255,255,255,0.5)",
            cursor: "pointer",
            fontSize: 16,
          }}
        >
          {showApiKey ? "🙈" : "👁"}
        </button>
      </div>
      <div
        style={{
          fontSize: 11,
          color: "rgba(255,255,255,0.25)",
          marginTop: 8,
        }}
      >
        {backend.startsWith("replicate_") &&
          "Get your key at replicate.com/account/api-tokens"}
        {backend === "hedra" && "Get your key at hedra.com"}
        {backend === "synclabs" && "Get your key at synclabs.so"}
      </div>
    </div>
  )}

  {/* Main content */}
  <main style={{ maxWidth: 1100, margin: "0 auto", padding: "40px 40px 100px" }}>
    {/* Backend selector */}
    <div style={{ marginBottom: 36 }}>
      <div
        style={{
          fontSize: 11,
          color: "rgba(255,255,255,0.35)",
          textTransform: "uppercase",
          letterSpacing: "0.15em",
          marginBottom: 14,
          fontFamily: "'JetBrains Mono', monospace",
        }}
      >
        Engine
      </div>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))",
          gap: 10,
        }}
      >
        {Object.entries(BACKENDS).map(([key, b]) => (
          <button
            key={key}
            onClick={() => setBackend(key)}
            style={{
              background:
                backend === key
                  ? `linear-gradient(135deg, ${b.color}15, ${b.color}08)`
                  : "rgba(255,255,255,0.02)",
              border: `1px solid ${backend === key ? b.color + "40" : "rgba(255,255,255,0.06)"}`,
              borderRadius: 14,
              padding: "16px 18px",
              cursor: "pointer",
              textAlign: "left",
              transition: "all 0.25s",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                marginBottom: 6,
              }}
            >
              <div
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: "50%",
                  background: backend === key ? b.color : "rgba(255,255,255,0.15)",
                  boxShadow:
                    backend === key ? `0 0 12px ${b.color}60` : "none",
                  transition: "all 0.3s",
                }}
              />
              <span
                style={{
                  fontSize: 15,
                  fontWeight: 600,
                  color:
                    backend === key ? "#fff" : "rgba(255,255,255,0.5)",
                  fontFamily: "'Outfit', sans-serif",
                }}
              >
                {b.name}
              </span>
            </div>
            <div
              style={{
                fontSize: 11,
                color: "rgba(255,255,255,0.3)",
                fontFamily: "'JetBrains Mono', monospace",
              }}
            >
              {b.description}
            </div>
          </button>
        ))}
      </div>
    </div>

    {/* Upload grid */}
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "1fr 1fr",
        gap: 20,
        marginBottom: 28,
      }}
    >
      <div>
        <div
          style={{
            fontSize: 11,
            color: "rgba(255,255,255,0.35)",
            textTransform: "uppercase",
            letterSpacing: "0.15em",
            marginBottom: 10,
            fontFamily: "'JetBrains Mono', monospace",
          }}
        >
          Subject Image
        </div>
        <FileDropZone
          accept="image/*"
          label="Upload Subject"
          icon="🖼"
          file={imageFile}
          onFile={handleImage}
          preview={
            imagePreview && (
              <img
                src={imagePreview}
                alt="Subject"
                style={{
                  width: "100%",
                  height: 220,
                  objectFit: "cover",
                  borderRadius: 14,
                }}
              />
            )
          }
        />
      </div>
      <div>
        <div
          style={{
            fontSize: 11,
            color: "rgba(255,255,255,0.35)",
            textTransform: "uppercase",
            letterSpacing: "0.15em",
            marginBottom: 10,
            fontFamily: "'JetBrains Mono', monospace",
          }}
        >
          Audio Track
        </div>
        <FileDropZone
          accept="audio/*"
          label="Upload Audio"
          icon="🎵"
          file={audioFile}
          onFile={setAudioFile}
        />
        {audioFile && (
          <div style={{ marginTop: 12 }}>
            <WaveformVisualizer audioFile={audioFile} />
          </div>
        )}
      </div>
    </div>

    {/* Prompt */}
    <div style={{ marginBottom: 28 }}>
      <div
        style={{
          fontSize: 11,
          color: "rgba(255,255,255,0.35)",
          textTransform: "uppercase",
          letterSpacing: "0.15em",
          marginBottom: 10,
          fontFamily: "'JetBrains Mono', monospace",
        }}
      >
        Prompt{" "}
        <span style={{ color: "rgba(255,255,255,0.15)" }}>— optional</span>
      </div>
      <textarea
        value={prompt}
        onChange={(e) => setPrompt(e.target.value)}
        placeholder="Describe the mood, style, or specific instructions for the video generation..."
        rows={3}
        style={{
          width: "100%",
          background: "rgba(255,255,255,0.03)",
          border: "1px solid rgba(255,255,255,0.08)",
          borderRadius: 14,
          padding: "16px 18px",
          color: "#fff",
          fontSize: 14,
          fontFamily: "'Outfit', sans-serif",
          resize: "vertical",
          lineHeight: 1.6,
        }}
      />
    </div>

    {/* Generate button */}
    <button
      onClick={handleGenerate}
      disabled={!canGenerate}
      style={{
        width: "100%",
        padding: "18px",
        borderRadius: 14,
        border: "none",
        cursor: canGenerate ? "pointer" : "not-allowed",
        fontSize: 16,
        fontWeight: 700,
        fontFamily: "'Syne', sans-serif",
        letterSpacing: "0.04em",
        color: "#fff",
        background: canGenerate
          ? `linear-gradient(135deg, ${BACKENDS[backend].color}, ${BACKENDS[backend].color}CC)`
          : "rgba(255,255,255,0.06)",
        boxShadow: canGenerate
          ? `0 8px 32px ${BACKENDS[backend].color}30`
          : "none",
        transition: "all 0.3s",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 10,
      }}
    >
      {generating ? (
        <>
          <Spinner /> GENERATING...
        </>
      ) : (
        "▶ GENERATE VIDEO"
      )}
    </button>

    {/* Progress bar */}
    {generating && (
      <div style={{ marginTop: 16 }}>
        <div
          style={{
            height: 4,
            borderRadius: 2,
            background: "rgba(255,255,255,0.06)",
            overflow: "hidden",
          }}
        >
          <div
            style={{
              height: "100%",
              width: `${progress}%`,
              background: `linear-gradient(90deg, ${BACKENDS[backend].color}, ${BACKENDS[backend].color}AA)`,
              borderRadius: 2,
              transition: "width 0.5s ease",
            }}
          />
        </div>
        <div
          style={{
            fontSize: 11,
            color: "rgba(255,255,255,0.3)",
            marginTop: 8,
            fontFamily: "'JetBrains Mono', monospace",
            textAlign: "right",
          }}
        >
          {progress}%
        </div>
      </div>
    )}

    {/* Error */}
    {error && (
      <div
        style={{
          marginTop: 20,
          padding: "16px 20px",
          borderRadius: 12,
          background: "rgba(244,63,94,0.08)",
          border: "1px solid rgba(244,63,94,0.2)",
          color: "#F43F5E",
          fontSize: 14,
          animation: "slideUp 0.3s ease",
        }}
      >
        ✕ {error}
      </div>
    )}

    {/* Result */}
    {resultUrl && (
      <div
        style={{
          marginTop: 28,
          borderRadius: 18,
          overflow: "hidden",
          border: "1px solid rgba(255,255,255,0.08)",
          animation: "slideUp 0.5s ease",
          background: "rgba(255,255,255,0.02)",
        }}
      >
        <div
          style={{
            padding: "14px 20px",
            borderBottom: "1px solid rgba(255,255,255,0.06)",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <span
            style={{
              fontSize: 12,
              color: "rgba(255,255,255,0.4)",
              fontFamily: "'JetBrains Mono', monospace",
            }}
          >
            OUTPUT
          </span>
          <a
            href={resultUrl}
            target="_blank"
            rel="noopener"
            style={{
              fontSize: 12,
              color: BACKENDS[backend].color,
              textDecoration: "none",
              fontWeight: 500,
            }}
          >
            Download ↓
          </a>
        </div>
        <video
          src={resultUrl}
          controls
          autoPlay
          loop
          style={{
            width: "100%",
            maxHeight: 500,
            background: "#000",
          }}
        />
      </div>
    )}

    {/* Logs */}
    {logs.length > 0 && (
      <div
        style={{
          marginTop: 24,
          padding: "16px 20px",
          borderRadius: 12,
          background: "rgba(255,255,255,0.02)",
          border: "1px solid rgba(255,255,255,0.05)",
          maxHeight: 180,
          overflowY: "auto",
        }}
      >
        <div
          style={{
            fontSize: 10,
            color: "rgba(255,255,255,0.25)",
            textTransform: "uppercase",
            letterSpacing: "0.15em",
            marginBottom: 10,
            fontFamily: "'JetBrains Mono', monospace",
          }}
        >
          Console
        </div>
        {logs.map((l, i) => (
          <div
            key={i}
            style={{
              fontSize: 12,
              color: "rgba(255,255,255,0.4)",
              fontFamily: "'JetBrains Mono', monospace",
              lineHeight: 1.8,
            }}
          >
            <span style={{ color: "rgba(255,255,255,0.15)" }}>
              {l.time}
            </span>{" "}
            {l.msg}
          </div>
        ))}
      </div>
    )}
  </main>
</div>
```

);
}
