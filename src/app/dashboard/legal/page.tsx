"use client";

import React, { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Label } from "@/components/ui/label";
import { LoadingSkeleton } from "@/components/ui/loading-skeleton";
import { AlertCircle, Copy, Save } from "lucide-react";

function authHeaders(json = false): Record<string, string> {
  const token = typeof window !== "undefined" ? localStorage.getItem("access") : null;
  const h: Record<string, string> = {};
  if (token) h.authorization = `Bearer ${token}`;
  if (json) h["Content-Type"] = "application/json";
  return h;
}

export default function LegalPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [okMsg, setOkMsg] = useState("");
  const [termsOfUse, setTermsOfUse] = useState("");
  const [privacyPolicy, setPrivacyPolicy] = useState("");

  useEffect(() => {
    let mounted = true;
    fetch("/api/legal", { headers: authHeaders() })
      .then(async (r) => {
        if (r.status === 401) {
          window.location.href = "/login";
          return null;
        }
        return r.json();
      })
      .then((data) => {
        if (!mounted || !data) return;
        const legal = data?.data ?? {};
        setTermsOfUse(legal?.termsOfUse ?? "");
        setPrivacyPolicy(legal?.privacyPolicy ?? "");
      })
      .catch(() => {
        if (mounted) setError("No se pudo cargar el contenido legal.");
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, []);

  async function handleSave() {
    setSaving(true);
    setError(null);
    setOkMsg("");
    try {
      const res = await fetch("/api/legal", {
        method: "PUT",
        headers: authHeaders(true),
        body: JSON.stringify({ termsOfUse, privacyPolicy }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error ?? "No se pudo guardar el contenido legal.");
      setOkMsg("Contenido legal guardado correctamente.");
    } catch (err: any) {
      setError(err?.message ?? "No se pudo guardar el contenido legal.");
    } finally {
      setSaving(false);
    }
  }

  async function copyText(text: string) {
    try {
      await navigator.clipboard.writeText(text || "");
      setOkMsg("Texto copiado al portapapeles.");
    } catch {
      setError("No se pudo copiar al portapapeles.");
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Legal</h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          Configura términos y política que verá el usuario al solicitar servicios.
        </p>
      </div>

      {error && (
        <Alert variant="destructive" className="py-2.5">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {okMsg && (
        <Alert className="py-2.5 border-emerald-500/30 bg-emerald-500/10 text-emerald-800">
          <AlertDescription>{okMsg}</AlertDescription>
        </Alert>
      )}

      {loading ? (
        <LoadingSkeleton variant="list" rows={3} />
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Textos legales</CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="terms">Términos y condiciones de uso</Label>
                <Button size="sm" variant="outline" className="gap-1.5" onClick={() => copyText(termsOfUse)}>
                  <Copy className="h-3.5 w-3.5" /> Copiar
                </Button>
              </div>
              <textarea
                id="terms"
                value={termsOfUse}
                onChange={(e) => setTermsOfUse(e.target.value)}
                rows={8}
                className="w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="policy">Política de privacidad</Label>
                <Button size="sm" variant="outline" className="gap-1.5" onClick={() => copyText(privacyPolicy)}>
                  <Copy className="h-3.5 w-3.5" /> Copiar
                </Button>
              </div>
              <textarea
                id="policy"
                value={privacyPolicy}
                onChange={(e) => setPrivacyPolicy(e.target.value)}
                rows={8}
                className="w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>

            <div className="flex justify-end">
              <Button onClick={handleSave} disabled={saving} className="gap-1.5">
                <Save className="h-4 w-4" />
                {saving ? "Guardando..." : "Guardar contenido"}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
