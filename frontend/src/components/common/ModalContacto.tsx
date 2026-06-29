const VERDE = '#2eb87c';

interface Props {
  motivo?: 'activacion' | 'contrasena' | 'general';
  onCerrar: () => void;
}

export const ModalContacto = ({ motivo = 'general', onCerrar }: Props) => {
  const asuntos = {
    activacion: 'Solicitud de activación de cuenta',
    contrasena: 'Solicitud de cambio de contraseña',
    general:    'Contacto general',
  };

  const handleWhatsApp = () => {
    const texto = encodeURIComponent(`Hola, me pongo en contacto porque: ${asuntos[motivo]}.`);
    window.open(`https://api.whatsapp.com/send?phone=665104253&text=${texto}`, '_blank');
  };

  const handleEmail = () => {
    window.location.href = `mailto:info@licicar.com?subject=${encodeURIComponent(asuntos[motivo])}`;
  };

  return (
    <div
      className="fixed inset-0 flex items-center justify-center px-4"
      style={{ backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 100 }}
      onClick={e => e.target === e.currentTarget && onCerrar()}
    >
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-7">

        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-bold text-gray-900">Contactar con Licicar</h2>
          <button onClick={onCerrar} className="text-gray-400 hover:text-gray-600 text-2xl leading-none">×</button>
        </div>


        <div className="bg-gray-50 rounded-xl px-4 py-3 mb-6">
          <p className="text-xs text-gray-500 mb-0.5">Motivo de contacto</p>
          <p className="text-sm font-medium text-gray-800">{asuntos[motivo]}</p>
        </div>

        <p className="text-sm text-gray-500 mb-5">
          Elige cómo quieres contactar con nuestro equipo. Te responderemos lo antes posible.
        </p>


        <div className="space-y-3">
          <button
            onClick={handleWhatsApp}
            className="w-full flex items-center gap-4 border border-gray-200 rounded-xl px-5 py-4 hover:border-green-400 hover:bg-green-50 transition text-left"
          >
            <span className="text-2xl">💬</span>
            <div>
              <p className="font-semibold text-gray-800 text-sm">WhatsApp</p>
              <p className="text-xs text-gray-400">Respuesta rápida</p>
            </div>
          </button>

          <button
            onClick={handleEmail}
            className="w-full flex items-center gap-4 border border-gray-200 rounded-xl px-5 py-4 hover:border-green-400 hover:bg-green-50 transition text-left"
          >
            <span className="text-2xl">✉️</span>
            <div>
              <p className="font-semibold text-gray-800 text-sm">Email</p>
              <p className="text-xs text-gray-400">info@licicar.com</p>
            </div>
          </button>
        </div>

        <button
          onClick={onCerrar}
          className="w-full mt-4 py-2.5 text-sm text-gray-500 hover:text-gray-700 transition"
        >
          Cancelar
        </button>
      </div>
    </div>
  );
};
