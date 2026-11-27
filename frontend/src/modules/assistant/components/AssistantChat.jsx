import { motion } from 'framer-motion';
import { Bot, Send, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api from '@/core/api/client';
import './AssistantChat.css';

const copy = {
  ar: {
    title: 'مساعد REMESS',
    subtitle: 'دليل استخدام النظام',
    welcome: 'مرحبًا، أنا مساعد REMESS. أستطيع إرشادك داخل النظام، مثل المشاريع والحسابات البنكية والعمليات. كيف يمكنني مساعدتك؟',
    placeholder: 'اكتب سؤالك عن النظام…',
    send: 'إرسال',
    close: 'إغلاق المساعد',
    open: 'مساعد النظام',
    typing: 'يكتب المساعد…',
    suggestions: ['كيف أضيف مشروعًا؟', 'أين أجد الحسابات البنكية؟', 'كيف أسجل عملية؟'],
    unavailable: 'تعذر إرسال رسالتك الآن. حاول مرة أخرى لاحقًا.',
  },
  fr: {
    title: 'Assistant REMESS',
    subtitle: 'Guide d’utilisation',
    welcome: 'Bonjour, je suis l’assistant REMESS. Je peux vous guider dans les projets, les comptes bancaires et les opérations. Comment puis-je vous aider ?',
    placeholder: 'Posez votre question sur le système…',
    send: 'Envoyer',
    close: 'Fermer l’assistant',
    open: 'Assistant système',
    typing: 'L’assistant écrit…',
    suggestions: ['Comment ajouter un projet ?', 'Où sont les comptes bancaires ?', 'Comment enregistrer une opération ?'],
    unavailable: 'Impossible d’envoyer votre message maintenant. Réessayez plus tard.',
  },
  en: {
    title: 'REMESS Assistant',
    subtitle: 'System guide',
    welcome: 'Hello, I am the REMESS assistant. I can guide you through projects, bank accounts, and operations. How can I help?',
    placeholder: 'Ask a question about the system…',
    send: 'Send',
    close: 'Close assistant',
    open: 'System assistant',
    typing: 'Assistant is typing…',
    suggestions: ['How do I add a project?', 'Where are bank accounts?', 'How do I record an operation?'],
    unavailable: 'Your message could not be sent. Please try again later.',
  },
};

function getLanguage(language) {
  return ['ar', 'fr', 'en'].includes(language) ? language : 'fr';
}

export default function AssistantChat() {
  const { i18n } = useTranslation();
  const location = useLocation();
  const language = getLanguage(i18n.resolvedLanguage || i18n.language);
  const text = copy[language];
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState(() => [{ id: 'welcome', role: 'assistant', text: text.welcome }]);
  const [isSending, setIsSending] = useState(false);
  const inputRef = useRef(null);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    setMessages([{ id: 'welcome', role: 'assistant', text: text.welcome }]);
  }, [text.welcome]);

  useEffect(() => {
    if (isOpen) inputRef.current?.focus();
  }, [isOpen]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isOpen]);

  const sendMessage = async (event, suggestion) => {
    event?.preventDefault();
    const message = (suggestion || input).trim();
    if (!message || isSending) return;

    setMessages((current) => [...current, { id: `${Date.now()}-user`, role: 'user', text: message }]);
    setInput('');
    setIsSending(true);

    try {
      const response = await api.post('/assistant/chat', {
        message,
        language,
        page: location.pathname,
      });
      setMessages((current) => [...current, {
        id: `${Date.now()}-assistant`,
        role: 'assistant',
        text: response.data.data.reply,
      }]);
    } catch (error) {
      setMessages((current) => [...current, {
        id: `${Date.now()}-error`,
        role: 'assistant',
        isError: true,
        text: error.response?.data?.error?.message || text.unavailable,
      }]);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <section className="assistant-widget" dir={language === 'ar' ? 'rtl' : 'ltr'} aria-label={text.title}>
      {isOpen && (
        <div className="assistant-panel" role="dialog" aria-modal="false" aria-labelledby="assistant-title">
          <header className="assistant-header">
            <div className="assistant-heading">
              <span className="assistant-presence" aria-hidden="true" />
              <div>
                <h2 id="assistant-title">{text.title}</h2>
                <p>{text.subtitle}</p>
              </div>
            </div>
            <motion.button whileHover={{ scale: 1.1, y: -2 }} whileTap={{ scale: 0.95 }} className="assistant-close" type="button" onClick={() => setIsOpen(false)} aria-label={text.close}>
              <X size={18} />
            </motion.button>
          </header>

          <div className="assistant-messages" aria-live="polite">
            {messages.map((item) => (
              <div key={item.id} className={`assistant-message ${item.role}${item.isError ? ' assistant-error' : ''}`}>
                {item.text}
              </div>
            ))}
            {isSending && <div className="assistant-message assistant assistant-typing">{text.typing}</div>}
            <div ref={messagesEndRef} />
          </div>

          <div className="assistant-suggestions" aria-label="Suggested questions">
            {text.suggestions.map((suggestion) => (
              <motion.button whileHover={{ scale: 1.1, y: -2 }} whileTap={{ scale: 0.95 }} key={suggestion} type="button" disabled={isSending} onClick={(event) => sendMessage(event, suggestion)}>
                {suggestion}
              </motion.button>
            ))}
          </div>

          <form className="assistant-composer" onSubmit={sendMessage}>
            <input
              ref={inputRef}
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder={text.placeholder}
              maxLength="1200"
              disabled={isSending}
              aria-label={text.placeholder}
            />
            <motion.button whileHover={{ scale: 1.1, y: -2 }} whileTap={{ scale: 0.95 }} type="submit" disabled={!input.trim() || isSending} aria-label={text.send}>
              <Send size={17} />
              <span>{text.send}</span>
            </motion.button>
          </form>
        </div>
      )}

      <motion.button whileHover={{ scale: 1.1, y: -2 }} whileTap={{ scale: 0.95 }} className="assistant-launcher" type="button" onClick={() => setIsOpen((current) => !current)} aria-expanded={isOpen}>
        <Bot size={20} />
        <span>{isOpen ? text.close : text.open}</span>
      </motion.button>
    </section>
  );
}
