import { useMutation } from '@tanstack/react-query';
import { CheckCircle2, Clock, Download, QrCode, Upload } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { Badge, Button } from '@/components/ui';
import { errorMessage, uploadFile } from '@/lib/api';
import { PAYMENT_META } from '@/lib/constants';
import { dateTime, money } from '@/lib/format';
import { PaymentsApi } from '@/lib/services';
import type { Payment } from '@/types';

/** Tarjeta de cobro por QR: muestra el código, permite subir comprobante y confirmar el pago. */
export function QrPaymentCard({ payment, onDone }: { payment: Payment; onDone: (p: Payment) => void }) {
  const [receiptKey, setReceiptKey] = useState<string>();
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const svgWrap = useRef<HTMLDivElement>(null);

  const confirm = useMutation({
    mutationFn: () => PaymentsApi.confirm(payment.id, receiptKey),
    onSuccess: (p) => {
      toast.success(p.status === 'PAID' ? '¡Pago confirmado!' : 'Pago enviado a revisión');
      onDone(p);
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  const download = () => {
    const svg = svgWrap.current?.querySelector('svg');
    if (!svg) return;
    const blob = new Blob([new XMLSerializer().serializeToString(svg)], { type: 'image/svg+xml' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `QR-${payment.reference}.svg`;
    a.click();
  };

  const meta = PAYMENT_META[payment.status];
  const done = payment.status === 'PAID' || payment.status === 'IN_REVIEW';

  return (
    <div className="card overflow-hidden">
      <div className="flex items-center justify-between bg-navy-800 px-5 py-4 text-white">
        <div className="flex items-center gap-2"><QrCode className="h-5 w-5 text-cyan-300" /><span className="font-bold">Pago con QR</span></div>
        <Badge tone={meta.tone}>{meta.label}</Badge>
      </div>
      <div className="grid gap-6 p-5 sm:grid-cols-[auto_1fr]">
        <div ref={svgWrap} className="mx-auto rounded-2xl border-4 border-navy-800 bg-white p-3">
          <QRCodeSVG value={payment.qrPayload} size={180} level="M" fgColor="#0D2240" imageSettings={{ src: '/favicon.png', height: 34, width: 34, excavate: true }} />
        </div>
        <div className="space-y-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Monto a pagar</p>
            <p className="text-3xl font-extrabold text-navy-900">{money(payment.amount, 'BOB')}</p>
          </div>
          <dl className="grid grid-cols-2 gap-2 text-sm">
            <dt className="text-slate-500">Referencia</dt><dd className="font-mono font-bold">{payment.reference}</dd>
            <dt className="text-slate-500">Concepto</dt><dd className="font-semibold">{payment.planInfo?.name ?? 'Pase sin anuncios'}</dd>
            <dt className="text-slate-500">Comercio</dt><dd>{payment.merchant ?? 'InmoMind AI'}</dd>
            <dt className="text-slate-500">Vence</dt><dd className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5" />{dateTime(payment.expiresAt)}</dd>
          </dl>
          <Button variant="ghost" size="sm" icon={Download} onClick={download}>Descargar QR</Button>
        </div>
      </div>
      {!done ? (
        <div className="space-y-3 border-t border-slate-100 bg-slate-50/70 p-5">
          <p className="text-sm text-slate-600">1. Escanea el QR con la app de tu banco. 2. Adjunta el comprobante (opcional). 3. Confirma el pago.</p>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              ref={fileRef}
              type="file"
              accept="image/*,.pdf"
              hidden
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                setUploading(true);
                try {
                  const r = await uploadFile(f, true);
                  setReceiptKey(r.key);
                  toast.success('Comprobante adjuntado');
                } catch (err) {
                  toast.error(errorMessage(err));
                } finally {
                  setUploading(false);
                }
              }}
            />
            <Button variant="outline" icon={receiptKey ? CheckCircle2 : Upload} loading={uploading} onClick={() => fileRef.current?.click()}>
              {receiptKey ? 'Comprobante listo' : 'Adjuntar comprobante'}
            </Button>
            <Button className="flex-1" loading={confirm.isPending} onClick={() => confirm.mutate()}>Ya realicé el pago</Button>
          </div>
          {payment.autoApprove && <p className="text-xs text-cyan-700">Modo sandbox activo: el pago se aprobará automáticamente al confirmar.</p>}
        </div>
      ) : (
        <div className="flex items-center gap-3 border-t border-slate-100 bg-emerald-50 p-5 text-sm text-emerald-800">
          <CheckCircle2 className="h-5 w-5" />
          {payment.status === 'PAID' ? 'Pago aprobado. ¡Gracias!' : 'Recibimos tu confirmación; un administrador validará el pago en breve.'}
        </div>
      )}
    </div>
  );
}
