import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronDown, Quote, ArrowRight, MessageCircle, Zap, X } from 'lucide-react';
import { NexoraLogo } from '../../components/NexoraLogo';
import { SPECIALTIES } from './FeaturesSection';

const TESTIMONIALS = [
  {
    quote:
      'Hemos pasado de Excel y agendas en papel a tener todo en Nexora. Las cancelaciones se cubren solas y mi equipo recupera 6 horas a la semana.',
    name: 'Dra. Marta Rivas',
    role: 'Directora · Clínica Dental Rivas',
    specialty: 'Dental',
  },
  {
    quote:
      'El mapa de dolor es brutal. Mis pacientes ven la evolución sesión a sesión y eso aumenta la adherencia al tratamiento muchísimo.',
    name: 'Iván López',
    role: 'Fisioterapeuta · Centro Movimiento',
    specialty: 'Fisioterapia',
  },
  {
    quote:
      'Las notas terapéuticas cifradas me dan tranquilidad. Y la teleconsulta no necesita instalar nada, mis pacientes mayores la usan sin problemas.',
    name: 'Carla Domínguez',
    role: 'Psicóloga clínica',
    specialty: 'Psicología',
  },
];

const FAQ = [
  {
    q: '¿Necesito instalar algo?',
    a: 'No. Nexora funciona en el navegador desde cualquier ordenador o tablet. Solo abre la web e inicia sesión.',
  },
  {
    q: '¿Mis datos están en Europa?',
    a: 'Sí. Servidores en la UE, copias de seguridad diarias, cifrado AES-256 y cumplimiento del RGPD.',
  },
  {
    q: '¿Hay permanencia?',
    a: 'No. Puedes cancelar cuando quieras. Si contratas el plan anual ahorras un 20%, pero nunca te obligamos a quedarte.',
  },
  {
    q: '¿Puedo migrar mis pacientes desde otro software?',
    a: 'Sí. Te ayudamos a importar tu base de pacientes y agenda en CSV durante el periodo de prueba.',
  },
  {
    q: '¿Cuánto tarda el equipo en aprender a usarlo?',
    a: 'La mayoría de clínicas trabaja con normalidad en 1 o 2 días. Tienes formación incluida y soporte humano.',
  },
];

