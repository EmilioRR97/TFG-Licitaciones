// Logo oficial de Licicar.com — usa las imágenes reales de la web

interface Props {
  variant?: 'color' | 'blanco'; // color = logo verde/negro, blanco = logo blanco para fondos oscuros
  height?: number;
}

// Logo a color (sobre fondos blancos/claros)
const LOGO_COLOR = 'https://licicar.com/wp-content/uploads/2022/10/logo-licicar.png';
// Logo blanco (sobre fondos verdes/oscuros — navbar)
const LOGO_BLANCO = 'https://licicar.com/wp-content/uploads/2022/11/logo-licicar-FINAL-blanco-121x51.png';

export const LogoLicicar = ({ variant = 'color', height = 52 }: Props) => {
  const src = variant === 'blanco' ? LOGO_BLANCO : LOGO_COLOR;
  const aspectRatio = variant === 'blanco' ? 121 / 51 : 521 / 209;
  const width = Math.round(height * aspectRatio);

  return (
    <img
      src={src}
      alt="Licicar.com"
      width={width}
      height={height}
      style={{ width, height, objectFit: 'contain' }}
    />
  );
};
