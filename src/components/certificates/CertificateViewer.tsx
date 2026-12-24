"use client";

import React from "react";
import { useState, useEffect, useCallback } from "react";
import { useToast } from "@/context/ToastContext";
import { getCertificate } from "@/actions/certificate";
import type { Certificate } from "@/types/certificate";
import Button from "@/components/ui/Button";
import dynamic from "next/dynamic";
import QRCode from "qrcode";

// Dynamically import the wrapper with SSR disabled to prevent ESM/SSR errors with @react-pdf/renderer
const CertificatePDFWrapper = dynamic(() => import("./CertificatePDFWrapper"), {
  ssr: false,
});
import {
  Download,
  Loader2,
  CheckCircle,
  ExternalLink,
  Copy,
  Check,
  Share2,
} from "@/components/icons";

interface CertificateViewerProps {
  certificateId: string;
}

export default function CertificateViewer({
  certificateId,
}: CertificateViewerProps) {
  const { addToast } = useToast();
  const [certificate, setCertificate] = useState<Certificate | null>(null);
  const [qrCodeDataUrl, setQrCodeDataUrl] = useState("");
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  const handleAddToLinkedIn = () => {
    if (!certificate) return;
    const issueDate =
      certificate.issuedAt?.toDate?.() || new Date(certificate.issuedAt);
    const issueYear = issueDate.getFullYear();
    const issueMonth = issueDate.getMonth() + 1;

    const linkedInUrl = new URL("https://www.linkedin.com/profile/add");
    linkedInUrl.searchParams.set("startTask", "CERTIFICATION_NAME");
    linkedInUrl.searchParams.set("name", certificate.courseName);
    linkedInUrl.searchParams.set("organizationName", "Instituto Figura Viva");
    linkedInUrl.searchParams.set("issueYear", String(issueYear));
    linkedInUrl.searchParams.set("issueMonth", String(issueMonth));
    linkedInUrl.searchParams.set("certUrl", certificate.validationUrl);
    linkedInUrl.searchParams.set("certId", certificate.certificateNumber);

    window.open(linkedInUrl.toString(), "_blank", "noopener,noreferrer");
  };

  const handleCopyLink = async () => {
    if (!certificate?.validationUrl) return;
    try {
      await navigator.clipboard.writeText(certificate.validationUrl);
      setCopied(true);
      addToast(
        "Link de verificação copiado para a área de transferência!",
        "success",
      );
      setTimeout(() => setCopied(false), 2500);
    } catch (err) {
      addToast("Não foi possível copiar o link.", "error");
    }
  };

  const loadCertificate = useCallback(async () => {
    setLoading(true);
    try {
      const result = await getCertificate(certificateId);

      if (result.error || !result.certificate) {
        addToast(result.error || "Certificado não encontrado", "error");
        return;
      }

      setCertificate(result.certificate);

      // Generate QR Code
      const qrData = await QRCode.toDataURL(result.certificate.validationUrl, {
        width: 200,
        margin: 1,
      });
      setQrCodeDataUrl(qrData);
    } catch (error) {
      console.error("Load Certificate Error:", error);
      addToast("Erro ao carregar certificado", "error");
    } finally {
      setLoading(false);
    }
  }, [certificateId, addToast]);

  useEffect(() => {
    void loadCertificate();
  }, [loadCertificate]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="animate-spin text-primary" size={32} />
      </div>
    );
  }

  if (!certificate) {
    return (
      <div className="bg-white rounded-2xl border border-stone-200 p-12 text-center shadow-sm">
        <div className="w-16 h-16 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center mx-auto mb-4">
          <ExternalLink size={32} />
        </div>
        <h3 className="text-xl font-bold text-stone-800 mb-2">
          Certificado não encontrado
        </h3>
        <p className="text-stone-600">
          Este certificado não existe ou foi revogado.
        </p>
      </div>
    );
  }

  const formatDate = (timestamp: any) => {
    const date = timestamp?.toDate?.() || new Date(timestamp);
    return date.toLocaleDateString("pt-BR", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });
  };

  return (
    <div className="space-y-6">
      {/* Certificate Info Card */}
      <div className="bg-white rounded-2xl border border-stone-200 p-8 shadow-sm">
        <div className="flex items-start gap-6">
          <div className="w-16 h-16 rounded-2xl bg-green-50 text-green-600 flex items-center justify-center shrink-0">
            <CheckCircle size={32} />
          </div>
          <div className="flex-1">
            <h2 className="text-2xl font-bold font-serif text-stone-800 mb-2">
              Certificado Emitido
            </h2>
            <div className="space-y-2 text-stone-600">
              <div>
                <span className="font-bold text-stone-700">Aluno:</span>{" "}
                {certificate.studentName}
              </div>
              <div>
                <span className="font-bold text-stone-700">Curso:</span>{" "}
                {certificate.courseName}
              </div>
              <div>
                <span className="font-bold text-stone-700">Carga Horária:</span>{" "}
                {certificate.courseWorkload} horas
              </div>
              <div>
                <span className="font-bold text-stone-700">Concluído em:</span>{" "}
                {formatDate(certificate.completedAt)}
              </div>
              <div>
                <span className="font-bold text-stone-700">Emitido em:</span>{" "}
                {formatDate(certificate.issuedAt)}
              </div>
              <div>
                <span className="font-bold text-stone-700">
                  Número do Certificado:
                </span>{" "}
                <span className="font-mono text-primary">
                  {certificate.certificateNumber}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="bg-white rounded-2xl border border-stone-200 p-6 shadow-sm">
        <h3 className="font-bold text-stone-800 mb-4">
          Ações & Compartilhamento Acadêmico
        </h3>
        <div className="flex flex-wrap items-center gap-3">
          {/* Download PDF */}
          {qrCodeDataUrl && (
            <CertificatePDFWrapper
              certificate={certificate}
              qrCodeDataUrl={qrCodeDataUrl}
            />
          )}

          {/* Add to LinkedIn */}
          <Button
            onClick={handleAddToLinkedIn}
            className="bg-[#0A66C2] hover:bg-[#084e96] text-white gap-2 shadow-sm font-semibold"
          >
            <svg
              className="w-4 h-4 fill-current shrink-0"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.46 10.9v8.37H9.2V10.9H6.46M7.83 6.64a1.66 1.66 0 1 0-.01 3.32 1.66 1.66 0 0 0 .01-3.32Z" />
            </svg>
            Adicionar ao LinkedIn
          </Button>

          {/* Copy Verification Link */}
          <Button
            variant="outline"
            onClick={handleCopyLink}
            className="gap-2 text-stone-700 hover:text-stone-900"
          >
            {copied ? (
              <>
                <Check size={16} className="text-green-600" />
                <span className="text-green-600 font-semibold">Copiado!</span>
              </>
            ) : (
              <>
                <Copy size={16} />
                <span>Copiar Link</span>
              </>
            )}
          </Button>

          {/* Verify Online */}
          <Button
            variant="outline"
            onClick={() =>
              window.open(
                certificate.validationUrl ||
                  `/certificado/${certificate.certificateNumber}`,
                "_blank",
                "noopener,noreferrer",
              )
            }
            className="gap-2"
          >
            <ExternalLink size={16} />
            Verificar Autenticidade
          </Button>
        </div>
      </div>

      {/* QR Code */}
      <div className="bg-white rounded-2xl border border-stone-200 p-6 shadow-sm">
        <h3 className="font-bold text-stone-800 mb-4">
          QR Code para Verificação
        </h3>
        <div className="flex items-center gap-6">
          {qrCodeDataUrl && (
            <img
              src={qrCodeDataUrl}
              alt="QR Code"
              className="w-32 h-32 border-2 border-stone-200 rounded-lg"
            />
          )}
          <div className="text-sm text-stone-600">
            <p className="mb-2">
              Escaneie este QR Code para verificar a autenticidade do
              certificado online.
            </p>
            <p className="text-xs text-stone-500">
              URL:{" "}
              <span className="font-mono">{certificate.validationUrl}</span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