function FooterColumn({
  title,
  items,
}: {
  title: string;
  items: { label: string; onClick: () => void }[];
}) {
  return (
    <div>
      <h4 className="text-[12px] font-semibold uppercase tracking-[0.14em] text-slate-900 mb-4">
        {title}
      </h4>
      <ul className="space-y-2.5">
        {items.map((it) => (
          <li key={it.label}>
            <button
              onClick={it.onClick}
              className="text-[13.5px] text-slate-500 hover:text-slate-900 transition-colors text-left"
            >
              {it.label}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function FloatingContact() {
  const [open, setOpen] = useState(false);

  const handleEmailClick = (_e: React.MouseEvent, type: string) => {
    const subject = type === 'demo' ? 'Demo personalizada Nexora' : 'Consulta Nexora';
    window.location.href = `mailto:hola@nexora.co?subject=${encodeURIComponent(subject)}`;
  };

  return (
    <div className="fixed bottom-5 right-5 z-[90]">
      {open && (
        <motion.div
          initial={{ opacity: 0, y: 8, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          className="mb-3 w-72 rounded-2xl bg-white shadow-xl ring-1 ring-slate-200/80 p-4"
        >
          <div className="flex items-center gap-2 mb-3">
            <div className="w-8 h-8 rounded-full bg-emerald-500 text-white flex items-center justify-center">
              <MessageCircle className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[14px] font-semibold text-slate-900">¿Hablamos?</div>
              <div className="text-[12px] text-slate-500">Respondemos en minutos</div>
            </div>
          </div>
          <div className="space-y-2">
            <a
              href={`https://wa.me/${import.meta.env.VITE_WHATSAPP_NUMBER || '34000000000'}?text=Hola%2C%20quiero%20m%C3%A1s%20info%20de%20Nexora`}
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-between gap-3 p-2.5 rounded-lg ring-1 ring-slate-200 hover:bg-slate-50 transition-colors"
            >
              <span className="text-[13.5px] font-medium text-slate-800">WhatsApp</span>
              <ArrowRight className="w-4 h-4 text-slate-400" />
            </a>
            <button
              onClick={(e) => handleEmailClick(e, 'consulta')}
              className="w-full flex items-center justify-between gap-3 p-2.5 rounded-lg ring-1 ring-slate-200 hover:bg-slate-50 transition-colors text-left"
            >
              <span className="text-[13.5px] font-medium text-slate-800">Email</span>
              <ArrowRight className="w-4 h-4 text-slate-400" />
            </button>
            <button
              onClick={(e) => handleEmailClick(e, 'demo')}
              className="w-full flex items-center justify-between gap-3 p-2.5 rounded-lg bg-slate-900 text-white hover:bg-[#008477] transition-colors text-left"
            >
              <span className="text-[13.5px] font-medium">Reservar demo</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </motion.div>
      )}
      <button
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? 'Cerrar contacto' : 'Abrir contacto'}
        className="w-12 h-12 rounded-full bg-emerald-500 text-white shadow-lg hover:bg-emerald-600 transition-colors flex items-center justify-center"
      >
        {open ? <X className="w-5 h-5" /> : <MessageCircle className="w-5 h-5" />}
      </button>
    </div>
  );
}

type FAQSectionProps = {
  navigate: (to: string) => void;
  openModal: (type: 'demo' | 'contract' | 'forgot-password' | null, data?: Record<string, string>) => void;
};

export default function FAQSection({ navigate, openModal }: FAQSectionProps) {
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [testimonialIndex, setTestimonialIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setTestimonialIndex((prev) => (prev + 1) % TESTIMONIALS.length);
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  return (
    <>
      {/* Testimonials */}
      <section className="py-20 lg:py-28 bg-slate-50/60 border-y border-slate-200/70">
        <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12">
          <div className="max-w-2xl mb-12">
            <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-[#008477] mb-3">
              Lo que dicen las clínicas
            </p>
            <h2 className="text-3xl lg:text-4xl font-semibold tracking-tight text-slate-900">
              Profesionales que ya trabajan con Nexora
            </h2>
          </div>

          <div className="relative max-w-2xl mx-auto">
            <div className="overflow-hidden">
              <AnimatePresence mode="wait">
                <motion.div
                  key={testimonialIndex}
                  initial={{ opacity: 0, x: 40 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -40 }}
                  transition={{ duration: 0.35, ease: 'easeInOut' }}
                  className="p-6 rounded-xl bg-white ring-1 ring-slate-200/70"
                >
                  <Quote className="w-5 h-5 text-[#008477] mb-4" />
                  <p className="text-[14.5px] text-slate-700 leading-relaxed">
                    &ldquo;{TESTIMONIALS[testimonialIndex].quote}&rdquo;
                  </p>
                  <div className="mt-6 pt-5 border-t border-slate-100 flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-slate-100 text-[12px] font-semibold text-slate-600 flex items-center justify-center">
                      {TESTIMONIALS[testimonialIndex].name
                        .split(' ')
                        .map((p) => p[0])
                        .slice(0, 2)
                        .join('')}
                    </div>
                    <div className="flex-1">
                      <div className="text-[13.5px] font-semibold text-slate-900">{TESTIMONIALS[testimonialIndex].name}</div>
                      <div className="text-[12.5px] text-slate-500">{TESTIMONIALS[testimonialIndex].role}</div>
                    </div>
                    <span className="text-[11px] font-semibold text-[#008477] bg-[#008477]/8 px-2 py-0.5 rounded">
                      {TESTIMONIALS[testimonialIndex].specialty}
                    </span>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
            <div className="flex justify-center gap-2 mt-6">
              {TESTIMONIALS.map((_, i) => (
                <button
                  key={i}
                  onClick={() => setTestimonialIndex(i)}
                  className={`w-2 h-2 rounded-full transition-colors ${
                    i === testimonialIndex ? 'bg-[#008477]' : 'bg-slate-300 hover:bg-slate-400'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="py-20 lg:py-28">
        <div className="max-w-3xl mx-auto px-6">
          <div className="mb-10">
            <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-[#008477] mb-3">
              Preguntas frecuentes
            </p>
            <h2 className="text-3xl lg:text-4xl font-semibold tracking-tight text-slate-900">
              Todo lo que necesitas saber
            </h2>
          </div>

          <div className="divide-y divide-slate-200/80 border-y border-slate-200/80">
            {FAQ.map((item, i) => {
              const open = openFaq === i;
              return (
                <button
                  key={item.q}
                  onClick={() => setOpenFaq(open ? null : i)}
                  className="w-full text-left py-5 flex items-start gap-4"
                  aria-expanded={open}
                  aria-controls={`faq-answer-${i}`}
                >
                  <div className="flex-1">
                    <div className="font-medium text-slate-900 text-[15.5px]">{item.q}</div>
                    {open && (
                      <motion.p
                        id={`faq-answer-${i}`}
                        initial={{ opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="mt-2 text-[14px] text-slate-600 leading-relaxed"
                        role="region"
                      >
                        {item.a}
                      </motion.p>
                    )}
                  </div>
                  <ChevronDown
                    className={`w-4 h-4 mt-1 text-slate-400 transition-transform ${
                      open ? 'rotate-180' : ''
                    }`}
                  />
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Demo banner */}
      <section className="py-20 lg:py-24 bg-slate-50/60 border-y border-slate-200/70">
        <div className="max-w-5xl mx-auto px-6">
          <div className="rounded-2xl bg-white ring-1 ring-slate-200/70 p-8 lg:p-10 flex flex-col lg:flex-row items-start lg:items-center gap-6 lg:gap-10">
            <div className="w-12 h-12 rounded-xl bg-[#008477]/10 text-[#008477] flex items-center justify-center shrink-0">
              <Zap className="w-5 h-5" />
            </div>
            <div className="flex-1">
              <h3 className="text-xl lg:text-2xl font-semibold tracking-tight text-slate-900">
                ¿Prefieres que te lo enseñemos?
              </h3>
              <p className="mt-2 text-[14.5px] text-slate-600 leading-relaxed">
                Reserva una demo personalizada de 20 minutos. Te mostramos Nexora con un caso de
                tu especialidad y te ayudamos a migrar tus datos en 48h.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-2 lg:shrink-0">
              <button
                onClick={() => openModal('demo', { type: 'quote' })}
                className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-lg bg-slate-900 text-white text-[14px] font-medium hover:bg-[#008477] transition-colors"
              >
                Reservar demo <ArrowRight className="w-4 h-4" />
              </button>
              <a
                href={`https://wa.me/${import.meta.env.VITE_WHATSAPP_NUMBER || '34000000000'}?text=Hola%2C%20quiero%20m%C3%A1s%20info%20de%20Nexora`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-lg bg-white text-slate-700 text-[14px] font-medium ring-1 ring-slate-200 hover:ring-slate-300 transition-colors"
              >
                <MessageCircle className="w-4 h-4 text-emerald-600" /> WhatsApp
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200/70 bg-white">
        <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12 py-14">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-10 mb-12">
            <div className="col-span-2 md:col-span-1">
              <div className="flex items-center gap-2 mb-3">
                <NexoraLogo size={24} />
                <span className="font-semibold text-[16px] tracking-tight text-slate-900">
                  Nexora
                </span>
              </div>
              <p className="text-[13px] text-slate-500 leading-relaxed">
                Software clínico para profesionales de la salud. Hecho en Europa.
              </p>
            </div>
            <FooterColumn
              title="Especialidades"
              items={SPECIALTIES.slice(0, 6).map((s) => ({
                label: s.name,
                onClick: () => navigate(`/soluciones/${s.slug}`),
              }))}
            />
            <FooterColumn
              title="Producto"
              items={[
                {
                  label: 'Precios',
                  onClick: () =>
                    document.getElementById('precios')?.scrollIntoView({ behavior: 'smooth' }),
                },
                {
                  label: 'Preguntas frecuentes',
                  onClick: () =>
                    document.getElementById('faq')?.scrollIntoView({ behavior: 'smooth' }),
                },
                { label: 'Iniciar sesión', onClick: () => navigate('/login') },
                { label: 'Empezar gratis', onClick: () => openModal('demo') },
              ]}
            />
            <FooterColumn
              title="Legal"
              items={[
                { label: 'Política de privacidad', onClick: () => navigate('/privacidad') },
                { label: 'Términos y condiciones', onClick: () => navigate('/terminos') },
                { label: 'Política de cookies', onClick: () => navigate('/cookies') },
                { label: 'Contacto', onClick: () => window.location.href = 'mailto:hola@nexora.co' },
              ]}
            />
          </div>

          <div className="pt-8 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3 text-[12.5px] text-slate-400">
            <span>© {new Date().getFullYear()} Nexora. Todos los derechos reservados.</span>
            <span>Datos alojados en la UE · RGPD</span>
          </div>
        </div>
      </footer>

      <FloatingContact />
    </>
  );
}
