"use client";

import { useMemo, useState } from "react";
import { nanoid } from "nanoid";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { checkInAction, checkOutAction } from "./actions";

export function AttendanceClient({ organizationId, userId }: { organizationId: string; userId: string }) {
  const supabase = useMemo(() => createSupabaseBrowserClient(), []);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);

  async function getCoords(): Promise<{ latitude: number; longitude: number }> {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) return reject(new Error("Geolocation not supported."));
      navigator.geolocation.getCurrentPosition(
        (pos) => resolve({ latitude: pos.coords.latitude, longitude: pos.coords.longitude }),
        (err) => reject(err),
        { enableHighAccuracy: true, timeout: 10_000 },
      );
    });
  }

  async function uploadSelfie(): Promise<string | undefined> {
    if (!file) return undefined;
    const ext = file.name.split(".").pop() || "jpg";
    const today = new Date();
    const ymd = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
    const path = `org/${organizationId}/attendance/${userId}/${ymd}/${nanoid(12)}.${ext}`;

    const { error: upErr } = await supabase.storage.from("attendance-selfies").upload(path, file, {
      contentType: file.type || "image/jpeg",
      upsert: false,
    });
    if (upErr) throw upErr;
    return path;
  }

  async function onCheckIn() {
    setBusy(true);
    setError(null);
    try {
      const coords = await getCoords();
      const selfiePath = await uploadSelfie();
      await checkInAction({ ...coords, selfiePath });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to check in.");
    } finally {
      setBusy(false);
    }
  }

  async function onCheckOut() {
    setBusy(true);
    setError(null);
    try {
      const coords = await getCoords();
      await checkOutAction(coords);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to check out.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base">My check-in</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="space-y-2">
          <div className="text-sm text-muted-foreground">Optional selfie</div>
          <Input type="file" accept="image/*" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
        </div>
        {error ? <div className="text-sm text-destructive">{error}</div> : null}
        <div className="flex gap-2">
          <Button disabled={busy} onClick={onCheckIn} className="flex-1">
            Check in
          </Button>
          <Button disabled={busy} variant="outline" onClick={onCheckOut} className="flex-1">
            Check out
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

