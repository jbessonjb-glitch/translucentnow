"use client";

import { useState, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Upload, X, CheckCircle, AlertCircle } from "lucide-react";

interface ImageUploaderProps {
  onUploadSuccess?: (url: string) => void;
  maxFileSizeMB?: number;
  allowedTypes?: string[];
}

export function ImageUploader({
  onUploadSuccess,
  maxFileSizeMB = 10,
  allowedTypes = ["image/jpeg", "image/png", "image/gif"],
}: ImageUploaderProps) {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [status, setStatus] = useState<"idle" | "success" | "error">("idle");
  const [message, setMessage] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const API_URL = process.env.NEXT_PUBLIC_API_URL || "";

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (!selected) return;

    // Validate type
    if (!allowedTypes.includes(selected.type)) {
      setStatus("error");
      setMessage(`Invalid file type. Allowed: ${allowedTypes.join(", ")}`);
      return;
    }

    // Validate size
    if (selected.size > maxFileSizeMB * 1024 * 1024) {
      setStatus("error");
      setMessage(`File too large. Max: ${maxFileSizeMB}MB`);
      return;
    }

    setFile(selected);
    setStatus("idle");
    setMessage("");

    // Generate preview
    const reader = new FileReader();
    reader.onload = (e) => setPreview(e.target?.result as string);
    reader.readAsDataURL(selected);
  };

  const handleUpload = async () => {
    if (!file) return;

    setUploading(true);
    setStatus("idle");

    const formData = new FormData();
    formData.append("file", file);

    try {
      const response = await fetch(`${API_URL}/api/upload/image`, {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.detail || "Upload failed");
      }

      const data = await response.json();
      setStatus("success");
      setMessage(`Uploaded: ${data.filename}`);
      onUploadSuccess?.(data.url);

      // Reset after 3 seconds
      setTimeout(() => {
        setFile(null);
        setPreview(null);
        setStatus("idle");
        setMessage("");
        if (fileInputRef.current) fileInputRef.current.value = "";
      }, 3000);
    } catch (error: any) {
      setStatus("error");
      setMessage(error.message || "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const handleCancel = () => {
    setFile(null);
    setPreview(null);
    setStatus("idle");
    setMessage("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Upload className="h-5 w-5 text-purple-600" />
          Upload Image
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <input
          ref={fileInputRef}
          type="file"
          accept={allowedTypes.join(",")}
          onChange={handleFileSelect}
          className="block w-full text-sm text-slate-600 file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:text-sm file:font-semibold file:bg-purple-50 file:text-purple-700 hover:file:bg-purple-100"
        />

        {preview && (
          <div className="relative border border-slate-200 rounded p-2 bg-slate-50">
            <img src={preview} alt="Preview" className="max-h-48 mx-auto rounded" />
            <button
              onClick={handleCancel}
              className="absolute top-2 right-2 p-1 bg-white rounded-full shadow hover:bg-slate-100"
            >
              <X className="h-4 w-4 text-slate-600" />
            </button>
          </div>
        )}

        {status === "success" && (
          <div className="flex items-center gap-2 text-sm text-emerald-700 bg-emerald-50 p-2 rounded">
            <CheckCircle className="h-4 w-4" />
            {message}
          </div>
        )}

        {status === "error" && (
          <div className="flex items-center gap-2 text-sm text-red-700 bg-red-50 p-2 rounded">
            <AlertCircle className="h-4 w-4" />
            {message}
          </div>
        )}

        <div className="flex gap-2">
          <Button
            onClick={handleUpload}
            disabled={!file || uploading}
            className="flex-1"
          >
            {uploading ? "Uploading..." : "Upload"}
          </Button>
          {file && (
            <Button variant="outline" onClick={handleCancel} disabled={uploading}>
              Cancel
            </Button>
          )}
        </div>

        <p className="text-xs text-slate-500">
          Max size: {maxFileSizeMB}MB • Types: {allowedTypes.map(t => t.split("/")[1]).join(", ")}
        </p>
      </CardContent>
    </Card>
  );
}
