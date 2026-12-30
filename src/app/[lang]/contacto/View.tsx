"use client";

import ContactIntro from "@/components/design/ContactIntro";
import { motion } from 'framer-motion';
import { Mail, MessageCircle, Phone } from 'lucide-react';
import PageWrapper from "@/components/layout/PageWrapper";
import ContactForm from '@/components/contact/ContactForm';
import { useLanguage } from '@/contexts/LanguageContext';
import { CONTACT_PHONE, CONTACT_WHATSAPP } from '@/lib/site';

const Contacto = () => {
  const { t } = useLanguage();

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        duration: 0.8,
        staggerChildren: 0.2
      }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 30 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.6 }
    }
  };

  return (
    <PageWrapper>
      {/* Sophisticated Hero Section */}
      <ContactIntro />

      {/* Premium Contact Section */}
      <section id="contacto" className="py-32 bg-gradient-to-br from-white via-cream-light/30 to-white">
        <div className="container mx-auto px-6">
          <div className="max-w-7xl mx-auto">
            <div className="grid grid-cols-1 lg:grid-cols-5 gap-12">
              <motion.div
                variants={containerVariants}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true }}
                className="lg:col-span-2"
              >
                <motion.div variants={itemVariants} className="relative">
                  <div className="absolute inset-0 bg-gradient-to-br from-navy-dark to-navy rounded-3xl"></div>
                  <div className="relative p-6 sm:p-10 text-white">
                    <h2 className="font-heading text-3xl font-light mb-8">
                      {t('contacto.info.title')} <span className="text-gold font-medium">{t('contacto.info.highlight')}</span>
                    </h2>

                    <div className="space-y-8">
                      {[
                        {
                          icon: Mail,
                          title: t('contacto.info.email'),
                          content: "humanismoevolutivo@gmail.com",
                          href: "mailto:humanismoevolutivo@gmail.com"
                        },
                        {
                          icon: Phone,
                          title: t('contacto.info.phone'),
                          content: CONTACT_PHONE,
                          href: `tel:${CONTACT_PHONE.replace(/[^+0-9]/g, '')}`,
                        },
                        {
                          icon: MessageCircle,
                          title: 'WhatsApp',
                          content: 'Escribir por WhatsApp',
                          href: CONTACT_WHATSAPP,
                        },
                      ].map((item) => (
                        <div key={item.href} className="flex items-start group">
                          <div className="w-14 h-14 shrink-0 rounded-2xl bg-gold/20 flex items-center justify-center mr-3 sm:mr-6 mt-1 group-hover:bg-gold/30 transition-colors">
                            <item.icon className="w-6 h-6 text-gold" />
                          </div>
                          <div className="min-w-0">
                            <h3 className="font-semibold text-lg mb-2">{item.title}</h3>
                            <a href={item.href} className="text-white/90 hover:text-gold transition-colors text-lg [overflow-wrap:anywhere]">
                              {item.content}
                            </a>
                          </div>
                        </div>
                      ))}
                    </div>


                  </div>
                </motion.div>
              </motion.div>

              <motion.div
                variants={containerVariants}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true }}
                className="lg:col-span-3"
              >
                <motion.div variants={itemVariants} className="relative">
                  <div className="absolute inset-0 bg-gradient-to-br from-white to-cream-light rounded-3xl shadow-2xl"></div>
                  <div className="relative p-10">
                    <ContactForm />
                  </div>
                </motion.div>
              </motion.div>
            </div>
          </div>
        </div>
      </section>

    </PageWrapper>
  );
};

export default Contacto;
