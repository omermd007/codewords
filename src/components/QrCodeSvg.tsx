import { useMemo } from 'react';
import QRCode from 'qrcode';

interface QrCodeSvgProps {
  value: string;
  label: string;
}

/**
 * Renders a crisp, CSP-compliant SVG QR code directly as React SVG elements
 * using QRCode.create() module matrices (no innerHTML / dangerouslySetInnerHTML).
 */
export function QrCodeSvg({ value, label }: QrCodeSvgProps) {
  const { size, pathData } = useMemo(() => {
    const qr = QRCode.create(value, { errorCorrectionLevel: 'M' });
    const count = qr.modules.size;
    const quiet = 2;
    const total = count + quiet * 2;
    const segments: string[] = [];

    for (let row = 0; row < count; row += 1) {
      for (let col = 0; col < count; col += 1) {
        if (qr.modules.get(row, col)) {
          segments.push(`M${col + quiet},${row + quiet}h1v1h-1z`);
        }
      }
    }

    return { size: total, pathData: segments.join('') };
  }, [value]);

  return (
    <svg
      className="qr-svg"
      viewBox={`0 0 ${size} ${size}`}
      role="img"
      aria-label={label}
      shapeRendering="crispEdges"
    >
      <rect width={size} height={size} fill="#ffffff" />
      <path d={pathData} fill="#1f1b16" />
    </svg>
  );
}
