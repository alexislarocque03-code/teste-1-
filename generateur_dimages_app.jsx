import React, { useState, useEffect, useRef } from "react";

// App: Générateur d'images (single-file React component)
// Usage: coller ce fichier dans src/App.jsx d'un projet React + TailwindCSS.
// - Tailwind doit être configuré (vitesse recommandée avec Create React App / Vite + Tailwind)
// - Remplacer l'appel fetch('/api/generate') par votre point d'API d'image (OpenAI, Stability, etc.)
// - Ne jamais stocker de clé API côté client — utilisez un endpoint côté serveur.

export default function ImageGenApp() {
  const [prompt, setPrompt] = useState("");
  const [style, setStyle] = useState("photorealistic");
  const [size, setSize] = useState("1024x1024");
  const [count, setCount] = useState(1);
  const [images, setImages] = useState([]); // {id, url, prompt, meta}
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [history, setHistory] = useState([]);
  const [selectedImage, setSelectedImage] = useState(null);
  const fileRef = useRef(null);
  const [refImage, setRefImage] = useState(null); // for image editing (optional)

  useEffect(() => {
    // restore history from localStorage
    const stored = localStorage.getItem("imageGenHistory");
    if (stored) setHistory(JSON.parse(stored));
  }, []);

  useEffect(() => {
    localStorage.setItem("imageGenHistory", JSON.stringify(history));
  }, [history]);

  function resetForm() {
    setPrompt("");
    setStyle("photorealistic");
    setSize("1024x1024");
    setCount(1);
    setRefImage(null);
    if (fileRef.current) fileRef.current.value = null;
  }

  async function handleGenerate(e) {
    e && e.preventDefault();
    if (!prompt.trim()) {
      setError("Veuillez entrer une description (prompt).");
      return;
    }
    setError(null);
    setLoading(true);

    try {
      // Example request to a server endpoint you must implement.
      // The server will call your image-generation provider with your API key.
      // Request body contains: prompt, style, size, count, optional reference image (multipart)

      const form = new FormData();
      form.append("prompt", prompt);
      form.append("style", style);
      form.append("size", size);
      form.append("count", String(count));
      if (refImage) form.append("reference", refImage);

      // IMPORTANT: replace '/api/generate' by your server endpoint.
      const res = await fetch("/api/generate", {
        method: "POST",
        body: form,
      });

      if (!res.ok) {
        const txt = await res.text();
        throw new Error(`Erreur serveur: ${res.status} ${txt}`);
      }

      // The server should return a JSON array of generated images (base64 or URLs).
      // Example response format expected here:
      // { images: [ { id: '...', url: 'data:image/png;base64,...' }, ... ] }
      const data = await res.json();

      if (!data.images || !Array.isArray(data.images) || data.images.length === 0) {
        throw new Error("Aucune image reçue du serveur.");
      }

      // Add images to gallery and history
      const newItems = data.images.map((img, idx) => ({
        id: img.id || `${Date.now()}-${idx}`,
        url: img.url,
        prompt: prompt,
        meta: { style, size, generatedAt: new Date().toISOString() },
      }));

      setImages((s) => [...newItems, ...s]);
      setHistory((h) => [
        { id: Date.now(), prompt, style, size, count, generatedAt: new Date().toISOString(), sample: newItems[0].url },
        ...h,
      ]);

      // keep form inputs (optional) or reset
      // resetForm();
    } catch (err) {
      console.error(err);
      setError(err.message || "Erreur inconnue.");
    } finally {
      setLoading(false);
    }
  }

  function handleFileChange(e) {
    const f = e.target.files && e.target.files[0];
    if (!f) return setRefImage(null);
    setRefImage(f);
  }

  function downloadImage(url, filename = "image.png") {
    // If url is data: base64, create link directly
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  function removeImage(id) {
    setImages((s) => s.filter((i) => i.id !== id));
  }

  function clearGallery() {
    setImages([]);
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white p-6">
      <div className="max-w-6xl mx-auto">
        <header className="mb-6">
          <h1 className="text-3xl font-extrabold">Générateur d'images</h1>
          <p className="text-slate-600 mt-1">Entrez un prompt, choisissez un style et générez des images. (Exemple prêt à intégrer avec un backend.)</p>
        </header>

        <main className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left: Form */}
          <section className="col-span-1 bg-white p-4 rounded-2xl shadow-sm">
            <form onSubmit={handleGenerate} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700">Description (prompt)</label>
                <textarea
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder={"Ex: Un chat astronaute photoréaliste flottant dans l'espace, éclairage cinématographique"}
                  className="mt-1 block w-full rounded-lg border p-3 shadow-sm resize-y"
                  rows={4}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-slate-700">Style</label>
                  <select value={style} onChange={(e) => setStyle(e.target.value)} className="mt-1 w-full rounded-lg border p-2">
                    <option value="photorealistic">Photoréaliste</option>
                    <option value="illustration">Illustration</option>
                    <option value="anime">Style anime</option>
                    <option value="oil_painting">Peinture à l'huile</option>
                    <option value="cartoon">Cartoon</option>
                    <option value="pixel_art">Pixel art</option>
                    <option value="3d_render">3D render</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700">Taille</label>
                  <select value={size} onChange={(e) => setSize(e.target.value)} className="mt-1 w-full rounded-lg border p-2">
                    <option value="512x512">512 × 512</option>
                    <option value="768x768">768 × 768</option>
                    <option value="1024x1024">1024 × 1024</option>
                    <option value="2048x1152">2048 × 1152</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 items-end">
                <div>
                  <label className="block text-sm font-medium text-slate-700">Nombre d'images</label>
                  <input type="number" min={1} max={10} value={count} onChange={(e) => setCount(Number(e.target.value))} className="mt-1 w-full rounded-lg border p-2" />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700">Image de référence (optionnel)</label>
                  <input ref={fileRef} onChange={handleFileChange} type="file" accept="image/*" className="mt-1 w-full text-sm" />
                </div>
              </div>

              {error && <div className="text-sm text-red-600">{error}</div>}

              <div className="flex gap-2">
                <button type="submit" disabled={loading} className="px-4 py-2 rounded-xl bg-slate-900 text-white font-semibold shadow">
                  {loading ? "Génération..." : "Générer"}
                </button>

                <button type="button" onClick={resetForm} className="px-3 py-2 rounded-xl border">Réinitialiser</button>

                <button type="button" onClick={() => { setImages([]); setHistory([]); localStorage.removeItem('imageGenHistory'); }} className="ml-auto px-3 py-2 rounded-xl border text-sm">
                  Vider historique
                </button>
              </div>

              <div className="text-xs text-slate-500">Note: Ce composant attend un endpoint serveur à <code>/api/generate</code>. Voir les commentaires en haut pour l'intégration de l'API.</div>
            </form>
          </section>

          {/* Middle: Gallery */}
          <section className="lg:col-span-2 bg-white p-4 rounded-2xl shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold">Galerie</h2>
              <div className="flex items-center gap-2">
                <button onClick={clearGallery} className="px-3 py-1 rounded-md border text-sm">Vider galerie</button>
                <button onClick={() => { if (images.length) downloadImage(images[0].url, 'sample.png') }} className="px-3 py-1 rounded-md border text-sm">Télécharger 1ère</button>
              </div>
            </div>

            {images.length === 0 ? (
              <div className="py-12 text-center text-slate-500">Aucune image générée — générez votre première image !</div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                {images.map((img) => (
                  <div key={img.id} className="rounded-xl overflow-hidden border relative bg-slate-50">
                    <img alt={img.prompt} src={img.url} className="w-full h-40 object-cover cursor-pointer" onClick={() => setSelectedImage(img)} />
                    <div className="p-2 text-xs">
                      <div className="line-clamp-2">{img.prompt}</div>
                      <div className="flex gap-2 mt-2">
                        <button onClick={() => downloadImage(img.url, `${img.id}.png`)} className="text-xs px-2 py-1 rounded bg-white border">Télécharger</button>
                        <button onClick={() => removeImage(img.id)} className="text-xs px-2 py-1 rounded border">Supprimer</button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Selected image modal */}
            {selectedImage && (
              <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/50">
                <div className="bg-white rounded-2xl max-w-3xl w-full overflow-hidden">
                  <div className="p-4 flex items-center justify-between">
                    <div>
                      <h3 className="font-semibold">Aperçu</h3>
                      <div className="text-xs text-slate-500">{selectedImage.prompt}</div>
                    </div>
                    <div className="flex gap-2">
                      <button onClick={() => downloadImage(selectedImage.url, `${selectedImage.id}.png`)} className="px-3 py-1 rounded border">Télécharger</button>
                      <button onClick={() => setSelectedImage(null)} className="px-3 py-1 rounded border">Fermer</button>
                    </div>
                  </div>
                  <div className="p-4">
                    <img src={selectedImage.url} alt="preview" className="w-full h-auto rounded" />
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* Bottom: History */}
          <section className="col-span-1 lg:col-span-3 mt-2">
            <div className="bg-white p-4 rounded-2xl shadow-sm">
              <h3 className="font-semibold">Historique</h3>
              {history.length === 0 ? (
                <div className="text-slate-500 text-sm mt-2">Aucun historique.</div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 mt-3">
                  {history.map((h) => (
                    <div key={h.id} className="border rounded-lg p-3 flex gap-3">
                      <img src={h.sample} alt="sample" className="w-20 h-20 object-cover rounded" />
                      <div className="flex-1">
                        <div className="text-sm font-medium line-clamp-2">{h.prompt}</div>
                        <div className="text-xs text-slate-500 mt-1">{h.style} • {h.size}</div>
                        <div className="mt-2 flex gap-2">
                          <button onClick={() => { setPrompt(h.prompt); setStyle(h.style); setSize(h.size); window.scrollTo({top:0, behavior:'smooth'}); }} className="text-xs px-2 py-1 rounded border">Réutiliser</button>
                          <button onClick={() => navigator.clipboard && navigator.clipboard.writeText(h.prompt)} className="text-xs px-2 py-1 rounded border">Copier prompt</button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        </main>

        <footer className="mt-6 text-sm text-slate-500">Made with ❤️ — Intégration API requise côté serveur. Contactez-moi pour ajouter des providers (OpenAI, Stability, etc.).</footer>
      </div>
    </div>
  );
}
