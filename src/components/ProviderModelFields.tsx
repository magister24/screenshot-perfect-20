import { useEffect, useRef, useState } from "react";
import { detectModels, testProviderModel } from "@/lib/ai-provider.functions";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";

type Props = {
  id: string | undefined;
  base: string;
  apiKey: string;
  model: string;
  onKey: (key: string) => void;
  onBase: (base: string) => void;
  onModel: (model: string) => void;
};
const lovableGatewayBase = "https://ai.gateway.lovable.dev/v1";

export function ProviderModelFields({ id, base, apiKey, model, onKey, onBase, onModel }: Props) {
  const usesManagedGateway = base === lovableGatewayBase && !apiKey;
  const [attempt, setAttempt] = useState(0);
  const [typing, setTyping] = useState(false);
  const [result, setResult] = useState<{ models: string[]; message: string }>({
    models: [],
    message: "",
  });
  const generation = useRef(0);
  const [testing, setTesting] = useState(false);
  const [testMessage, setTestMessage] = useState("");
  useEffect(() => {
    generation.current++;
    setTesting(false);
    setTestMessage("");
    return () => {
      generation.current++;
    };
  }, [base, apiKey, model, id]);
  async function testModel() {
    const current = generation.current;
    setTesting(true);
    try {
      await testProviderModel({ data: { ...(id ? { id } : {}), base, key: apiKey, model } });
      if (current === generation.current) setTestMessage("Model berhasil membalas permintaan uji.");
    } catch (error) {
      if (current === generation.current)
        setTestMessage(error instanceof Error ? error.message : "Uji model gagal.");
    } finally {
      if (current === generation.current) setTesting(false);
    }
  }
  useEffect(() => {
    let current = true;
    setResult({
      models: [],
      message: typing ? "Selesai mengetik, pindah dari kolom API key untuk mendeteksi model." : "",
    });
    if (!base.startsWith("https://") || typing) return;
    const timer = setTimeout(async () => {
      setResult({ models: [], message: "Menghubungi penyedia…" });
      try {
        const models = await detectModels({ data: { ...(id ? { id } : {}), base, key: apiKey } });
        if (current) setResult({ models, message: models.length + " model tersedia." });
      } catch (error) {
        if (current)
          setResult({
            models: [],
            message: error instanceof Error ? error.message : "Gagal mengambil daftar model.",
          });
      }
    }, 500);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [base, apiKey, id, attempt, typing]);
  return (
    <div className="space-y-3 sm:col-span-2">
      <Button
        type="button"
        variant="outline"
        disabled={usesManagedGateway}
        onClick={() => {
          setTyping(false);
          onKey("");
          onBase(lovableGatewayBase);
        }}
      >
        Gunakan Lovable AI
      </Button>
      <Label htmlFor="provider-key">API key</Label>
      <Input
        id="provider-key"
        type="password"
        autoComplete="new-password"
        spellCheck={false}
        value={apiKey}
        placeholder={
          usesManagedGateway
            ? "Lovable AI memakai kunci proyek"
            : id
              ? "Kosongkan untuk menggunakan kunci tersimpan"
              : "Masukkan kunci jika diperlukan"
        }
        onChange={(e) => {
          setTyping(true);
          onKey(e.target.value);
        }}
        onBlur={() => setTyping(false)}
      />
      <Label htmlFor="provider-model">Model penyedia</Label>
      <select
        required
        id="provider-model"
        className="w-full rounded-md border bg-background p-2 text-sm"
        value={result.models.includes(model) ? model : ""}
        onChange={(e) => onModel(e.target.value)}
      >
        <option value="">Pilih model</option>
        {result.models.map((m) => (
          <option key={m} value={m}>
            {m}
          </option>
        ))}
      </select>
      <p role="status" className="text-sm text-muted-foreground">
        {result.message}
      </p>
      <Button type="button" variant="outline" onClick={() => setAttempt((n) => n + 1)}>
        Deteksi ulang model
      </Button>
      <Button
        type="button"
        variant="outline"
        disabled={testing || !result.models.includes(model)}
        onClick={() => void testModel()}
      >
        {testing ? "Menguji…" : "Uji model"}
      </Button>
      <p className="text-xs text-muted-foreground">
        Uji model mengirim pesan singkat dan dapat menggunakan kuota penyedia.
      </p>
      <p role="status" className="text-sm">
        {testMessage}
      </p>
    </div>
  );
}
